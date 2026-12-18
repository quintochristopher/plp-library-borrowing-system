import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    BookOpen,
    CalendarClock,
    CheckCircle2,
    ChevronRight,
    Clock,
    History,
    PackageCheck,
    Search,
    Sparkles,
} from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import AlertError from '@/components/alert-error';
import { BookCover } from '@/components/books/book-cover';
import { RequestStatusBadge } from '@/components/borrowing/request-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { BorrowerDashboardData, DashboardLoan } from '@/types/dashboard';

function parseDate(value: string): Date {
    const [y, m, d] = value.split('-').map(Number);

    return new Date(y, m - 1, d);
}

function formatDate(value?: string | null): string {
    if (!value) return '—';

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(parseDate(value));
}

function daysUntil(value: string): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Math.round(
        (parseDate(value).getTime() - today.getTime()) / 86_400_000,
    );
}

function greeting(): string {
    const hour = new Date().getHours();

    return hour < 12
        ? 'Good morning'
        : hour < 18
          ? 'Good afternoon'
          : 'Good evening';
}

function Panel({
    title,
    count,
    href,
    action = 'View all',
    children,
    className,
}: {
    title: string;
    count?: number;
    href?: string;
    action?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <Card className={cn('gap-0 py-0', className)}>
            <div className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                    {title}
                    {count !== undefined && count > 0 && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                            {count}
                        </span>
                    )}
                </h2>
                {href && (
                    <Link
                        href={href}
                        className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
                    >
                        {action}
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                )}
            </div>
            <CardContent className="p-0">{children}</CardContent>
        </Card>
    );
}

function EmptyState({
    icon: Icon,
    title,
    hint,
}: {
    icon: ComponentType<{ className?: string }>;
    title: string;
    hint: string;
}) {
    return (
        <div className="flex flex-col items-center px-6 py-10 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted">
                <Icon className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">{title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
        </div>
    );
}

function LoanRow({ loan }: { loan: DashboardLoan }) {
    const days = daysUntil(loan.due_date);
    const overdue = loan.transaction_status === 'overdue' || days < 0;
    const loanPeriodDays = Math.max(
        1,
        Math.round(
            (parseDate(loan.due_date).getTime() -
                parseDate(loan.borrow_date).getTime()) /
                86_400_000,
        ),
    );
    const elapsedDays = Math.max(0, loanPeriodDays - days);
    const progress = overdue
        ? 100
        : Math.min(
              100,
              Math.max(4, (elapsedDays / loanPeriodDays) * 100),
          );
    const tone = overdue ? 'destructive' : days <= 2 ? 'warning' : 'ok';

    return (
        <li>
            <Link
                href={`/books/${loan.book.id}`}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50"
            >
                <div className="w-11 shrink-0">
                    <BookCover
                        title={loan.book.title}
                        coverUrl={loan.book.cover_url}
                        className="rounded shadow-sm"
                    />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                                {loan.book.title}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                                {loan.book.author}
                                {loan.copy && (
                                    <>
                                        {' '}
                                        ·{' '}
                                        <span className="font-mono">
                                            {loan.copy.accession_number}
                                        </span>
                                    </>
                                )}
                            </p>
                        </div>
                        <span
                            className={cn(
                                'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',
                                tone === 'destructive' &&
                                    'bg-destructive/10 text-destructive',
                                tone === 'warning' &&
                                    'bg-amber-500/10 text-amber-700 dark:text-amber-400',
                                tone === 'ok' &&
                                    'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
                            )}
                        >
                            {overdue
                                ? `${loan.overdue_days ?? Math.abs(days)}d overdue`
                                : days === 0
                                  ? 'Due today'
                                  : `${days}d left`}
                        </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                                className={cn(
                                    'h-full rounded-full',
                                    tone === 'destructive' && 'bg-destructive',
                                    tone === 'warning' && 'bg-amber-500',
                                    tone === 'ok' && 'bg-emerald-500',
                                )}
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">
                            Due {formatDate(loan.due_date)}
                        </span>
                    </div>
                </div>
            </Link>
        </li>
    );
}

