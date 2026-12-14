<?php

namespace App\Enums;

/**
 * Recorded interaction types for digital book PDFs.
 */
enum DigitalActivityType: string
{
    case View = 'view';
    case Download = 'download';

    public function label(): string
    {
        return match ($this) {
            self::View => 'View',
            self::Download => 'Download',
        };
    }
}
