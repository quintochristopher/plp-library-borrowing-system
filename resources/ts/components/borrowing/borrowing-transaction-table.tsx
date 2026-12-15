import { RotateCcw } from 'lucide-react';
import { TransactionStatusBadge } from '@/components/borrowing/transaction-status-badge';
import { CopyConditionBadge } from '@/components/inventory/copy-condition-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { HistoryTransaction } from '@/types/reporting';

type BorrowingTransactionTableProps<T extends HistoryTransaction> = {
    transactions: T[];
    onReturnClick?: (transaction: T) => void;
    showOverdueDays?: boolean;
    history?: boolean;
    showBorrower?: boolean;
};

// PLBS Phase 3.4 (F20–F23): Shared librarian table for active loans and overdue monitoring.
// Uses responsive cards on narrow screens to avoid horizontal scrolling.
// F30: History is read-only and displays the recorded return condition.
// Borrower pages hide identity, while circulation retains its existing defaults.
export function BorrowingTransactionTable<T extends HistoryTransaction>({
    transactions,
    onReturnClick,
    showOverdueDays = false,
    history = false,
    showBorrower = true,
}: BorrowingTransactionTableProps<T>) {
    const returnAction = history ? undefined : onReturnClick;

    return (
        <>
            <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
                <Table className={showBorrower ? 'staff-table' : undefined}>
                    <TableHeader>
                        <TableRow>
                            {showBorrower && <TableHead>Borrower</TableHead>}
                            <TableHead>Book &amp; Copy</TableHead>
                            <TableHead>Borrowed</TableHead>
                            <TableHead>Due date</TableHead>
                            <TableHead>Status</TableHead>
                            {history && (
                                <>
                                    <TableHead>Return date</TableHead>
                                    <TableHead>Return condition</TableHead>
                                </>
                            )}
                            {showOverdueDays && <TableHead>Overdue</TableHead>}
                            {returnAction && (
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            )}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {transactions.map((transaction) => (
                            <TableRow key={transaction.id}>
                                {showBorrower && (
                                    <TableCell>
                                        <div className="font-medium">
                                            {transaction.borrower?.name ??
                                                'Unavailable'}
                                        </div>
                                        {transaction.borrower?.student_id && (
                                            <div className="text-xs text-muted-foreground">
                                                {
                                                    transaction.borrower
                                                        .student_id
                                                }
                                            </div>
                                        )}
                                    </TableCell>
                                )}
                                <TableCell>
                                    <div className="font-medium">
                                        {transaction.book.title}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        Copy:{' '}
                                        {transaction.copy.accession_number}
                                    </div>
                                </TableCell>
                                <TableCell>{transaction.borrow_date}</TableCell>
                                <TableCell>{transaction.due_date}</TableCell>
                                <TableCell>
                                    <TransactionStatusBadge
                                        status={transaction.transaction_status}
                                    />
                                </TableCell>
                                {history && (
                                    <>
                                        <TableCell>
                                            {returnDate(transaction)}
                                        </TableCell>
                                        <TableCell>
                                            <ReturnCondition
                                                transaction={transaction}
                                            />
                                        </TableCell>
                                    </>
                                )}
                                {showOverdueDays && (
                                    <TableCell className="text-sm font-medium text-destructive">
                                        {typeof transaction.overdue_days ===
                                        'number'
                                            ? `${transaction.overdue_days} ${
                                                  transaction.overdue_days === 1
                                                      ? 'day'
                                                      : 'days'
                                              }`
                                            : '—'}
                                    </TableCell>
                                )}
                                {returnAction && (
                                    <TableCell className="text-right">
                                        {transaction.transaction_status !==
                                        'returned' ? (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="min-h-11"
                                                onClick={() =>
                                                    returnAction(transaction)
                                                }
                                            >
                                                <RotateCcw
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Record return
                                            </Button>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">
                                                Returned
                                            </span>
                                        )}
                                    </TableCell>
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <div className="grid gap-3 md:hidden">
                {transactions.map((transaction) => (
                    <Card key={transaction.id} className="py-4">
                        <CardContent className="space-y-3 px-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h2 className="font-semibold">
                                        {transaction.book.title}
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        {showBorrower &&
                                            `${transaction.borrower?.name ?? 'Unavailable'} • `}
                                        Copy {transaction.copy.accession_number}
                                    </p>
                                    {history &&
                                        showBorrower &&
                                        transaction.borrower?.student_id && (
                                            <p className="text-xs text-muted-foreground">
                                                Student ID:{' '}
                                                {
                                                    transaction.borrower
                                                        .student_id
                                                }
                                            </p>
                                        )}
                                </div>
                                <TransactionStatusBadge
                                    status={transaction.transaction_status}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                                <div>
                                    <span>Borrowed: </span>
                                    <span className="font-medium text-foreground">
                                        {transaction.borrow_date}
                                    </span>
                                </div>
                                <div>
                                    <span>Due: </span>
                                    <span className="font-medium text-foreground">
                                        {transaction.due_date}
                                    </span>
                                </div>
                                {history && (
                                    <>
                                        <div>
                                            <span>Return date: </span>
                                            <span className="font-medium text-foreground">
                                                {returnDate(transaction)}
                                            </span>
                                        </div>
                                        <div className="space-y-1">
                                            <div>Return condition</div>
                                            <ReturnCondition
                                                transaction={transaction}
                                            />
                                        </div>
                                    </>
                                )}
                            </div>

                            {showOverdueDays &&
                                typeof transaction.overdue_days ===
                                    'number' && (
                                    <p className="text-xs font-medium text-destructive">
                                        Overdue by {transaction.overdue_days}{' '}
                                        {transaction.overdue_days === 1
                                            ? 'day'
                                            : 'days'}
                                    </p>
                                )}

                            {returnAction &&
                                transaction.transaction_status !==
                                    'returned' && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-11 w-full"
                                        onClick={() =>
                                            returnAction(transaction)
                                        }
                                    >
                                        <RotateCcw
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Record return
                                    </Button>
                                )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </>
    );
}

function returnDate(transaction: HistoryTransaction) {
    return (
        transaction.book_return?.return_date ??
        (transaction.transaction_status === 'returned'
            ? 'Unavailable'
            : 'Not yet returned')
    );
}

function ReturnCondition({ transaction }: { transaction: HistoryTransaction }) {
    return transaction.book_return ? (
        <CopyConditionBadge
            condition={transaction.book_return.book_condition}
        />
    ) : (
        <span className="text-muted-foreground">
            {transaction.transaction_status === 'returned'
                ? 'Unavailable'
                : 'Pending return'}
        </span>
    );
}
