import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    BookOpen,
    BookOpenCheck,
    CheckCircle2,
    Library,
    X,
} from 'lucide-react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { BookCover } from '@/components/books/book-cover';
import InputError from '@/components/input-error';
import { TransactionStatusBadge } from '@/components/borrowing/transaction-status-badge';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type {
    BorrowingHistoryProps,
    HistoryFilters,
    HistoryTransaction,
} from '@/types/reporting';

type HistorySummary = {
    total: number;
    borrowed: number;
    overdue: number;
    returned: number;
};

type StatusKey = '' | NonNullable<HistoryFilters['status']>;

const TABS: {
    value: StatusKey;
    label: string;
    countKey: keyof HistorySummary;
}[] = [
    { value: '', label: 'All', countKey: 'total' },
    { value: 'borrowed', label: 'Borrowed', countKey: 'borrowed' },
    { value: 'overdue', label: 'Overdue', countKey: 'overdue' },
    { value: 'returned', label: 'Returned', countKey: 'returned' },
];

const STATS = [
    {
        key: 'total',
        label: 'Total loans',
        icon: Library,
        tone: 'bg-primary/10 text-primary',
    },
    {
        key: 'borrowed',
        label: 'Currently borrowed',
        icon: BookOpenCheck,
        tone: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    },
    {
        key: 'overdue',
        label: 'Overdue',
        icon: AlertTriangle,
        tone: 'bg-destructive/10 text-destructive',
    },
    {
        key: 'returned',
        label: 'Returned',
        icon: CheckCircle2,
        tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
] as const;

function daysUntil(date: string): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Math.round(
        (new Date(`${date}T00:00:00`).getTime() - today.getTime()) / 86_400_000,
    );
}

function DueHint({ loan }: { loan: HistoryTransaction }) {
    if (loan.book_return) {
        return (
            <span className="text-muted-foreground">
                Returned {loan.book_return.return_date}
            </span>
        );
    }

    if (loan.transaction_status === 'overdue') {
        const days = loan.overdue_days ?? Math.abs(daysUntil(loan.due_date));

        return (
            <span className="font-medium text-destructive">
                {days} {days === 1 ? 'day' : 'days'} overdue — please return
                soon
            </span>
        );
    }

    const days = daysUntil(loan.due_date);

    return (
        <span
            className={cn(
                'font-medium',
                days <= 2
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-foreground',
            )}
        >
            {days <= 0
                ? 'Due today'
                : `Due in ${days} ${days === 1 ? 'day' : 'days'}`}
        </span>
    );
}

