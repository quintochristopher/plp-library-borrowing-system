<?php

namespace App\Enums;

/**
 * Lifecycle statuses for `borrowing_requests.request_status`.
 * Every newly submitted request starts as `Pending` (Business Rule R7).
 */
enum BorrowingRequestStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
}
