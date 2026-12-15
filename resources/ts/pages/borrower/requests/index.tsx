import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    CheckCircle2,
    Clock,
    Eye,
    FileText,
    History,
    Library,
    PackageCheck,
    Search,
    XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import AlertError from '@/components/alert-error';
import { BookCover } from '@/components/books/book-cover';
import { BookPdfViewerDialog } from '@/components/books/book-pdf-viewer-dialog';
import { BorrowRequestCard } from '@/components/borrowing/borrow-request-card';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Badge } from '@/components/ui/badge';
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
    BorrowerDigitalRequestItem,
    BorrowingFilters,
    DigitalBorrowingEffectiveStatus,
    PaginatedBorrowerDigitalRequests,
    PaginatedBorrowingRequests,
} from '@/types/borrowing';

type BorrowerRequestsIndexProps = {
    requests?: PaginatedBorrowingRequests;
    digitalRequests?: PaginatedBorrowerDigitalRequests;
    activeTab?: 'physical' | 'digital';
    filters?: BorrowingFilters & { digital_status?: string };
    error?: string | null;
};

const ALL_STATUS = 'all';

const PHYSICAL_STEPS = [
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

const DIGITAL_STEPS = [
    {
        icon: Clock,
        title: 'Pending',
        description: 'An administrator reviews your digital borrowing request.',
    },
    {
        icon: CheckCircle2,
        title: 'Approved',
        description: 'View-only PDF access is granted for a limited duration.',
    },
    {
        icon: Eye,
        title: 'Read Online',
        description: 'Open the PDF in the viewer before access expires.',
    },
];

function DigitalStatusBadge({
    status,
}: {
    status: DigitalBorrowingEffectiveStatus;
}) {
    switch (status) {
        case 'approved':
            return (
                <Badge
                    variant="secondary"
                    className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                >
                    Active access
                </Badge>
            );
        case 'pending':
            return (
                <Badge
                    variant="secondary"
                    className="bg-amber-500/10 text-amber-700 dark:text-amber-300"
                >
                    Pending
                </Badge>
            );
        case 'expired':
            return <Badge variant="outline">Expired</Badge>;
        case 'rejected':
            return <Badge variant="destructive">Rejected</Badge>;
        case 'cancelled':
            return <Badge variant="secondary">Cancelled</Badge>;
    }
}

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

export default function BorrowerRequestsIndex({
    requests,
    digitalRequests,
    activeTab: initialTab = 'physical',
    filters: initialFilters = {},
    error = null,
}: BorrowerRequestsIndexProps) {
    const [tab, setTab] = useState<'physical' | 'digital'>(initialTab);
    const [statusFilter, setStatusFilter] = useState(
        initialFilters.status || ALL_STATUS,
    );
    const [digitalStatusFilter, setDigitalStatusFilter] = useState(
        initialFilters.digital_status || ALL_STATUS,
    );
    const [loading, setLoading] = useState(false);
    const [cancellingId, setCancellingId] = useState<number | null>(null);
    const [viewingRequest, setViewingRequest] =
        useState<BorrowerDigitalRequestItem | null>(null);

    useEffect(() => {
        setTab(initialTab);
    }, [initialTab]);

    useEffect(() => {
        setStatusFilter(initialFilters.status || ALL_STATUS);
    }, [initialFilters.status]);

    useEffect(() => {
        setDigitalStatusFilter(initialFilters.digital_status || ALL_STATUS);
    }, [initialFilters.digital_status]);

    const { capabilities, borrowerHistoryUrl } = usePage().props;

    const physicalItems = requests?.data ?? [];
    const digitalItems = digitalRequests?.data ?? [];

    const navigate = (
        nextTab: 'physical' | 'digital',
        nextStatus: string,
        nextDigitalStatus: string,
    ) => {
        const query: Record<string, string> = { tab: nextTab };
        if (nextStatus !== ALL_STATUS) query.status = nextStatus;
        if (nextDigitalStatus !== ALL_STATUS) {
            query.digital_status = nextDigitalStatus;
        }

        router.get('/borrower/requests', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });
    };

    const handleTabChange = (nextTab: 'physical' | 'digital') => {
        setTab(nextTab);
        navigate(nextTab, statusFilter, digitalStatusFilter);
    };

    const handleStatusChange = (value: string) => {
        setStatusFilter(value);
        navigate('physical', value, digitalStatusFilter);
    };

    const handleDigitalStatusChange = (value: string) => {
        setDigitalStatusFilter(value);
        navigate('digital', statusFilter, value);
    };

    const handleCancelDigital = (item: BorrowerDigitalRequestItem) => {
        if (!item.cancel_url || cancellingId !== null) return;

        router.patch(
            item.cancel_url,
            {},
            {
                preserveScroll: true,
                onStart: () => setCancellingId(item.id),
                onFinish: () => setCancellingId(null),
            },
        );
    };

    const steps = tab === 'digital' ? DIGITAL_STEPS : PHYSICAL_STEPS;

    return (
        <>
            <Head title="My Borrowing Requests" />

            <div className="mx-auto grid w-full max-w-6xl gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
                <div className="flex min-w-0 flex-col gap-5">
                    {/* Physical vs Digital Tabs */}
                    <div
                        role="tablist"
                        aria-label="Borrowing request type"
                        className="inline-flex w-fit rounded-lg bg-muted p-1"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={tab === 'physical'}
                            onClick={() => handleTabChange('physical')}
                            className="inline-flex min-h-9 items-center gap-2 rounded-md px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-xs"
                        >
                            <Library className="size-4" aria-hidden="true" />
                            Physical Requests
                            <Badge variant="secondary" className="text-xs">
                                {requests?.total ?? 0}
                            </Badge>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={tab === 'digital'}
                            onClick={() => handleTabChange('digital')}
                            className="inline-flex min-h-9 items-center gap-2 rounded-md px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-xs"
                        >
                            <FileText className="size-4" aria-hidden="true" />
                            Digital Requests
                            <Badge variant="secondary" className="text-xs">
                                {digitalRequests?.total ?? 0}
                            </Badge>
                        </button>
                    </div>

                    {tab === 'physical' ? (
                        <>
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
                                    {Array.from({ length: 3 }).map(
                                        (_, index) => (
                                            <Skeleton
                                                key={index}
                                                className="h-32 w-full rounded-xl"
                                            />
                                        ),
                                    )}
                                </div>
                            ) : physicalItems.length === 0 ? (
                                <Card>
                                    <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                                        <BookOpen
                                            className="size-10 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <div className="space-y-1">
                                            <h2 className="text-lg font-semibold">
                                                No physical borrowing requests
                                                found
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
                                            <Link href="/books">
                                                Browse catalog
                                            </Link>
                                        </Button>
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="grid gap-4">
                                    {physicalItems.map((request) => (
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
                        </>
                    ) : (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 shadow-xs">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <FileText
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div className="leading-tight">
                                        <p className="text-sm font-semibold">
                                            {digitalRequests?.total ?? 0}{' '}
                                            {(digitalRequests?.total ?? 0) === 1
                                                ? 'digital request'
                                                : 'digital requests'}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {digitalStatusFilter === ALL_STATUS
                                                ? 'Showing all digital requests'
                                                : `Filtered by ${digitalStatusFilter}`}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex w-full flex-col gap-1.5 sm:w-48">
                                    <label
                                        htmlFor="digital-status-filter"
                                        className="text-xs font-medium text-muted-foreground"
                                    >
                                        Digital status
                                    </label>
                                    <Select
                                        value={digitalStatusFilter}
                                        onValueChange={
                                            handleDigitalStatusChange
                                        }
                                        disabled={loading}
                                    >
                                        <SelectTrigger
                                            id="digital-status-filter"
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
                                            <SelectItem value="active">
                                                Active access
                                            </SelectItem>
                                            <SelectItem value="expired">
                                                Expired
                                            </SelectItem>
                                            <SelectItem value="rejected">
                                                Rejected
                                            </SelectItem>
                                            <SelectItem value="cancelled">
                                                Cancelled
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {loading ? (
                                <div className="grid gap-4">
                                    {Array.from({ length: 3 }).map(
                                        (_, index) => (
                                            <Skeleton
                                                key={index}
                                                className="h-28 w-full rounded-xl"
                                            />
                                        ),
                                    )}
                                </div>
                            ) : digitalItems.length === 0 ? (
                                <Card>
                                    <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                                        <FileText
                                            className="size-10 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <div className="space-y-1">
                                            <h2 className="text-lg font-semibold">
                                                No digital borrowing requests
                                                found
                                            </h2>
                                            <p className="text-sm text-muted-foreground">
                                                Browse the catalog and request
                                                digital access for books with
                                                PDF editions.
                                            </p>
                                        </div>
                                        <Button
                                            asChild
                                            variant="outline"
                                            className="h-11"
                                        >
                                            <Link href="/books">
                                                Browse catalog
                                            </Link>
                                        </Button>
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="grid gap-4">
                                    {digitalItems.map((item) => (
                                        <Card
                                            key={item.id}
                                            className="py-4 shadow-xs"
                                        >
                                            <CardContent className="flex flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between">
                                                <div className="flex min-w-0 items-start gap-3.5">
                                                    <div className="w-12 shrink-0">
                                                        <BookCover
                                                            title={
                                                                item.book.title
                                                            }
                                                            coverUrl={
                                                                item.book
                                                                    .cover_url
                                                            }
                                                            className="rounded-md"
                                                        />
                                                    </div>
                                                    <div className="min-w-0 space-y-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <DigitalStatusBadge
                                                                status={
                                                                    item.status
                                                                }
                                                            />
                                                            <span className="text-xs text-muted-foreground">
                                                                Requested{' '}
                                                                {
                                                                    item.requested_at_formatted
                                                                }
                                                            </span>
                                                        </div>
                                                        <Link
                                                            href={
                                                                item.book.href
                                                            }
                                                            className="block truncate text-base font-semibold text-foreground hover:text-primary hover:underline"
                                                        >
                                                            {item.book.title}
                                                        </Link>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            by{' '}
                                                            {item.book.author}
                                                        </p>
                                                        {item.status ===
                                                            'approved' &&
                                                            item.expires_at_formatted && (
                                                                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                                                                    Access
                                                                    expires on{' '}
                                                                    {
                                                                        item.expires_at_formatted
                                                                    }
                                                                </p>
                                                            )}
                                                        {item.status ===
                                                            'expired' &&
                                                            item.expires_at_formatted && (
                                                                <p className="text-xs text-muted-foreground">
                                                                    Expired on{' '}
                                                                    {
                                                                        item.expires_at_formatted
                                                                    }
                                                                </p>
                                                            )}
                                                        {item.status ===
                                                            'rejected' &&
                                                            item.rejection_reason && (
                                                                <p className="text-xs text-destructive">
                                                                    Reason:{' '}
                                                                    {
                                                                        item.rejection_reason
                                                                    }
                                                                </p>
                                                            )}
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                                    {item.is_active_access && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            onClick={() =>
                                                                setViewingRequest(
                                                                    item,
                                                                )
                                                            }
                                                        >
                                                            <Eye
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                            View PDF
                                                        </Button>
                                                    )}
                                                    {item.cancel_url && (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={
                                                                cancellingId ===
                                                                item.id
                                                            }
                                                            onClick={() =>
                                                                handleCancelDigital(
                                                                    item,
                                                                )
                                                            }
                                                        >
                                                            <XCircle
                                                                className="size-4"
                                                                aria-hidden="true"
                                                            />
                                                            Cancel
                                                        </Button>
                                                    )}
                                                    <Button
                                                        asChild
                                                        variant="ghost"
                                                        size="sm"
                                                    >
                                                        <Link
                                                            href={
                                                                item.book.href
                                                            }
                                                        >
                                                            Book details
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            )}

                            {digitalRequests && !loading && (
                                <ResultsPagination
                                    page={digitalRequests}
                                    label="My digital request pages"
                                />
                            )}
                        </>
                    )}
                </div>

                <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
                    <Card className="gap-0 py-0">
                        <CardContent className="p-5">
                            <h2 className="text-sm font-semibold">
                                {tab === 'digital'
                                    ? 'How digital borrowing works'
                                    : 'How physical borrowing works'}
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {tab === 'digital'
                                    ? 'Follow your digital PDF access request from submission to reading.'
                                    : 'Follow your request from submission to pickup.'}
                            </p>
                            <ol className="mt-4 space-y-4">
                                {steps.map((step, index) => (
                                    <li
                                        key={step.title}
                                        className="relative flex gap-3"
                                    >
                                        {index < steps.length - 1 && (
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
                        {tab === 'digital'
                            ? 'Approved digital PDFs are view-only and automatically expire at the end of the granted window. You can submit a new request once access expires.'
                            : 'Pick up approved books before the pickup deadline, and return borrowed copies on or before the due date to avoid overdue records.'}
                    </div>
                </aside>
            </div>

            {viewingRequest && (
                <BookPdfViewerDialog
                    book={viewingRequest.book}
                    open={Boolean(viewingRequest)}
                    onOpenChange={(open) => {
                        if (!open) setViewingRequest(null);
                    }}
                    expiresAtFormatted={viewingRequest.expires_at_formatted}
                />
            )}
        </>
    );
}

BorrowerRequestsIndex.layout = {
    headerHeading: {
        title: 'My Borrowing Requests',
        description:
            'Track your physical book requests, digital PDF access, and active due dates.',
    },
};