function LoanCard({ loan }: { loan: HistoryTransaction }) {
    return (
        <Card className="gap-0 py-0 transition-shadow hover:shadow-md">
            <CardContent className="flex gap-4 p-4">
                <Link
                    href={`/books/${loan.book.id}`}
                    className="w-14 shrink-0 sm:w-16"
                >
                    <BookCover
                        title={loan.book.title}
                        coverUrl={loan.book.cover_url}
                        className="rounded-md shadow-sm"
                    />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <Link
                                href={`/books/${loan.book.id}`}
                                className="line-clamp-1 font-semibold hover:text-primary hover:underline"
                            >
                                {loan.book.title}
                            </Link>
                            <p className="text-sm text-muted-foreground">
                                {loan.book.author}
                                <span className="mx-1.5">·</span>
                                <span className="font-mono text-xs">
                                    {loan.copy.accession_number}
                                </span>
                            </p>
                        </div>
                        <TransactionStatusBadge
                            status={loan.transaction_status}
                        />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t pt-3 text-xs">
                        <dl className="flex flex-wrap gap-x-6 gap-y-1">
                            <div>
                                <dt className="text-muted-foreground">
                                    Borrowed
                                </dt>
                                <dd className="font-medium">
                                    {loan.borrow_date}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Due</dt>
                                <dd className="font-medium">{loan.due_date}</dd>
                            </div>
                            {loan.book_return?.book_condition && (
                                <div>
                                    <dt className="text-muted-foreground">
                                        Condition
                                    </dt>
                                    <dd className="font-medium capitalize">
                                        {loan.book_return.book_condition}
                                    </dd>
                                </div>
                            )}
                        </dl>
                        <DueHint loan={loan} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// F30: The borrower endpoint must query only the authenticated user's loans.
// This page has no borrower selector, identity column, or staff action.
export default function BorrowerHistoryIndex({
    historyUrl = '/borrower/history',
    transactions,
    filters = {},
    error,
    summary,
}: BorrowingHistoryProps & { summary?: HistorySummary }) {
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState(filters.start_date ?? '');
    const [endDate, setEndDate] = useState(filters.end_date ?? '');
    const [status, setStatus] = useState<StatusKey>(filters.status ?? '');
    const hasDates = Boolean(startDate || endDate);
    const invalidRange = Boolean(startDate && endDate && endDate < startDate);

    const visit = (next: {
        status?: StatusKey;
        start_date?: string;
        end_date?: string;
    }) => {
        const query = {
            status,
            start_date: filters.start_date ?? '',
            end_date: filters.end_date ?? '',
            ...next,
        };
        const clean = Object.fromEntries(
            Object.entries(query).filter(([, value]) => value),
        );

        router.get(historyUrl, clean, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });
    };

    const changeDates = (start: string, end: string) => {
        setStartDate(start);
        setEndDate(end);
        if (start && end && end < start) return;
        visit({ start_date: start, end_date: end });
    };

    const clearDates = () => {
        changeDates('', '');
    };

    const items = transactions?.data ?? [];

    return (
        <>
            <Head title="My borrowing history" />

            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
                {summary && (
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {STATS.map((stat) => (
                            <Card key={stat.key} className="gap-0 py-0">
                                <CardContent className="flex items-center gap-3 p-4">
                                    <div
                                        className={cn(
                                            'flex size-10 shrink-0 items-center justify-center rounded-lg',
                                            stat.tone,
                                        )}
                                    >
                                        <stat.icon
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-2xl leading-none font-semibold tabular-nums">
                                            {summary[stat.key]}
                                        </p>
                                        <p className="mt-1 truncate text-xs text-muted-foreground">
                                            {stat.label}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-xs lg:flex-row lg:items-end lg:justify-between">
                    <div
                        role="tablist"
                        aria-label="Filter by loan status"
                        className="inline-flex w-full flex-wrap gap-1 rounded-lg bg-muted p-1 lg:w-auto"
                    >
                        {TABS.map((tab) => {
                            const active = status === tab.value;

                            return (
                                <button
                                    key={tab.label}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    disabled={loading}
                                    onClick={() => {
                                        setStatus(tab.value);
                                        visit({ status: tab.value });
                                    }}
                                    className={cn(
                                        'inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors lg:flex-none',
                                        active
                                            ? 'bg-background text-foreground shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {tab.label}
                                    {summary && (
                                        <span
                                            className={cn(
                                                'rounded-full px-1.5 text-xs tabular-nums',
                                                active
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'bg-background/60',
                                            )}
                                        >
                                            {summary[tab.countKey]}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div
                        role="group"
                        aria-label="Filter by borrowing date"
                        className="flex flex-wrap items-end gap-2"
                    >
                        <div className="flex flex-col gap-1">
                            <Label
                                htmlFor="history-start"
                                className="text-xs text-muted-foreground"
                            >
                                Borrowed from
                            </Label>
                            <Input
                                id="history-start"
                                type="date"
                                value={startDate}
                                onChange={(event) => {
                                    if (
                                        !event.currentTarget.validity.badInput
                                    ) {
                                        changeDates(
                                            event.currentTarget.value,
                                            endDate,
                                        );
                                    }
                                }}
                                className="h-9 w-40"
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label
                                htmlFor="history-end"
                                className="text-xs text-muted-foreground"
                            >
                                Through
                            </Label>
                            <Input
                                id="history-end"
                                type="date"
                                value={endDate}
                                aria-invalid={invalidRange || undefined}
                                aria-describedby={
                                    invalidRange
                                        ? 'history-date-error'
                                        : undefined
                                }
                                onChange={(event) => {
                                    if (
                                        !event.currentTarget.validity.badInput
                                    ) {
                                        changeDates(
                                            startDate,
                                            event.currentTarget.value,
                                        );
                                    }
                                }}
                                className="h-9 w-40"
                            />
                        </div>
                        {hasDates && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-9"
                                onClick={clearDates}
                            >
                                <X className="size-4" aria-hidden="true" />
                                Clear
                            </Button>
                        )}
                        {invalidRange && (
                            <InputError
                                id="history-date-error"
                                message="End date must be on or after the start date."
                                className="basis-full"
                            />
                        )}
                    </div>
                </div>

                {error ? (
                    <AlertError
                        title="Unable to load borrowing history"
                        errors={[error]}
                    />
                ) : (
                    <section
                        aria-label="Borrowing history results"
                        aria-busy={loading}
                        className="flex flex-col gap-3"
                    >
                        {!loading && transactions && (
                            <p
                                role="status"
                                className="text-sm text-muted-foreground"
                            >
                                {transactions.total.toLocaleString()}{' '}
                                {transactions.total === 1 ? 'loan' : 'loans'}
                                {hasDates && ' in the selected date range'}
                            </p>
                        )}

                        {loading ? (
                            Array.from({ length: 3 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-28 w-full rounded-xl"
                                />
                            ))
                        ) : items.length === 0 ? (
                            <Card>
                                <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                                    <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                                        <BookOpen
                                            className="size-6 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <h2 className="text-base font-semibold">
                                            No loans found
                                        </h2>
                                        <p className="text-sm text-muted-foreground">
                                            {status || hasDates
                                                ? 'Try another status or date range.'
                                                : 'Books you borrow from the library will appear here.'}
                                        </p>
                                    </div>
                                    <Button asChild variant="outline" size="sm">
                                        <Link href="/books">
                                            Browse catalog
                                        </Link>
                                    </Button>
                                </CardContent>
                            </Card>
                        ) : (
                            items.map((loan) => (
                                <LoanCard key={loan.id} loan={loan} />
                            ))
                        )}

                        {transactions && !loading && (
                            <ResultsPagination
                                page={transactions}
                                label="History pagination"
                            />
                        )}
                    </section>
                )}
            </div>
        </>
    );
}

BorrowerHistoryIndex.layout = {
    headerHeading: {
        title: 'My Borrowing History',
        description: 'Review your physical loans and recorded returns.',
    },
};
