<?php

namespace App\Services;

use App\Enums\BookCondition;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\PhysicalBookCopy;
use Illuminate\Database\Eloquent\Builder;

/**
 * Service layer for physical book inventory and copy availability tracking.
 */
class InventoryService
{
    /** @return array<string, int> */
    public function statusSummary(?Builder $copies = null): array
    {
        $counts = ($copies ?? PhysicalBookCopy::query())->toBase()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $summary = ['total' => (int) $counts->sum()];
        foreach (CopyStatus::cases() as $status) {
            $summary[$status->value] = (int) $counts->get($status->value, 0);
        }

        return $summary;
    }

    /**
     * Count how many physical copies of a book are currently available to request.
     * Archived titles and reserved/borrowed/damaged/lost copies are excluded.
     */
    public function countAvailableCopies(Book $book): int
    {
        if ($book->is_archived) {
            return 0;
        }

        return $book->availablePhysicalCopies()->count();
    }

    /**
     * Determine whether at least one physical copy can be requested.
     */
    public function hasAvailableCopy(Book $book): bool
    {
        return $this->countAvailableCopies($book) > 0;
    }

    /**
     * Find the next available physical copy of a book ready to be reserved or released.
     */
    public function findFirstAvailableCopy(Book $book, bool $lock = false): ?PhysicalBookCopy
    {
        if ($book->is_archived) {
            return null;
        }

        return $book->availablePhysicalCopies()
            ->orderBy('id')
            ->when($lock, fn ($query) => $query->lockForUpdate())
            ->first();
    }

    /**
     * Reserve a physical copy when a borrowing request is approved.
     */
    public function markCopyAsReserved(PhysicalBookCopy $copy): PhysicalBookCopy
    {
        $copy->update([
            'status' => CopyStatus::Reserved,
        ]);

        return $copy;
    }

    /**
     * Return a reserved copy to the shelf (e.g., if the approved request is cancelled).
     */
    public function markCopyAsAvailable(PhysicalBookCopy $copy): PhysicalBookCopy
    {
        $copy->update([
            'status' => CopyStatus::Available,
        ]);

        return $copy;
    }

    /**
     * Mark a physical copy as borrowed when released to a borrower.
     */
    public function markCopyAsBorrowed(PhysicalBookCopy $copy): PhysicalBookCopy
    {
        $copy->update([
            'status' => CopyStatus::Borrowed,
        ]);

        return $copy;
    }

    /**
     * Update a physical copy's status when returned based on its inspected condition:
     *   good    -> available
     *   damaged -> damaged
     *   lost    -> lost
     */
    public function markCopyAsReturned(PhysicalBookCopy $copy, BookCondition $condition): PhysicalBookCopy
    {
        $copy->update([
            'status' => $condition->toCopyStatus(),
        ]);

        return $copy;
    }
}
