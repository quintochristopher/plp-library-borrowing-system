<?php

namespace App\Services;

use App\Enums\BookCondition;
use App\Enums\BorrowingRequestStatus;
use App\Enums\BorrowingTransactionStatus;
use App\Models\Book;
use App\Models\BookReturn;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use App\Models\User;
use DomainException;
use Illuminate\Support\Facades\DB;

/**
 * Service layer for physical book borrowing lifecycle:
 * Request -> Approve/Reject -> Release -> Return -> Overdue tracking.
 *
 * Implements SDD Business Rules R6 through R15.
 */
class BorrowingService
{
    /**
     * Default number of days a borrower may keep a physical book (Feature F21).
     */
    public const int DEFAULT_BORROWING_DAYS = 7;

    public function __construct(
        private readonly InventoryService $inventoryService,
    ) {}

    /**
     * Submit a new physical book borrowing request (Feature F17, Business Rules R6 & R7).
     *
     * @throws DomainException If no physical copies are available.
     */
    public function submitRequest(User $borrower, Book $book): BorrowingRequest
    {
        // Business Rule R6: block requests when there are no available physical copies
        if (! $this->inventoryService->hasAvailableCopy($book)) {
            throw new DomainException('No physical copies are currently available for this book.');
        }

        // Business Rule R7: every submitted request starts with PENDING status
        return BorrowingRequest::create([
            'borrower_id' => $borrower->user_id,
            'book_id' => $book->book_id,
            'request_status' => BorrowingRequestStatus::Pending,
            'request_date' => now(),
        ]);
    }

    /**
     * Approve a pending borrowing request (Feature F19, Business Rules R8 & R9).
     * Note: Approving does NOT release the book yet — release is a separate step.
     *
     * @throws DomainException If the request is not pending or no copy is available.
     */
    public function approveRequest(BorrowingRequest $request, User $librarian): BorrowingRequest
    {
        if ($request->request_status !== BorrowingRequestStatus::Pending) {
            throw new DomainException('Only pending borrowing requests can be approved.');
        }

        $book = $request->book;

        if ($book === null || ! $this->inventoryService->hasAvailableCopy($book)) {
            throw new DomainException('Cannot approve request: no available physical copies remain.');
        }

        $request->update([
            'reviewed_by' => $librarian->user_id,
            'request_status' => BorrowingRequestStatus::Approved,
            'reviewed_at' => now(),
        ]);

        return $request;
    }

    /**
     * Reject a pending borrowing request (Feature F19, Business Rule R8).
     *
     * @throws DomainException If the request is not pending.
     */
    public function rejectRequest(BorrowingRequest $request, User $librarian): BorrowingRequest
    {
        if ($request->request_status !== BorrowingRequestStatus::Pending) {
            throw new DomainException('Only pending borrowing requests can be rejected.');
        }

        $request->update([
            'reviewed_by' => $librarian->user_id,
            'request_status' => BorrowingRequestStatus::Rejected,
            'reviewed_at' => now(),
        ]);

        return $request;
    }

    /**
     * Record the physical release of an approved book request at the library counter
     * (Features F20 & F21, Business Rules R9, R10, R11).
     *
     * Uses DB::transaction() so creating the transaction and updating copy availability
     * succeed or fail together.
     *
     * @throws DomainException If the request is not approved or the copy is unavailable.
     */
    public function releaseBook(
        BorrowingRequest $request,
        ?PhysicalBookCopy $copy = null,
        int $borrowingDays = self::DEFAULT_BORROWING_DAYS,
    ): BorrowingTransaction {
        if ($request->request_status !== BorrowingRequestStatus::Approved) {
            throw new DomainException('Only approved borrowing requests can be released.');
        }

        if ($request->transaction()->exists()) {
            throw new DomainException('This borrowing request has already been released.');
        }

        return DB::transaction(function () use ($request, $copy, $borrowingDays): BorrowingTransaction {
            $book = $request->book;

            if ($book === null) {
                throw new DomainException('Book record not found for this request.');
            }

            // Use the specified copy, or automatically pick the first available copy
            $selectedCopy = $copy ?? $this->inventoryService->findFirstAvailableCopy($book);

            if ($selectedCopy === null || ! $selectedCopy->isAvailable()) {
                throw new DomainException('No available physical copy found to release.');
            }

            $borrowDate = now();

            // Business Rule R10: record borrow date and assign expected due date
            $transaction = BorrowingTransaction::create([
                'request_id' => $request->request_id,
                'borrower_id' => $request->borrower_id,
                'copy_id' => $selectedCopy->copy_id,
                'borrow_date' => $borrowDate,
                'due_date' => $borrowDate->copy()->addDays($borrowingDays),
                'transaction_status' => BorrowingTransactionStatus::Borrowed,
            ]);

            // Business Rule R11: mark physical copy as borrowed
            $this->inventoryService->markCopyAsBorrowed($selectedCopy);

            return $transaction;
        });
    }

    /**
     * Record the return of a borrowed physical book and update copy condition/inventory
     * (Features F22 & F26, Business Rules R11, R12, R13).
     *
     * @throws DomainException If the transaction has already been returned.
     */
    public function recordReturn(
        BorrowingTransaction $transaction,
        User $librarian,
        BookCondition $condition,
        ?string $remarks = null,
    ): BookReturn {
        if ($transaction->transaction_status === BorrowingTransactionStatus::Returned) {
            throw new DomainException('This borrowing transaction has already been returned.');
        }

        return DB::transaction(function () use ($transaction, $librarian, $condition, $remarks): BookReturn {
            // Create the return record with the inspected book condition
            $bookReturn = BookReturn::create([
                'transaction_id' => $transaction->transaction_id,
                'received_by' => $librarian->user_id,
                'return_date' => now(),
                'book_condition' => $condition,
                'remarks' => $remarks,
            ]);

            // Business Rule R13: mark transaction as returned/completed
            $transaction->update([
                'transaction_status' => BorrowingTransactionStatus::Returned,
            ]);

            // Business Rules R11 & R12: update physical copy status and condition
            if ($transaction->copy !== null) {
                $this->inventoryService->markCopyAsReturned($transaction->copy, $condition);
            }

            return $bookReturn;
        });
    }

    /**
     * Mark all active transactions whose due date has passed as OVERDUE
     * (Features F23 & F35, Business Rule R14).
     *
     * Returns the number of transactions updated.
     */
    public function syncOverdueTransactions(): int
    {
        return BorrowingTransaction::query()
            ->where('transaction_status', BorrowingTransactionStatus::Borrowed->value)
            ->where('due_date', '<', now())
            ->update([
                'transaction_status' => BorrowingTransactionStatus::Overdue->value,
            ]);
    }
}
