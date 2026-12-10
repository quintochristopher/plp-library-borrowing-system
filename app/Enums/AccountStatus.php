<?php

namespace App\Enums;

/**
 * Values for `users.account_status`.
 *
 * Borrower self-registration starts as Pending. Staff approve (Active) or
 * reject (Rejected) it; an Active account can later be deactivated (Inactive).
 * Only Active accounts may use the system after login.
 */
enum AccountStatus: string
{
    case Pending = 'pending';
    case Active = 'active';
    case Rejected = 'rejected';
    case Inactive = 'inactive';
}
