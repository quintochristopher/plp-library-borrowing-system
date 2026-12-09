<?php

namespace App\Enums;

/**
 * Possible values for `physical_book_copies.copy_status`.
 * Only `Available` copies count toward borrowing availability (Business Rule R16).
 */
enum CopyStatus: string
{
    case Available = 'available';
    case Borrowed = 'borrowed';
    case Damaged = 'damaged';
    case Lost = 'lost';
}
