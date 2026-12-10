<?php

namespace App\Services;

use App\Enums\BookCondition;
use App\Enums\BorrowingRequestStatus;
use App\Enums\BorrowingTransactionStatus;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use App\Models\User;
use DomainException;
use Illuminate\Support\Facades\DB;

/**
 * Service layer for the physical book borrowing lifecycle:
 * Request -> Approve (reserve copy) / Reject / Cancel -> Release -> Return.
 *
 * Overdue loans are derived dynamically (`status = borrowed AND due_at < now()`),
 * so no background job is required to keep overdue state accurate.
 */
class BorrowingService
{
    /**
     * Default number of days a borrower has to claim an approved request.
     */
    public const int DEFAULT_PICKUP_DAYS = 3;

    /**
     * Default number of days a borrower may keep a released physical book.
     */
    public const int DEFAULT_BORROWING_DAYS = 7;

    public function __construct(
        private readonly InventoryService $inventoryService,
    ) {}

    /**
     * Submit a new physical book borrowing request.
     *
     * @throws DomainException If no physical copies are available or an open request exists.
     */
    public function submitRequest(User $borrower, Book $book): BorrowingRequest
    {
        if (! $this->inventoryService->hasAvailableCopy($book)) {
            throw new DomainException('No physical copies are currently available for this book.');
        }

        $hasOpenRequest = BorrowingRequest::query()
            ->where('user_id', $borrower->id)
            ->where('book_id', $book->id)
            ->open()
            ->exists();

        if ($hasOpenRequest) {
            throw new DomainException('You already have an open borrowing request for this book.');
        }

        return BorrowingRequest::create([
            'user_id' => $borrower->id,
            'book_id' => $book->id,
            'status' => BorrowingRequestStatus::Pending,
            'requested_at' => now(),
        ]);
    }

    /**
     * Approve a pending borrowing request and reserve a specific physical copy
     * so it appears in Circulation > Release ("Ready for pickup").
     *
     * @throws DomainException If the request is not pending or no copy is available.
     */
    public function approveRequest(
        BorrowingRequest $request,
        User $staff,
        ?PhysicalBookCopy $copy = null,
        int $pickupDays = self::DEFAULT_PICKUP_DAYS,
    ): BorrowingRequest {
        if ($request->status !== BorrowingRequestStatus::Pending) {
            throw new DomainException('Only pending borrowing requests can be approved.');
        }

        return DB::transaction(function () use ($request, $staff, $copy, $pickupDays): BorrowingRequest {
            $book = $request->book;

            if ($book === null) {
                throw new DomainException('Book record not found for this request.');
            }

            $selectedCopy = $copy ?? $this->inventoryService->findFirstAvailableCopy($book);

            if ($selectedCopy === null || ! $selectedCopy->isAvailable()) {
                throw new DomainException('Cannot approve request: no available physical copies remain.');
            }

            if ($selectedCopy->book_id !== $book->id) {
                throw new DomainException('The selected physical copy does not belong to the requested book.');
            }

            $this->inventoryService->markCopyAsReserved($selectedCopy);

            $request->update([
                'physical_book_copy_id' => $selectedCopy->id,
                'reviewed_by' => $staff->id,
                'reviewed_at' => now(),
                'status' => BorrowingRequestStatus::Approved,
                'pickup_deadline' => now()->addDays($pickupDays)->toDateString(),
            ]);

            return $request;
        });
    }

    /**
     * Reject a pending borrowing request.
     *
     * @throws DomainException If the request is not pending.
     */
    public function rejectRequest(
        BorrowingRequest $request,
        User $staff,
        ?string $reason = null,
    ): BorrowingRequest {
        if ($request->status !== BorrowingRequestStatus::Pending) {
            throw new DomainException('Only pending borrowing requests can be rejected.');
        }

        $request->update([
            'reviewed_by' => $staff->id,
            'reviewed_at' => now(),
            'status' => BorrowingRequestStatus::Rejected,
            'rejection_reason' => $reason,
        ]);

        return $request;
    }

