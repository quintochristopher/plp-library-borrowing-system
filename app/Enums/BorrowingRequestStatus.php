<?php

namespace App\Enums;

/**
 * Lifecycle of `borrowing_requests.status`.
 *
 * Pending -> Approved (copy reserved, ready for pickup) -> Released (loan created)
 * Pending -> Rejected
 * Pending/Approved -> Cancelled (by the borrower)
 */
enum BorrowingRequestStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';
    case Released = 'released';

    /**
     * Statuses that still count toward the borrower's open requests.
     *
     * @return list<self>
     */
    public static function open(): array
    {
        return [self::Pending, self::Approved];
    }
}
