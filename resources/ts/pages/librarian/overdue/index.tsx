import { Head, useForm } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import { BookReturnForm } from '@/components/borrowing/book-return-form';
import { BorrowingTransactionTable } from '@/components/borrowing/borrowing-transaction-table';
import Heading from '@/components/heading';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type {
    BookReturnFormData,
    BorrowingTransaction,
    PaginatedBorrowingTransactions,
} from '@/types/borrowing';

type LibrarianOverdueIndexProps = {
    transactions?: PaginatedBorrowingTransactions;
    error?: string | null;
};

// PLBS Phase 3.4 (F23, Should priority): Librarian overdue monitoring list.
// Relies strictly on server-filtered unreturned loans past due date, not client clock math.
export default function LibrarianOverdueIndex({
    transactions,
    error = null,
}: LibrarianOverdueIndexProps) {
    const [transactionToReturn, setTransactionToReturn] =
        useState<BorrowingTransaction | null>(null);

    const returnForm = useForm<BookReturnFormData>({
        book_condition: 'good',
        remarks: '',
    });

    const items = transactions?.data ?? [];

    const openReturnDialog = (transaction: BorrowingTransaction) => {
        setTransactionToReturn(transaction);
        returnForm.setData({
            book_condition: 'good',
            remarks: '',
        });
        returnForm.clearErrors();
    };

    const handleReturnSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!transactionToReturn) return;

        returnForm.post(
            `/librarian/transactions/${transactionToReturn.id}/return`,
            {
                preserveScroll: true,
                onSuccess: () => setTransactionToReturn(null),
            },
        );
    };

    return (
        <>
            <Head title="Overdue Books" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <Heading
                    title="Overdue Books"
                    description="Monitor unreturned physical book loans whose due dates have passed."
                />

                {error && (
                    <AlertError
                        title="Unable to load overdue loans"
                        errors={[error]}
                    />
                )}

                {items.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                            <AlertTriangle
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <h2 className="text-lg font-semibold">
                                No overdue loans
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                All active physical book loans are currently
                                within their due dates.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <BorrowingTransactionTable
                        transactions={items}
                        showOverdueDays
                        onReturnClick={openReturnDialog}
                    />
                )}

                <Dialog
                    open={Boolean(transactionToReturn)}
                    onOpenChange={(open) => {
                        if (!open) setTransactionToReturn(null);
                    }}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Record overdue return</DialogTitle>
                            <DialogDescription>
                                Inspect the returned physical copy and record
                                its condition.
                            </DialogDescription>
                        </DialogHeader>
                        {transactionToReturn && (
                            <BookReturnForm
                                transaction={transactionToReturn}
                                data={returnForm.data}
                                errors={returnForm.errors}
                                processing={returnForm.processing}
                                onChange={(field, value) =>
                                    returnForm.setData((prev) => ({
                                        ...prev,
                                        [field]: value,
                                    }))
                                }
                                onCancel={() => setTransactionToReturn(null)}
                                onSubmit={handleReturnSubmit}
                            />
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}
