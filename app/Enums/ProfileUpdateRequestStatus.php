<?php

namespace App\Enums;

/**
 * Values for `profile_update_requests.status`.
 */
enum ProfileUpdateRequestStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
}
