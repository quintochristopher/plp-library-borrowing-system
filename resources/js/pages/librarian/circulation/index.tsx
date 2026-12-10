import { Head, useForm } from '@inertiajs/react';
import { BookCheck, BookOpenCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import { BookReleaseDialog } from '@/components/borrowing/book-release-dialog';
import { BookReturnForm } from '@/components/borrowing/book-return-form';
import { BorrowingTransactionTable } from '@/components/borrowing/borrowing-transaction-table';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type {
    BookReleaseFormData,
    BookReturnFormData,
    BorrowingRequest,
    BorrowingTransaction,
} from '@/types/borrowing';

type LibrarianCirculationIndexProps = {
    approvedRequests?: BorrowingRequest[];
    activeTransactions?: BorrowingTransaction[];
    allowCustomDays?: boolean;
    error?: string | null;
};

// PLBS Phase 3.4 (F20–F22): Librarian circulation desk for releasing approved requests
// and recording physical book returns with condition inspection.
export default function LibrarianCirculationIndex({
    approvedRequests = [],
    activeTransactions = [],
    allowCustomDays = false,
    error = null,
}: LibrarianCirculationIndexProps) {
    const [activeTab, setActiveTab] = useState<'release' | 'return'>('release');
    const [requestToRelease, setRequestToRelease] =
        useState<BorrowingRequest | null>(null);
    const [transactionToReturn, setTransactionToReturn] =
        useState<BorrowingTransaction | null>(null);

    const releaseForm = useForm<BookReleaseFormData>({
        copy_id: '',
        borrowing_days: '7',
    });

    const returnForm = useForm<BookReturnFormData>({
        book_condition: 'good',
        remarks: '',
    });

    const openReleaseDialog = (request: BorrowingRequest) => {
        setRequestToRelease(request);
        releaseForm.setData({
            copy_id: '',
            borrowing_days: '7',
        });
        releaseForm.clearErrors();
    };

    const openReturnDialog = (transaction: BorrowingTransaction) => {
        setTransactionToReturn(transaction);
        returnForm.setData({
            book_condition: 'good',
            remarks: '',
        });
        returnForm.clearErrors();
    };

    const handleReleaseSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!requestToRelease) return;

        releaseForm.post(`/librarian/requests/${requestToRelease.id}/release`, {
            preserveScroll: true,
            onSuccess: () => setRequestToRelease(null),
        });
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
            <Head title="Circulation Desk" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <Heading
                    title="Circulation Desk"
                    description="Release approved physical book requests and record returned copies."
                />

                <div className="flex flex-wrap gap-2 border-b border-border pb-3">
                    <Button
                        type="button"
                        variant={activeTab === 'release' ? 'default' : 'outline'}
                        className="h-11"
                        onClick={() => setActiveTab('release')}
                    >
                        <BookOpenCheck className="size-4" aria-hidden="true" />
                        Ready for Release ({approvedRequests.length})
                    </Button>
                    <Button
                        type="button"
                        variant={activeTab === 'return' ? 'default' : 'outline'}
                        className="h-11"
                        onClick={() => setActiveTab('return')}
                    >
                        <BookCheck className="size-4" aria-hidden="true" />
                        Active Loans ({activeTransactions.length})
                    </Button>
                </div>

                {error && (
                    <AlertError
                        title="Unable to load circulation data"
                        errors={[error]}
                    />
                )}

                {activeTab === 'release' ? (
                    approvedRequests.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                                <BookOpenCheck
                                    className="size-10 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <h2 className="text-lg font-semibold">
                                    No approved requests awaiting release
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Approved requests appear here until a physical copy is released at the counter.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-3 md:grid-cols-2">
                            {approvedRequests.map((request) => (
                                <Card key={request.id} className="py-4">
                                    <CardContent className="flex flex-wrap items-center justify-between gap-4 px-4">
                                        <div className="space-y-1">
                                            <h2 className="font-semibold">
                                                {request.book.title}
                                            </h2>
                                            <p className="text-sm text-muted-foreground">
                                                Borrower: {request.borrower.name}
                                                {request.borrower.student_id
                                                    ? ` (${request.borrower.student_id})`
                                                    : ''}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Approved{' '}
                                                {request.reviewed_at ??
                                                    request.request_date}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            className="h-11"
                                            onClick={() =>
                                                openReleaseDialog(request)
                                            }
                                        >
                                            Release copy
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )
                ) : activeTransactions.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                            <BookCheck
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <h2 className="text-lg font-semibold">
                                No active loans
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Released physical books awaiting return will appear here.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <BorrowingTransactionTable
                        transactions={activeTransactions}
                        onReturnClick={openReturnDialog}
                    />
                )}

                <BookReleaseDialog
                    request={requestToRelease}
                    availableCopies={requestToRelease?.available_copies ?? []}
                    data={releaseForm.data}
                    errors={releaseForm.errors}
                    open={Boolean(requestToRelease)}
                    processing={releaseForm.processing}
                    allowCustomDays={allowCustomDays}
                    onOpenChange={(open) => {
                        if (!open) setRequestToRelease(null);
                    }}
                    onChange={(field, value) =>
                        releaseForm.setData((prev) => ({
                            ...prev,
                            [field]: value,
                        }))
                    }
                    onSubmit={handleReleaseSubmit}
                />

                <Dialog
                    open={Boolean(transactionToReturn)}
                    onOpenChange={(open) => {
                        if (!open) setTransactionToReturn(null);
                    }}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Record book return</DialogTitle>
                            <DialogDescription>
                                Inspect the returned physical copy and record its condition.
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
