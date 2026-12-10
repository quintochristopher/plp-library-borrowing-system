<?php

namespace App\Enums;

/**
 * Values for `borrowing_transactions.status`.
 *
 * "Overdue" is intentionally NOT a stored status: a loan is overdue when it is
 * Borrowed and its due_at is in the past (see BorrowingTransaction::scopeOverdue()).
 */
enum BorrowingTransactionStatus: string
{
    case Borrowed = 'borrowed';
    case Returned = 'returned';
}
