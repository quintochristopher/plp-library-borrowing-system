import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { BookCheck, BookOpenCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import { BookReleaseDialog } from '@/components/borrowing/book-release-dialog';
import { BookReturnForm } from '@/components/borrowing/book-return-form';
import { BorrowingTransactionTable } from '@/components/borrowing/borrowing-transaction-table';
import { RequestStatusBadge } from '@/components/borrowing/request-status-badge';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { useDebouncedPageSearch } from '@/hooks/use-debounced-page-search';
import type {
    BookReleaseFormData,
    BookReturnFormData,
    BorrowingRequest,
    BorrowingTransaction,
} from '@/types/borrowing';
import type { ReportPagination } from '@/types/reporting';

type LibrarianCirculationIndexProps = {
    approvedRequests?: BorrowingRequest[];
    activeTransactions?: BorrowingTransaction[];
    borrowingDays: number;
    error?: string | null;
    tab: 'release' | 'return';
    timing: 'all' | 'overdue' | 'on-time';
    pagination?: ReportPagination;
    search?: string;
};

// PLBS Phase 3.4 (F20–F22): Librarian circulation desk for releasing approved requests
// and recording physical book returns with condition inspection.
export default function LibrarianCirculationIndex({
    approvedRequests = [],
    activeTransactions = [],
    borrowingDays,
    error = null,
    tab: activeTab,
    timing,
    pagination,
    search: appliedSearch = '',
}: LibrarianCirculationIndexProps) {
    const { capabilities } = usePage().props;
    const canSearch = capabilities.canManageCategories;
    const { search, changeSearch } = useDebouncedPageSearch(
        '/librarian/circulation',
        appliedSearch,
        activeTab === 'return' ? { tab: activeTab, timing } : {},
    );

    const circulationHref = (
        tab: 'release' | 'return',
        loanTiming?: string,
    ) => {
        const query = new URLSearchParams();
        if (tab === 'return') query.set('tab', tab);
        if (loanTiming) query.set('timing', loanTiming);
        if (canSearch && search.trim()) query.set('search', search.trim());
        const filters = query.toString();
        return '/librarian/circulation' + (filters ? '?' + filters : '');
    };

    const [requestToRelease, setRequestToRelease] =
        useState<BorrowingRequest | null>(null);
    const [transactionToReturn, setTransactionToReturn] =
        useState<BorrowingTransaction | null>(null);

    const releaseForm = useForm<BookReleaseFormData>({
        copy_id: '',
        borrowing_days: String(borrowingDays),
    });

    const returnForm = useForm<BookReturnFormData>({
        book_condition: 'good',
        remarks: '',
    });

    const openReleaseDialog = (request: BorrowingRequest) => {
        setRequestToRelease(request);
        releaseForm.setData({
            copy_id: '',
            borrowing_days: String(borrowingDays),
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
                <div className="flex flex-wrap gap-2 border-b border-border pb-3">
                    <Button
                        asChild
                        variant={
                            activeTab === 'release' ? 'default' : 'outline'
                        }
                        className="h-11"
                    >
                        <Link href={circulationHref('release')}>
                            <BookOpenCheck
                                className="size-4"
                                aria-hidden="true"
                            />
                            Ready for Release
                        </Link>
                    </Button>
                    <Button
                        asChild
                        variant={activeTab === 'return' ? 'default' : 'outline'}
                        className="h-11"
                    >
                        <Link href={circulationHref('return')}>
                            <BookCheck className="size-4" aria-hidden="true" />
                            Record Returns
                        </Link>
                    </Button>
                    {canSearch && (
                        <Input
                            type="search"
                            aria-label="Search circulation"
                            placeholder="Search borrower, title, or copy"
                            className="h-11 w-full sm:ml-auto sm:w-72"
                            maxLength={255}
                            value={search}
                            onChange={(event) =>
                                changeSearch(event.target.value)
                            }
                        />
                    )}
                </div>

                {activeTab === 'return' && (
                    <nav
                        className="flex flex-wrap gap-2"
                        aria-label="Loan timing"
                    >
                        {(
                            [
                                ['all', 'All active'],
                                ['overdue', 'Overdue'],
                                ['on-time', 'On time'],
                            ] as const
                        ).map(([value, label]) => (
                            <Button
                                asChild
                                key={value}
                                size="sm"
                                variant={
                                    timing === value ? 'secondary' : 'outline'
                                }
                            >
                                <Link
                                    href={circulationHref('return', value)}
                                    aria-current={
                                        timing === value ? 'page' : undefined
                                    }
                                >
                                    {label}
                                </Link>
                            </Button>
                        ))}
                    </nav>
                )}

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
                                    {appliedSearch
                                        ? 'No requests match your search'
                                        : 'No approved requests awaiting release'}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {appliedSearch
                                        ? 'Try a different search or clear the search field.'
                                        : 'Approved requests appear here until a physical copy is released at the counter.'}
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <ReleaseQueue
                            requests={approvedRequests}
                            onRelease={openReleaseDialog}
                        />
                    )
                ) : activeTransactions.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                            <BookCheck
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <h2 className="text-lg font-semibold">
                                No matching active loans
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Released physical books awaiting return will
                                appear here.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <BorrowingTransactionTable
                        transactions={activeTransactions}
                        onReturnClick={openReturnDialog}
                    />
                )}

                {pagination && (
                    <ResultsPagination
                        page={pagination}
                        label="Circulation pages"
                    />
                )}

                <BookReleaseDialog
                    request={requestToRelease}
                    availableCopies={requestToRelease?.available_copies ?? []}
                    data={releaseForm.data}
                    errors={releaseForm.errors}
                    open={Boolean(requestToRelease)}
                    processing={releaseForm.processing}
                    borrowingDays={borrowingDays}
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

function ReleaseQueue({
    requests,
    onRelease,
}: {
    requests: BorrowingRequest[];
    onRelease: (request: BorrowingRequest) => void;
}) {
    return (
        <>
            <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
                <Table
                    className="staff-table"
                    aria-label="Requests ready for release"
                >
                    <TableHeader>
                        <TableRow>
                            <TableHead>Borrower</TableHead>
                            <TableHead>Book &amp; Copy</TableHead>
                            <TableHead>Approved</TableHead>
                            <TableHead>Pickup deadline</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">
                                Actions
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {requests.map((request) => (
                            <TableRow key={request.id}>
                                <TableCell>
                                    <div className="font-medium wrap-anywhere">
                                        {request.borrower.name}
                                    </div>
                                    {request.borrower.student_id && (
                                        <div className="text-xs text-muted-foreground">
                                            {request.borrower.student_id}
                                        </div>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <div className="font-medium wrap-anywhere">
                                        {request.book.title}
                                    </div>
                                    {request.reserved_accession_number && (
                                        <div className="text-xs text-muted-foreground">
                                            Copy:{' '}
                                            {request.reserved_accession_number}
                                        </div>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {request.reviewed_at ??
                                        request.request_date}
                                </TableCell>
                                <TableCell>
                                    {request.pickup_deadline ?? '—'}
                                </TableCell>
                                <TableCell>
                                    <RequestStatusBadge
                                        status={request.request_status}
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    <ReleaseCopyButton
                                        request={request}
                                        onRelease={onRelease}
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <div className="grid gap-3 md:hidden">
                {requests.map((request) => (
                    <Card key={request.id} className="py-4">
                        <CardContent className="space-y-3 px-4">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h2 className="font-semibold wrap-anywhere">
                                        {request.book.title}
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        {request.borrower.name}
                                        {request.borrower.student_id &&
                                            ' · ' + request.borrower.student_id}
                                    </p>
                                </div>
                                <RequestStatusBadge
                                    status={request.request_status}
                                />
                            </div>
                            <dl className="grid grid-cols-2 gap-2 text-xs">
                                {request.reserved_accession_number && (
                                    <div>
                                        <dt className="text-muted-foreground">
                                            Reserved copy
                                        </dt>
                                        <dd>
                                            {request.reserved_accession_number}
                                        </dd>
                                    </div>
                                )}
                                <div>
                                    <dt className="text-muted-foreground">
                                        Approved
                                    </dt>
                                    <dd>
                                        {request.reviewed_at ??
                                            request.request_date}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        Pickup deadline
                                    </dt>
                                    <dd>{request.pickup_deadline ?? '—'}</dd>
                                </div>
                            </dl>
                            <ReleaseCopyButton
                                request={request}
                                onRelease={onRelease}
                                mobile
                            />
                        </CardContent>
                    </Card>
                ))}
            </div>
        </>
    );
}

function ReleaseCopyButton({
    request,
    onRelease,
    mobile = false,
}: {
    request: BorrowingRequest;
    onRelease: (request: BorrowingRequest) => void;
    mobile?: boolean;
}) {
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            className={mobile ? 'min-h-11 w-full' : 'min-h-11'}
            onClick={() => onRelease(request)}
        >
            <BookOpenCheck className="size-4" aria-hidden="true" />
            Release copy
        </Button>
    );
}

LibrarianCirculationIndex.layout = {
    headerHeading: {
        title: 'Circulation Desk',
        description:
            'Release approved physical book requests and record returned copies.',
    },
};
