<?php

namespace App\Services;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\BookCondition;
use App\Enums\BorrowingRequestStatus;
use App\Enums\BorrowingTransactionStatus;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\LibrarySetting;
use App\Models\PhysicalBookCopy;
use App\Models\User;
use DomainException;
use Illuminate\Database\UniqueConstraintViolationException;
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
     * Maximum number of pending or approved physical requests per borrower.
     */
    public const int MAX_OPEN_REQUESTS = 3;

    /**
     * Default number of days a borrower has to claim an approved request.
     */
    public const int DEFAULT_PICKUP_DAYS = 3;

    /**
     * Initial default number of days a borrower may keep a released physical book.
     */
    public const int DEFAULT_BORROWING_DAYS = LibrarySetting::DEFAULT_BORROWING_PERIOD_DAYS;

    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly AuditLogger $auditLogger,
        private readonly BookAccessService $bookAccess,
    ) {}

    /**
     * Submit a new physical book borrowing request.
     *
     * @throws DomainException If no physical copies are available or an open request exists.
     */
    public function submitRequest(User $borrower, Book $book): BorrowingRequest
    {
        try {
            return DB::transaction(function () use ($borrower, $book): BorrowingRequest {
                $borrower = User::query()->lockForUpdate()->findOrFail($borrower->id);
                $book = Book::query()->lockForUpdate()->findOrFail($book->id);
                if (! $this->bookAccess->canBorrow($borrower, $book)) {
                    throw new DomainException($this->bookAccess->denialReason($borrower, $book));
                }

                $openRequestCount = $borrower->borrowingRequests()->open()->count();
                if ($openRequestCount >= self::MAX_OPEN_REQUESTS) {
                    throw new DomainException(
                        sprintf('You can have at most %d open borrowing requests at a time.', self::MAX_OPEN_REQUESTS),
                    );
                }

                $hasOpenRequest = $borrower->borrowingRequests()->whereBelongsTo($book)->open()->exists();
                if ($hasOpenRequest) {
                    throw new DomainException('You already have an open borrowing request for this book.');
                }
                if (! $this->inventoryService->hasAvailableCopy($book)) {
                    throw new DomainException('No physical copies are currently available for this book.');
                }

                $created = $borrower->borrowingRequests()->create([
                    'book_id' => $book->id,
                    'status' => BorrowingRequestStatus::Pending,
                    'requested_at' => now(),
                ]);

                $this->auditLogger->record(
                    action: 'borrowing.request_submitted',
                    category: AuditActionCategory::Circulation,
                    module: AuditModule::Circulation,
                    description: sprintf('%s requested physical borrowing of "%s".', $borrower->name, $book->title),
                    actor: $borrower,
                    subject: $created,
                    subjectLabel: $book->title,
                    metadata: [
                        'book_id' => $book->id,
                    ],
                );

                return $created;
            }, attempts: 3);
        } catch (UniqueConstraintViolationException $error) {
            throw new DomainException('You already have an open borrowing request for this book.', previous: $error);
        }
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
        return DB::transaction(function () use ($request, $staff, $copy, $pickupDays): BorrowingRequest {
            $request = BorrowingRequest::query()->lockForUpdate()->findOrFail($request->id);
            if ($request->status !== BorrowingRequestStatus::Pending) {
                throw new DomainException('Only pending borrowing requests can be approved.');
            }
            $book = Book::query()->lockForUpdate()->findOrFail($request->book_id);

            if ($book->is_archived) {
                throw new DomainException('An archived book cannot be approved for borrowing.');
            }

            $selectedCopy = $copy === null
                ? $this->inventoryService->findFirstAvailableCopy($book, lock: true)
                : PhysicalBookCopy::query()->lockForUpdate()->findOrFail($copy->id);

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

            $this->auditLogger->record(
                action: 'borrowing.request_approved',
                category: AuditActionCategory::Approval,
                module: AuditModule::Circulation,
                description: sprintf('Approved physical borrowing request #%d for "%s" (copy %s).', $request->id, $book->title, $selectedCopy->accession_number),
                actor: $staff,
                subject: $request,
                subjectLabel: $book->title,
                oldValues: ['status' => BorrowingRequestStatus::Pending->value],
                newValues: ['status' => BorrowingRequestStatus::Approved->value],
                metadata: [
                    'book_id' => $book->id,
                    'borrower_id' => $request->user_id,
                    'copy_id' => $selectedCopy->id,
                    'accession_number' => $selectedCopy->accession_number,
                    'pickup_deadline' => $request->pickup_deadline?->toDateString(),
                ],
            );

            return $request;
        }, attempts: 3);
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
        return DB::transaction(function () use ($request, $staff, $reason): BorrowingRequest {
            $request = BorrowingRequest::query()->lockForUpdate()->findOrFail($request->id);
            if ($request->status !== BorrowingRequestStatus::Pending) {
                throw new DomainException('Only pending borrowing requests can be rejected.');
            }

            $request->update([
                'reviewed_by' => $staff->id,
                'reviewed_at' => now(),
                'status' => BorrowingRequestStatus::Rejected,
                'rejection_reason' => $reason,
            ]);

            $bookTitle = $request->book()->value('title') ?? 'Book #'.$request->book_id;
            $this->auditLogger->record(
                action: 'borrowing.request_rejected',
                category: AuditActionCategory::Approval,
                module: AuditModule::Circulation,
                description: sprintf('Rejected physical borrowing request #%d for "%s".', $request->id, $bookTitle),
                actor: $staff,
                subject: $request,
                subjectLabel: $bookTitle,
                oldValues: ['status' => BorrowingRequestStatus::Pending->value],
                newValues: ['status' => BorrowingRequestStatus::Rejected->value],
                metadata: array_filter([
                    'book_id' => $request->book_id,
                    'borrower_id' => $request->user_id,
                    'rejection_reason' => $reason,
                ], fn (mixed $value): bool => $value !== null),
            );

            return $request;
        }, attempts: 3);
    }

    /**
     * Cancel a pending or approved borrowing request (releases any reserved copy).
     *
     * @throws DomainException If the request is no longer open.
     */
    public function cancelRequest(BorrowingRequest $request): BorrowingRequest
    {
        return DB::transaction(function () use ($request): BorrowingRequest {
            $request = BorrowingRequest::query()->lockForUpdate()->findOrFail($request->id);
            if (! in_array($request->status, BorrowingRequestStatus::open(), true)) {
                throw new DomainException('Only pending or approved borrowing requests can be cancelled.');
            }

            $previousStatus = $request->status;

            if ($request->status === BorrowingRequestStatus::Approved) {
                $copy = $request->copy()->lockForUpdate()->first();
                if ($copy?->status === CopyStatus::Reserved) {
                    $this->inventoryService->markCopyAsAvailable($copy);
                }
            }

            $request->update([
                'status' => BorrowingRequestStatus::Cancelled,
                'cancelled_at' => now(),
            ]);

            $bookTitle = $request->book()->value('title') ?? 'Book #'.$request->book_id;
            $this->auditLogger->record(
                action: 'borrowing.request_cancelled',
                category: AuditActionCategory::Circulation,
                module: AuditModule::Circulation,
                description: sprintf('Cancelled physical borrowing request #%d for "%s".', $request->id, $bookTitle),
                subject: $request,
                subjectLabel: $bookTitle,
                oldValues: ['status' => $previousStatus->value],
                newValues: ['status' => BorrowingRequestStatus::Cancelled->value],
                metadata: [
                    'book_id' => $request->book_id,
                    'borrower_id' => $request->user_id,
                ],
            );

            return $request;
        }, attempts: 3);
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
        ?int $borrowingDays = null,
    ): BorrowingTransaction {
        return DB::transaction(function () use ($request, $staff, $copy, $borrowingDays): BorrowingTransaction {
            $request = BorrowingRequest::query()->lockForUpdate()->findOrFail($request->id);
            if ($request->status !== BorrowingRequestStatus::Approved || $request->transaction()->exists()) {
                throw new DomainException('Only approved, unreleased borrowing requests can be released.');
            }
            $reservedId = $request->physical_book_copy_id;
            $selectedId = $copy?->id ?? $reservedId;
            $copies = PhysicalBookCopy::query()->whereKey(array_filter([$reservedId, $selectedId]))
                ->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            $reservedCopy = $reservedId === null ? null : $copies->get($reservedId);
            $selectedCopy = $selectedId === null ? null : $copies->get($selectedId);

            if ($selectedCopy === null) {
                throw new DomainException('No physical copy is assigned to this request.');
            }

            if ($selectedCopy->book_id !== $request->book_id) {
                throw new DomainException('The selected physical copy does not belong to the requested book.');
            }

            // If staff swapped the copy at the desk, free the previously reserved copy
            if ($selectedCopy->id !== $reservedId) {
                if (! $selectedCopy->isAvailable()) {
                    throw new DomainException('The replacement physical copy is not available.');
                }

                if ($reservedCopy?->status === CopyStatus::Reserved) {
                    $this->inventoryService->markCopyAsAvailable($reservedCopy);
                }
            } elseif (! in_array($selectedCopy->status, [CopyStatus::Reserved, CopyStatus::Available], true)) {
                throw new DomainException('The assigned physical copy is not available for release.');
            }

            $releasedAt = now();
            $borrowingDays ??= LibrarySetting::current()->borrowing_period_days;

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

            $bookTitle = $request->book()->value('title') ?? 'Book #'.$request->book_id;
            $this->auditLogger->record(
                action: 'borrowing.book_released',
                category: AuditActionCategory::Circulation,
                module: AuditModule::Circulation,
                description: sprintf('Released "%s" (copy %s) for request #%d.', $bookTitle, $selectedCopy->accession_number, $request->id),
                actor: $staff,
                subject: $transaction,
                subjectLabel: sprintf('%s (%s)', $bookTitle, $selectedCopy->accession_number),
                metadata: [
                    'borrowing_request_id' => $request->id,
                    'book_id' => $request->book_id,
                    'borrower_id' => $request->user_id,
                    'copy_id' => $selectedCopy->id,
                    'accession_number' => $selectedCopy->accession_number,
                    'due_at' => $transaction->due_at->toIso8601String(),
                ],
            );

            return $transaction;
        }, attempts: 3);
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
        return DB::transaction(function () use ($transaction, $staff, $condition, $remarks): BorrowingTransaction {
            $transaction = BorrowingTransaction::query()->lockForUpdate()->findOrFail($transaction->id);
            if ($transaction->status === BorrowingTransactionStatus::Returned) {
                throw new DomainException('This borrowing transaction has already been returned.');
            }
            $copy = $transaction->copy()->lockForUpdate()->first();
            $transaction->update([
                'received_by' => $staff->id,
                'returned_at' => now(),
                'return_condition' => $condition,
                'return_remarks' => $remarks,
                'status' => BorrowingTransactionStatus::Returned,
            ]);

            if ($copy !== null) {
                $this->inventoryService->markCopyAsReturned($copy, $condition);
            }

            $bookTitle = $copy?->book()->value('title') ?? 'Transaction #'.$transaction->id;
            $this->auditLogger->record(
                action: 'borrowing.book_returned',
                category: AuditActionCategory::Circulation,
                module: AuditModule::Circulation,
                description: sprintf('Recorded return of "%s" with condition "%s".', $bookTitle, $condition->value),
                actor: $staff,
                subject: $transaction,
                subjectLabel: $copy !== null ? sprintf('%s (%s)', $bookTitle, $copy->accession_number) : $bookTitle,
                oldValues: ['status' => BorrowingTransactionStatus::Borrowed->value],
                newValues: [
                    'status' => BorrowingTransactionStatus::Returned->value,
                    'return_condition' => $condition->value,
                ],
                metadata: array_filter([
                    'copy_id' => $copy?->id,
                    'accession_number' => $copy?->accession_number,
                    'return_remarks' => $remarks,
                ], fn (mixed $value): bool => $value !== null),
            );

            return $transaction;
        }, attempts: 3);
    }
}
