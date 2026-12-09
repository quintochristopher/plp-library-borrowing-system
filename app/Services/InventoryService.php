<?php

namespace App\Services;

use App\Enums\BookCondition;
use App\Enums\BookStatus;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\PhysicalBookCopy;

/**
 * Service layer for physical book inventory and availability tracking.
 * Implements SDD Business Rules R6, R11, R12, and R16.
 */
class InventoryService
{
    /**
     * Count how many physical copies of a book are currently available to borrow.
     * Archived books and damaged/lost/borrowed copies are excluded (Business Rule R16).
     */
    public function countAvailableCopies(Book $book): int
    {
        if ($book->book_status !== BookStatus::Active) {
            return 0;
        }

        return $book->availablePhysicalCopies()->count();
    }

    /**
     * Determine whether at least one physical copy can be requested (Business Rule R6).
     */
    public function hasAvailableCopy(Book $book): bool
    {
        return $this->countAvailableCopies($book) > 0;
    }

    /**
     * Find the next available physical copy of a book ready to be released.
     */
    public function findFirstAvailableCopy(Book $book): ?PhysicalBookCopy
    {
        if ($book->book_status !== BookStatus::Active) {
            return null;
        }

        return $book->availablePhysicalCopies()
            ->orderBy('copy_id')
            ->first();
    }

    /**
     * Mark a physical copy as borrowed when released to a borrower (Business Rule R11).
     */
    public function markCopyAsBorrowed(PhysicalBookCopy $copy): PhysicalBookCopy
    {
        $copy->update([
            'copy_status' => CopyStatus::Borrowed,
        ]);

        return $copy;
    }

    /**
     * Update a physical copy's status and condition when returned (Business Rules R11, R12, R16).
     *
     * - Good condition    -> copy becomes `available` again
     * - Damaged condition -> copy is marked `damaged` (excluded from available inventory)
     * - Lost condition    -> copy is marked `lost` (excluded from available inventory)
     */
    public function markCopyAsReturned(PhysicalBookCopy $copy, BookCondition $condition): PhysicalBookCopy
    {
        $newStatus = match ($condition) {
            BookCondition::Good => CopyStatus::Available,
            BookCondition::Damaged => CopyStatus::Damaged,
            BookCondition::Lost => CopyStatus::Lost,
        };

        $copy->update([
            'copy_status' => $newStatus,
            'condition' => $condition,
        ]);

        return $copy;
    }
}
