<?php

namespace App\Services;

use App\Enums\College;
use App\Models\Book;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

/**
 * Centralized access control for per-college catalog filtering and confidential books.
 *
 * Rules:
 * - Authorized staff (administrators & librarians) can view all titles, including confidential
 *   and college-restricted records.
 * - Confidential books (`is_confidential = true`) are hidden from ordinary borrowers and cannot
 *   be viewed, previewed, or borrowed by them.
 * - College-restricted books (`allowed_colleges` non-empty) are visible and borrowable only by
 *   borrowers whose `college` matches one of the allowed college codes.
 * - Books with `allowed_colleges` null/empty and `is_confidential = false` are open to all borrowers.
 */
class BookAccessService
{
    public function canView(User $user, Book $book): bool
    {
        if ($user->isStaff()) {
            return true;
        }

        if ($book->is_archived || $book->is_confidential) {
            return false;
        }

        return $this->matchesAllowedColleges($user, $book);
    }

    public function canBorrow(User $user, Book $book): bool
    {
        if (! $user->isBorrower()) {
            return false;
        }

        if ($book->is_archived || $book->is_confidential) {
            return false;
        }

        return $this->matchesAllowedColleges($user, $book);
    }

    /**
     * Restrict a book query to titles the given user is permitted to see in the catalog.
     *
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->isStaff()) {
            return $query;
        }

        $userCollege = $user->college?->value;

        return $query
            ->where('is_confidential', false)
            ->where(function (Builder $access) use ($userCollege): void {
                $access->whereNull('allowed_colleges')
                    ->orWhereJsonLength('allowed_colleges', 0);

                if ($userCollege !== null) {
                    $access->orWhereJsonContains('allowed_colleges', $userCollege);
                }
            });
    }

    public function denialReason(User $user, Book $book): string
    {
        if ($book->is_confidential) {
            return 'This record is classified as confidential and is restricted to authorized personnel only.';
        }

        if (! $this->matchesAllowedColleges($user, $book)) {
            $codes = $this->allowedCollegeCodes($book);
            if ($codes !== []) {
                return sprintf(
                    'This title is restricted to students from %s.',
                    implode(', ', $codes),
                );
            }

            return 'This title is restricted to select colleges.';
        }

        return 'You do not have permission to access this book.';
    }

    /**
     * @return list<string>
     */
    public function allowedCollegeCodes(Book $book): array
    {
        $allowed = $book->allowed_colleges ?? [];
        $codes = [];

        foreach ($allowed as $value) {
            $college = College::tryFrom((string) $value);
            $codes[] = $college !== null ? $college->code() : strtoupper((string) $value);
        }

        return $codes;
    }

    private function matchesAllowedColleges(User $user, Book $book): bool
    {
        $allowed = $book->allowed_colleges;

        if ($allowed === null || $allowed === []) {
            return true;
        }

        $userCollege = $user->college?->value;

        return $userCollege !== null && in_array($userCollege, $allowed, true);
    }
}
