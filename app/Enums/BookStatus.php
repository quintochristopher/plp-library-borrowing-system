<?php

namespace App\Enums;

/**
 * Possible values for `books.book_status`.
 * Archived books are excluded from active borrowing inventory (Business Rule R16).
 */
enum BookStatus: string
{
    case Active = 'active';
    case Archived = 'archived';
}
