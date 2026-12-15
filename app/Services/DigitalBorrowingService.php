<?php

namespace App\Services;

use App\Enums\DigitalBorrowingRequestStatus;
use App\Models\Book;
use App\Models\DigitalBorrowingRequest;
use App\Models\User;
use DomainException;

class DigitalBorrowingService
{
    public const DEFAULT_DURATION_DAYS = 3;

    public const MIN_DURATION_DAYS = 1;

    public const MAX_DURATION_DAYS = 30;

    public function submitRequest(User $borrower, Book $book): DigitalBorrowingRequest
    {
        if (! $borrower->isBorrower()) {
            throw new DomainException('Only borrower accounts can submit digital borrowing requests.');
        }

        if ($book->is_archived) {
            throw new DomainException('Archived books cannot be borrowed digitally.');
        }

        if (! $book->hasViewableDigitalFile()) {
            throw new DomainException('This title does not have a digital PDF available.');
        }

        $existing = DigitalBorrowingRequest::query()
            ->where('user_id', $borrower->id)
            ->where('book_id', $book->id)
            ->openOrActive()
            ->first();

        if ($existing !== null) {
            if ($existing->isActiveAccess()) {
                throw new DomainException('You already have active digital viewing access for this title.');
            }

            throw new DomainException('You already have a pending digital borrowing request for this title.');
        }

        return DigitalBorrowingRequest::query()->create([
            'user_id' => $borrower->id,
            'book_id' => $book->id,
            'status' => DigitalBorrowingRequestStatus::Pending,
            'requested_at' => now(),
        ]);
    }

    public function cancelRequest(User $borrower, DigitalBorrowingRequest $request): DigitalBorrowingRequest
    {
        if ($request->user_id !== $borrower->id) {
            throw new DomainException('You can only cancel your own digital borrowing requests.');
        }

        if ($request->status !== DigitalBorrowingRequestStatus::Pending) {
            throw new DomainException('Only pending digital borrowing requests can be cancelled.');
        }

        $request->forceFill([
            'status' => DigitalBorrowingRequestStatus::Cancelled,
            'cancelled_at' => now(),
        ])->save();

        return $request;
    }

    public function approveRequest(
        User $administrator,
        DigitalBorrowingRequest $request,
        int $durationDays = self::DEFAULT_DURATION_DAYS,
    ): DigitalBorrowingRequest {
        if (! $administrator->isAdmin()) {
            throw new DomainException('Only administrators can approve digital borrowing requests.');
        }

        if ($request->status !== DigitalBorrowingRequestStatus::Pending) {
            throw new DomainException('Only pending digital borrowing requests can be approved.');
        }

        $request->loadMissing('book.digitalFile');

        if ($request->book === null || ! $request->book->hasViewableDigitalFile()) {
            throw new DomainException('This book no longer has an available digital PDF.');
        }

        $days = max(self::MIN_DURATION_DAYS, min(self::MAX_DURATION_DAYS, $durationDays));
        $now = now();

        $request->forceFill([
            'status' => DigitalBorrowingRequestStatus::Approved,
            'reviewed_by' => $administrator->id,
            'reviewed_at' => $now,
            'rejection_reason' => null,
            'access_duration_days' => $days,
            'expires_at' => $now->copy()->addDays($days),
        ])->save();

        return $request;
    }

    public function rejectRequest(
        User $administrator,
        DigitalBorrowingRequest $request,
        ?string $reason = null,
    ): DigitalBorrowingRequest {
        if (! $administrator->isAdmin()) {
            throw new DomainException('Only administrators can reject digital borrowing requests.');
        }

        if ($request->status !== DigitalBorrowingRequestStatus::Pending) {
            throw new DomainException('Only pending digital borrowing requests can be rejected.');
        }

        $trimmedReason = $reason !== null ? trim($reason) : null;

        $request->forceFill([
            'status' => DigitalBorrowingRequestStatus::Rejected,
            'reviewed_by' => $administrator->id,
            'reviewed_at' => now(),
            'rejection_reason' => $trimmedReason !== '' ? $trimmedReason : null,
            'access_duration_days' => null,
            'expires_at' => null,
        ])->save();

        return $request;
    }

    public function hasActiveAccess(User $user, Book $book): bool
    {
        if ($user->isStaff()) {
            return true;
        }

        return DigitalBorrowingRequest::query()
            ->where('user_id', $user->id)
            ->where('book_id', $book->id)
            ->activeAccess()
            ->exists();
    }

    public function latestForUserAndBook(User $user, Book $book): ?DigitalBorrowingRequest
    {
        $active = DigitalBorrowingRequest::query()
            ->where('user_id', $user->id)
            ->where('book_id', $book->id)
            ->activeAccess()
            ->latest('expires_at')
            ->first();

        if ($active !== null) {
            return $active;
        }

        $pending = DigitalBorrowingRequest::query()
            ->where('user_id', $user->id)
            ->where('book_id', $book->id)
            ->pending()
            ->latest('requested_at')
            ->first();

        if ($pending !== null) {
            return $pending;
        }

        return DigitalBorrowingRequest::query()
            ->where('user_id', $user->id)
            ->where('book_id', $book->id)
            ->latest('requested_at')
            ->orderByDesc('id')
            ->first();
    }
}
