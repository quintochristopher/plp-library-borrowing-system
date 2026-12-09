<?php

namespace App\Enums;

/**
 * Physical condition values for `physical_book_copies.condition`
 * and `book_returns.book_condition` (Feature F26, Business Rule R12).
 */
enum BookCondition: string
{
    case Good = 'good';
    case Damaged = 'damaged';
    case Lost = 'lost';
}
