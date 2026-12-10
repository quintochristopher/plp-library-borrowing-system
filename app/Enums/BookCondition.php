<?php

namespace App\Enums;

/**
 * Condition recorded in `borrowing_transactions.return_condition` when staff
 * process a return. Determines the copy's new status (see toCopyStatus()).
 */
enum BookCondition: string
{
    case Good = 'good';
    case Damaged = 'damaged';
    case Lost = 'lost';

    /**
     * Physical copy status that results from returning a book in this condition.
     */
    public function toCopyStatus(): CopyStatus
    {
        return match ($this) {
            self::Good => CopyStatus::Available,
            self::Damaged => CopyStatus::Damaged,
            self::Lost => CopyStatus::Lost,
        };
    }
}
