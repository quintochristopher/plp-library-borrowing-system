<?php

namespace App\Enums;

/**
 * Lifecycle statuses for `borrowing_transactions.transaction_status`.
 * Transactions transition from `Borrowed` to `Returned` (R13) or `Overdue` (R14).
 */
enum BorrowingTransactionStatus: string
{
    case Borrowed = 'borrowed';
    case Returned = 'returned';
    case Overdue = 'overdue';
}
