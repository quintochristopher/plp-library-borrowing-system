<?php

namespace App\Enums;

/**
 * Possible values for `users.account_status`.
 * Used by admins (F4) and during login (F1) to block inactive accounts.
 */
enum AccountStatus: string
{
    case Active = 'active';
    case Inactive = 'inactive';
}
