import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    CheckCircle2,
    Clock,
    History,
    Library,
    PackageCheck,
    Search,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import AlertError from '@/components/alert-error';
import { BorrowRequestCard } from '@/components/borrowing/borrow-request-card';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import type {
    BorrowingFilters,
    PaginatedBorrowingRequests,
} from '@/types/borrowing';

type BorrowerRequestsIndexProps = {
    requests?: PaginatedBorrowingRequests;
    filters?: BorrowingFilters;
    error?: string | null;
};

const ALL_STATUS = 'all';

const STEPS = [
    {
        icon: Clock,
        title: 'Pending',
        description: 'A librarian reviews your request.',
    },
    {
        icon: CheckCircle2,
        title: 'Approved',
        description: 'A copy is reserved — pick it up at the counter.',
    },
    {
        icon: PackageCheck,
        title: 'Released',
        description: 'The book is yours until the due date.',
    },
];

function QuickLink({
    href,
    icon: Icon,
    label,
    hint,
}: {
    href: string;
    icon: typeof Search;
    label: string;
    hint: string;
}) {
    return (
        <Link
            href={href}
            className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted"
        >
            <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </div>
            <ArrowRight
                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
            />
        </Link>
    );
}

// PLBS Phase 3.4 (F18): Borrower's own physical borrowing request monitoring page.
// Displays pending, approved, and rejected requests plus linked loan/due-date info after release.
export default function BorrowerRequestsIndex({
    requests,
    filters: initialFilters = {},
    error = null,
}: BorrowerRequestsIndexProps) {
    const [statusFilter, setStatusFilter] = useState(
        initialFilters.status || ALL_STATUS,
    );
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setStatusFilter(initialFilters.status || ALL_STATUS);
    }, [initialFilters.status]);
    // F28/F30: Keep request monitoring separate from released loan history.
    const { capabilities, borrowerHistoryUrl } = usePage().props;

    const items = requests?.data ?? [];

    const handleStatusChange = (value: string) => {
        setStatusFilter(value);
        const query: Record<string, string> = {};
        if (value !== ALL_STATUS) query.status = value;

        router.get('/borrower/requests', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });
    };

    return (
        <>
            <Head title="My Borrowing Requests" />

            <div className="mx-auto grid w-full max-w-6xl gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
                <div className="flex min-w-0 flex-col gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 shadow-xs">
                        <div className="flex items-center gap-3">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Library
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </div>
                            <div className="leading-tight">
                                <p className="text-sm font-semibold">
                                    {requests?.total ?? 0}{' '}
                                    {(requests?.total ?? 0) === 1
                                        ? 'request'
                                        : 'requests'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {statusFilter === ALL_STATUS
                                        ? 'Showing all statuses'
                                        : `Filtered by ${statusFilter}`}
                                </p>
                            </div>
                        </div>

                        <div className="flex w-full flex-col gap-1.5 sm:w-48">
                            <label
                                htmlFor="request-status-filter"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Request status
                            </label>
                            <Select
                                value={statusFilter}
                                onValueChange={handleStatusChange}
                                disabled={loading}
                            >
                                <SelectTrigger
                                    id="request-status-filter"
                                    className="h-10 w-full"
                                >
                                    <SelectValue placeholder="All statuses" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={ALL_STATUS}>
                                        All statuses
                                    </SelectItem>
                                    <SelectItem value="pending">
                                        Pending
                                    </SelectItem>
                                    <SelectItem value="approved">
                                        Approved
                                    </SelectItem>
                                    <SelectItem value="rejected">
                                        Rejected
                                    </SelectItem>
                                    <SelectItem value="released">
                                        Released
                                    </SelectItem>
                                    <SelectItem value="cancelled">
                                        Cancelled
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {error && (
                        <AlertError
                            title="Unable to load requests"
                            errors={[error]}
                        />
                    )}

                    {loading ? (
                        <div className="grid gap-4">
                            {Array.from({ length: 3 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-32 w-full rounded-xl"
                                />
                            ))}
                        </div>
                    ) : items.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                                <BookOpen
                                    className="size-10 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <div className="space-y-1">
                                    <h2 className="text-lg font-semibold">
                                        No borrowing requests found
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        Browse the catalog to request an
                                        available physical book.
                                    </p>
                                </div>
                                <Button
                                    asChild
                                    variant="outline"
                                    className="h-11"
                                >
                                    <Link href="/books">Browse catalog</Link>
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4">
                            {items.map((request) => (
                                <BorrowRequestCard
                                    key={request.id}
                                    request={request}
                                />
                            ))}
                        </div>
                    )}
                    {requests && !loading && (
                        <ResultsPagination
                            page={requests}
                            label="My request pages"
                        />
                    )}
                </div>

                <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
                    <Card className="gap-0 py-0">
                        <CardContent className="p-5">
                            <h2 className="text-sm font-semibold">
                                How borrowing works
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Follow your request from submission to pickup.
                            </p>
                            <ol className="mt-4 space-y-4">
                                {STEPS.map((step, index) => (
                                    <li
                                        key={step.title}
                                        className="relative flex gap-3"
                                    >
                                        {index < STEPS.length - 1 && (
                                            <span
                                                className="absolute top-8 left-4 h-[calc(100%-1rem)] w-px bg-border"
                                                aria-hidden="true"
                                            />
                                        )}
                                        <div className="z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground">
                                            <step.icon
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </div>
                                        <div className="pt-1">
                                            <p className="text-sm leading-none font-medium">
                                                {step.title}
                                            </p>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                {step.description}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </CardContent>
                    </Card>

                    <Card className="gap-0 py-0">
                        <CardContent className="flex flex-col gap-1 p-2">
                            <p className="px-3 pt-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                Quick links
                            </p>
                            <QuickLink
                                href="/books"
                                icon={Search}
                                label="Browse catalog"
                                hint="Find another book to request"
                            />
                            {capabilities?.canViewOwnBorrowingHistory &&
                                borrowerHistoryUrl && (
                                    <QuickLink
                                        href={borrowerHistoryUrl}
                                        icon={History}
                                        label="Borrowing history"
                                        hint="Review returned loans"
                                    />
                                )}
                        </CardContent>
                    </Card>

                    <div className="rounded-xl border border-dashed bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
                        <span className="font-medium text-foreground">
                            Tip:
                        </span>{' '}
                        Pick up approved books before the pickup deadline, and
                        return borrowed copies on or before the due date to
                        avoid overdue records.
                    </div>
                </aside>
            </div>
        </>
    );
}

BorrowerRequestsIndex.layout = {
    headerHeading: {
        title: 'My Borrowing Requests',
        description: 'Track your physical book requests and active due dates.',
    },
};
