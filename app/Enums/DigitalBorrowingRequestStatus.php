<?php

namespace App\Enums;

/**
 * Lifecycle of `digital_borrowing_requests.status`.
 *
 * Pending -> Approved (temporary PDF viewing access granted until `expires_at`)
 * Pending -> Rejected (declined by an administrator)
 * Pending -> Cancelled (withdrawn by the borrower)
 */
enum DigitalBorrowingRequestStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Pending',
            self::Approved => 'Approved',
            self::Rejected => 'Rejected',
            self::Cancelled => 'Cancelled',
        };
    }
}
