<?php

namespace App\Enums;

/**
 * Values for `physical_book_copies.status`.
 * Only Available copies can be reserved for a new request.
 */
enum CopyStatus: string
{
    case Available = 'available';
    case Reserved = 'reserved';
    case Borrowed = 'borrowed';
    case Damaged = 'damaged';
    case Lost = 'lost';
}