    /**
     * Cancel a pending or approved borrowing request (releases any reserved copy).
     *
     * @throws DomainException If the request is no longer open.
     */
    public function cancelRequest(BorrowingRequest $request): BorrowingRequest
    {
        if (! in_array($request->status, BorrowingRequestStatus::open(), true)) {
            throw new DomainException('Only pending or approved borrowing requests can be cancelled.');
        }

        return DB::transaction(function () use ($request): BorrowingRequest {
            if (
                $request->status === BorrowingRequestStatus::Approved
                && $request->copy !== null
                && $request->copy->status === CopyStatus::Reserved
            ) {
                $this->inventoryService->markCopyAsAvailable($request->copy);
            }

            $request->update([
                'status' => BorrowingRequestStatus::Cancelled,
                'cancelled_at' => now(),
            ]);

            return $request;
        });
    }

    /**
     * Release an approved borrowing request at the Circulation > Release desk.
     *
     * Creates the `borrowing_transactions` record, marks the request `released`,
     * and sets the physical copy status to `borrowed`.
     *
     * @throws DomainException If the request is not approved or the copy cannot be released.
     */
    public function releaseBook(
        BorrowingRequest $request,
        User $staff,
        ?PhysicalBookCopy $copy = null,
        int $borrowingDays = self::DEFAULT_BORROWING_DAYS,
    ): BorrowingTransaction {
        if ($request->status !== BorrowingRequestStatus::Approved) {
            throw new DomainException('Only approved borrowing requests can be released.');
        }

        if ($request->transaction()->exists()) {
            throw new DomainException('This borrowing request has already been released.');
        }

        return DB::transaction(function () use ($request, $staff, $copy, $borrowingDays): BorrowingTransaction {
            $reservedCopy = $request->copy;
            $selectedCopy = $copy ?? $reservedCopy;

            if ($selectedCopy === null) {
                throw new DomainException('No physical copy is assigned to this request.');
            }

            if ($selectedCopy->book_id !== $request->book_id) {
                throw new DomainException('The selected physical copy does not belong to the requested book.');
            }

            // If staff swapped the copy at the desk, free the previously reserved copy
            if ($reservedCopy !== null && $selectedCopy->id !== $reservedCopy->id) {
                if (! $selectedCopy->isAvailable()) {
                    throw new DomainException('The replacement physical copy is not available.');
                }

                if ($reservedCopy->status === CopyStatus::Reserved) {
                    $this->inventoryService->markCopyAsAvailable($reservedCopy);
                }
            } elseif (! in_array($selectedCopy->status, [CopyStatus::Reserved, CopyStatus::Available], true)) {
                throw new DomainException('The assigned physical copy is not available for release.');
            }

            $releasedAt = now();

            $transaction = BorrowingTransaction::create([
                'borrowing_request_id' => $request->id,
                'physical_book_copy_id' => $selectedCopy->id,
                'released_by' => $staff->id,
                'released_at' => $releasedAt,
                'due_at' => $releasedAt->copy()->addDays($borrowingDays),
                'status' => BorrowingTransactionStatus::Borrowed,
            ]);

            $request->update([
                'physical_book_copy_id' => $selectedCopy->id,
                'status' => BorrowingRequestStatus::Released,
            ]);

            $this->inventoryService->markCopyAsBorrowed($selectedCopy);

            return $transaction;
        });
    }

    /**
     * Process a physical book return at the Circulation > Return desk.
     *
     * @throws DomainException If the transaction has already been returned.
     */
    public function recordReturn(
        BorrowingTransaction $transaction,
        User $staff,
        BookCondition $condition,
        ?string $remarks = null,
    ): BorrowingTransaction {
        if ($transaction->status === BorrowingTransactionStatus::Returned) {
            throw new DomainException('This borrowing transaction has already been returned.');
        }

        return DB::transaction(function () use ($transaction, $staff, $condition, $remarks): BorrowingTransaction {
            $transaction->update([
                'received_by' => $staff->id,
                'returned_at' => now(),
                'return_condition' => $condition,
                'return_remarks' => $remarks,
                'status' => BorrowingTransactionStatus::Returned,
            ]);

            if ($transaction->copy !== null) {
                $this->inventoryService->markCopyAsReturned($transaction->copy, $condition);
            }

            return $transaction;
        });
    }
}