// F28: All metrics and due loans belong to the authenticated borrower.
// The server sorts and classifies loans. Approval alone does not reserve a copy.
export function BorrowerDashboard({
    summary,
    stats,
    dueLoans = [],
    readyForPickup = [],
    recentRequests = [],
    newArrivals = [],
    links: rawLinks,
    loading,
    error,
}: BorrowerDashboardData) {
    const { auth } = usePage().props;
    const firstName = auth?.user?.name?.trim().split(/\s+/)[0] ?? 'there';

    const links = {
        catalog: rawLinks?.catalog ?? '/books',
        requests: rawLinks?.requests ?? '/borrower/requests',
        pendingRequests:
            rawLinks?.pendingRequests ?? '/borrower/requests?status=pending',
        readyForPickup:
            rawLinks?.readyForPickup ?? '/borrower/requests?status=approved',
        history: rawLinks?.history ?? '/borrower/history',
        overdueLoans:
            rawLinks?.overdueLoans ?? '/borrower/history?status=overdue',
    };

    const overdue = summary?.overdue_loans ?? 0;
    const nextDue = dueLoans.find(
        (loan) => loan.transaction_status !== 'overdue',
    );

    const tiles = [
        {
            label: 'Currently borrowed',
            value: summary?.active_loans,
            href: links.history,
            icon: BookOpen,
            tone: 'bg-primary/10 text-primary',
        },
        {
            label: 'Pending requests',
            value: summary?.pending_requests,
            href: links.pendingRequests,
            icon: Clock,
            tone: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
        },
        {
            label: 'Ready for pickup',
            value: summary?.approved_unreleased,
            href: links.readyForPickup,
            icon: PackageCheck,
            tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
        },
        {
            label: 'Overdue',
            value: summary?.overdue_loans,
            href: links.overdueLoans,
            icon: AlertTriangle,
            tone: 'bg-destructive/10 text-destructive',
        },
    ];

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
            {/* Hero */}
            <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8">
                <div
                    className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-primary/10 blur-3xl"
                    aria-hidden="true"
                />
                <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                    <div className="space-y-1.5">
                        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {new Intl.DateTimeFormat('en-US', {
                                weekday: 'long',
                                month: 'long',
                                day: 'numeric',
                            }).format(new Date())}
                        </p>
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            {greeting()}, {firstName}!
                        </h1>
                        <p className="max-w-md text-sm text-muted-foreground">
                            {overdue > 0
                                ? `You have ${overdue} overdue ${overdue === 1 ? 'book' : 'books'}. Please return ${overdue === 1 ? 'it' : 'them'} as soon as possible.`
                                : nextDue
                                  ? `Your next return is "${nextDue.book.title}" on ${formatDate(nextDue.due_date)}.`
                                  : 'You have no books due. A great time to find your next read.'}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button asChild>
                            <Link href={links.catalog}>
                                <Search className="size-4" aria-hidden="true" />
                                Browse catalog
                            </Link>
                        </Button>
                        <Button
                            asChild
                            variant="outline"
                            className="bg-background/70"
                        >
                            <Link href={links.requests}>My requests</Link>
                        </Button>
                    </div>
                </div>
            </section>

            {error && (
                <AlertError
                    title="Unable to load your dashboard"
                    errors={[error]}
                />
            )}

            {overdue > 0 && (
                <Link
                    href={links.overdueLoans}
                    role="alert"
                    className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive transition-colors hover:bg-destructive/10"
                >
                    <span className="flex items-center gap-2.5 font-medium">
                        <AlertTriangle className="size-4" aria-hidden="true" />
                        {overdue} overdue{' '}
                        {overdue === 1 ? 'loan needs' : 'loans need'} to be
                        returned
                    </span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
            )}

            {/* Stat tiles */}
            <section
                aria-label="My borrowing summary"
                aria-busy={loading}
                className="grid grid-cols-2 gap-3 lg:grid-cols-4"
            >
                {tiles.map((tile) => (
                    <Link key={tile.label} href={tile.href} className="group">
                        <Card className="h-full gap-0 py-0 transition-all group-hover:-translate-y-0.5 group-hover:shadow-md">
                            <CardContent className="flex items-center gap-3 p-4">
                                <div
                                    className={cn(
                                        'flex size-10 shrink-0 items-center justify-center rounded-lg',
                                        tile.tone,
                                    )}
                                >
                                    <tile.icon
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </div>
                                <div className="min-w-0">
                                    {loading ? (
                                        <Skeleton className="h-6 w-8" />
                                    ) : (
                                        <p className="text-2xl leading-none font-semibold tabular-nums">
                                            {tile.value ?? '—'}
                                        </p>
                                    )}
                                    <p className="mt-1 truncate text-xs text-muted-foreground">
                                        {tile.label}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col gap-6">
                    <Panel
                        title="Due dates"
                        count={dueLoans.length}
                        href={links.history}
                    >
                        {dueLoans.length ? (
                            <ul className="divide-y">
                                {dueLoans.map((loan) => (
                                    <LoanRow key={loan.id} loan={loan} />
                                ))}
                            </ul>
                        ) : (
                            <EmptyState
                                icon={CalendarClock}
                                title="No books due"
                                hint="Books you borrow will show their due dates here."
                            />
                        )}
                    </Panel>

                    <Panel title="Recent requests" href={links.requests}>
                        {recentRequests.length ? (
                            <ul className="divide-y">
                                {recentRequests.map((request) => (
                                    <li
                                        key={request.id}
                                        className="flex items-center gap-3 px-5 py-3"
                                    >
                                        <div className="w-8 shrink-0">
                                            <BookCover
                                                title={request.book.title}
                                                coverUrl={
                                                    request.book.cover_url
                                                }
                                                className="rounded-sm"
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">
                                                {request.book.title}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Requested{' '}
                                                {formatDate(
                                                    request.requested_at,
                                                )}
                                            </p>
                                        </div>
                                        <RequestStatusBadge
                                            status={request.status}
                                        />
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <EmptyState
                                icon={Clock}
                                title="No requests yet"
                                hint="Request a book from the catalog to get started."
                            />
                        )}
                    </Panel>
                </div>

                <aside className="flex flex-col gap-6">
                    <Panel
                        title="Ready for pickup"
                        count={readyForPickup.length}
                        href={
                            readyForPickup.length
                                ? links.readyForPickup
                                : undefined
                        }
                    >
                        {readyForPickup.length ? (
                            <ul className="divide-y">
                                {readyForPickup.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex items-center gap-3 px-5 py-3"
                                    >
                                        <div className="w-9 shrink-0">
                                            <BookCover
                                                title={item.book.title}
                                                coverUrl={item.book.cover_url}
                                                className="rounded-sm"
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">
                                                {item.book.title}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {item.pickup_deadline
                                                    ? `Pick up by ${formatDate(item.pickup_deadline)}`
                                                    : 'Ready at the counter'}
                                            </p>
                                        </div>
                                        <PackageCheck
                                            className="size-4 shrink-0 text-emerald-600"
                                            aria-hidden="true"
                                        />
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <EmptyState
                                icon={PackageCheck}
                                title="Nothing to pick up"
                                hint="Approved requests will appear here."
                            />
                        )}
                    </Panel>

                    {stats && (
                        <Panel
                            title="Your reading journey"
                            href={links.history}
                            action="History"
                        >
                            <dl className="grid grid-cols-3 divide-x py-4 text-center">
                                {(
                                    [
                                        [
                                            'Borrowed',
                                            stats.total_loans,
                                            BookOpen,
                                        ],
                                        [
                                            'Returned',
                                            stats.returned,
                                            CheckCircle2,
                                        ],
                                        [
                                            'Requests',
                                            stats.total_requests,
                                            History,
                                        ],
                                    ] as const
                                ).map(([label, value, Icon]) => (
                                    <div key={label} className="px-2">
                                        <Icon
                                            className="mx-auto mb-1.5 size-4 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <dd className="text-xl font-semibold tabular-nums">
                                            {value}
                                        </dd>
                                        <dt className="text-xs text-muted-foreground">
                                            {label}
                                        </dt>
                                    </div>
                                ))}
                            </dl>
                        </Panel>
                    )}
                </aside>
            </div>

            {newArrivals.length > 0 && (
                <Panel
                    title="New in the library"
                    href={links.catalog}
                    action="Browse catalog"
                >
                    <div className="flex items-center gap-1.5 px-5 pt-4 text-xs text-muted-foreground">
                        <Sparkles className="size-3.5" aria-hidden="true" />
                        Recently added titles
                    </div>
                    <ul className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-5">
                        {newArrivals.map((book) => (
                            <li key={book.id}>
                                <Link
                                    href={`/books/${book.id}`}
                                    className="group block"
                                >
                                    <BookCover
                                        title={book.title}
                                        coverUrl={book.cover_url}
                                        className="shadow-sm transition-transform group-hover:-translate-y-1 group-hover:shadow-md"
                                    />
                                    <p className="mt-2 line-clamp-1 text-sm font-medium group-hover:text-primary">
                                        {book.title}
                                    </p>
                                    <p className="line-clamp-1 text-xs text-muted-foreground">
                                        {book.author}
                                    </p>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Panel>
            )}
        </div>
    );
}
