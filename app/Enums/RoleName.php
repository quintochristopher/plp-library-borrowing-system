<?php

namespace App\Enums;

/**
 * System roles stored in `roles.name` (one role per user via `users.role_id`).
 */
enum RoleName: string
{
    case Administrator = 'administrator';
    case Librarian = 'librarian';
    case Borrower = 'borrower';

    /**
     * Roles that can access the staff side (Requests, Circulation, Books, ...).
     *
     * @return list<self>
     */
    public static function staff(): array
    {
        return [self::Administrator, self::Librarian];
    }
}
