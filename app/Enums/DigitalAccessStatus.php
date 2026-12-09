<?php

namespace App\Enums;

/**
 * Possible values for `digital_book_files.access_status` (Feature F15).
 */
enum DigitalAccessStatus: string
{
    case Available = 'available';
    case Restricted = 'restricted';
}
