<?php

namespace App\Enums;

/**
 * Recorded interaction types for digital book PDFs.
 */
enum DigitalActivityType: string
{
    case View = 'view';

    public function label(): string
    {
        return match ($this) {
            self::View => 'View',
        };
    }
}
