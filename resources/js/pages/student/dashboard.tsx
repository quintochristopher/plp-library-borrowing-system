import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    BookMarked,
    BookOpen,
    Calendar,
    ChevronRight,
    Clock,
    PackageCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { BorrowerDashboardData } from '@/types/dashboard';

type StudentDashboardProps = {
    dashboardData: BorrowerDashboardData;
};

function formatDate(dateString?: string | null): string | null {
    if (!dateString) return null;

    const parts = dateString.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
        return dateString;
    }

    const [year, month, day] = parts;
    const date = new Date(year, month - 1, day);

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(date);
}

function getFirstName(fullName?: string | null): string {
    const trimmed = fullName?.trim();
    if (!trimmed) return 'Student';

    return trimmed.split(/\s+/)[0];
}

function formatToday(): string {
    return new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    }).format(new Date());
}

export default function StudentDashboard({
    dashboardData,
}: StudentDashboardProps) {
    const { auth } = usePage().props;
    const firstName = getFirstName(auth?.user?.name);
    const todayLabel = formatToday();

    const summary = dashboardData?.summary;
    const activeLoans = summary?.active_loans ?? 0;
    const overdueLoans = summary?.overdue_loans ?? 0;
    const pendingRequests = summary?.pending_requests ?? 0;
    const readyForPickupCount = summary?.approved_unreleased ?? 0;

    const dueLoans = dashboardData?.dueLoans ?? [];
    const readyForPickup = dashboardData?.readyForPickup ?? [];

    const links = {
        catalog: dashboardData?.links?.catalog ?? '/books',
        requests: dashboardData?.links?.requests ?? '/borrower/requests',
        pendingRequests:
            dashboardData?.links?.pendingRequests ??
            '/borrower/requests?status=pending',
        readyForPickup:
            dashboardData?.links?.readyForPickup ??
            '/borrower/requests?status=approved',
        history: dashboardData?.links?.history ?? '/borrower/history',
        overdueLoans:
            dashboardData?.links?.overdueLoans ??
            '/borrower/history?status=overdue',
    };

    const summaryCards = [
        {
            label: 'Currently borrowed',
            value: activeLoans,
            href: links.history,
            icon: BookOpen,
            badge:
                overdueLoans > 0
                    ? { text: `${overdueLoans} overdue` }
                    : null,
        },
        {
            label: 'Pending requests',
            value: pendingRequests,
            href: links.pendingRequests,
            icon: Clock,
            badge: null,
        },
        {
            label: 'Ready for pickup',
            value: readyForPickupCount,
            href: links.readyForPickup,
            icon: PackageCheck,
            badge: null,
        },
    ];

    return (
        <>
            <Head title="Student Dashboard" />

            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* Clean Greeting Header */}
                <header className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">
                            {todayLabel}
                        </p>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Welcome, {firstName}!
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Here is what needs your attention today.
                        </p>
                    </div>
                </header>

                {/* Overdue Alert Banner (shown only when overdue) */}
                {overdueLoans > 0 && (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/[0.06] px-4 py-3 text-sm dark:bg-rose-950/30"
                    >
                        <div className="flex items-center gap-2.5 text-rose-700 dark:text-rose-300">
                            <AlertCircle className="size-4 shrink-0" />
                            <span className="font-medium">
                                You have {overdueLoans}{' '}
                                {overdueLoans === 1
                                    ? 'overdue book'
                                    : 'overdue books'}
                                . Please return{' '}
                                {overdueLoans === 1 ? 'it' : 'them'} to the
                                library desk as soon as possible.
                            </span>
                        </div>
                        <Link
                            href={links.overdueLoans}
                            className="inline-flex items-center gap-1 font-semibold text-rose-700 underline-offset-4 hover:underline dark:text-rose-300"
                        >
                            View overdue
                            <ChevronRight className="size-4" />
                        </Link>
                    </div>
                )}

                {/* Summary Stat Cards */}
                <section
                    aria-label="Borrowing summary"
                    className="grid gap-4 sm:grid-cols-3"
                >
                    {summaryCards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <Card
                                key={card.label}
                                className="gap-0 py-5 shadow-xs transition-colors hover:border-foreground/20"
                            >
                                <CardContent className="flex h-full flex-col justify-between gap-4 px-5">
                                    <div className="flex items-center justify-between gap-3">
                                        <p className="text-sm font-medium text-muted-foreground">
                                            {card.label}
                                        </p>
                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                            <Icon className="size-4" />
                                        </div>
                                    </div>

                                    <div className="flex items-baseline gap-2.5">
                                        <span className="text-3xl font-bold tracking-tight tabular-nums">
                                            {card.value}
                                        </span>
                                        {card.badge && (
                                            <Badge
                                                variant="destructive"
                                                className="text-xs font-medium"
                                            >
                                                {card.badge.text}
                                            </Badge>
                                        )}
                                    </div>

                                    <Link
                                        href={card.href}
                                        className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary/80"
                                    >
                                        View details
                                        <ChevronRight className="size-4" />
                                    </Link>
                                </CardContent>
                            </Card>
                        );
                    })}
                </section>

                {/* Actionable Lists: Due Dates & Ready for Pickup */}
                <section
                    aria-label="Loans and pickups"
                    className="grid gap-4 lg:grid-cols-2"
                >
                    {/* Due date coming up */}
                    <Card className="gap-4 py-5 shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pb-0">
                            <div className="flex items-center gap-2">
                                <CardTitle className="text-base font-semibold">
                                    Due date coming up
                                </CardTitle>
                                {dueLoans.length > 0 && (
                                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                        {dueLoans.length}
                                    </span>
                                )}
                            </div>
                            {dueLoans.length > 0 && (
                                <Link
                                    href={links.history}
                                    className="text-xs font-medium text-primary hover:underline"
                                >
                                    View all
                                </Link>
                            )}
                        </CardHeader>
                        <CardContent className="px-5">
                            {dueLoans.length > 0 ? (
                                <ul className="space-y-2.5">
                                    {dueLoans.slice(0, 5).map((loan) => {
                                        const isOverdue =
                                            loan.transaction_status ===
                                            'overdue';
                                        const formattedDue = formatDate(
                                            loan.due_date,
                                        );

                                        return (
                                            <li key={loan.id}>
                                                <Link
                                                    href={`/books/${loan.book.id}`}
                                                    className={`group flex items-center justify-between gap-3 rounded-lg border px-3.5 py-3 transition-colors ${
                                                        isOverdue
                                                            ? 'border-rose-200/80 bg-rose-50/70 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:hover:bg-rose-950/50'
                                                            : 'border-amber-200/70 bg-amber-50/50 hover:bg-amber-50/90 dark:border-amber-900/50 dark:bg-amber-950/25 dark:hover:bg-amber-950/40'
                                                    }`}
                                                >
                                                    <div className="flex min-w-0 items-start gap-3">
                                                        <div
                                                            className={`mt-0.5 shrink-0 ${
                                                                isOverdue
                                                                    ? 'text-rose-600 dark:text-rose-400'
                                                                    : 'text-amber-700 dark:text-amber-400'
                                                            }`}
                                                        >
                                                            {isOverdue ? (
                                                                <AlertCircle className="size-4" />
                                                            ) : (
                                                                <Calendar className="size-4" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold text-foreground group-hover:underline">
                                                                {loan.book.title}
                                                            </p>
                                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                                Due {formattedDue}
                                                                {loan.copy
                                                                    ?.accession_number &&
                                                                    ` · Copy ${loan.copy.accession_number}`}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {isOverdue && (
                                                        <Badge
                                                            variant="destructive"
                                                            className="shrink-0 text-[11px]"
                                                        >
                                                            Overdue
                                                        </Badge>
                                                    )}
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : (
                                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/25 px-4 py-8 text-center">
                                    <Calendar className="mb-2 size-5 text-muted-foreground/70" />
                                    <p className="text-sm font-medium text-foreground">
                                        No upcoming due dates
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Books you currently have checked out
                                        will appear here.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Ready for pickup */}
                    <Card className="gap-4 py-5 shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pb-0">
                            <div className="flex items-center gap-2">
                                <CardTitle className="text-base font-semibold">
                                    Ready for pickup
                                </CardTitle>
                                {readyForPickup.length > 0 && (
                                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                        {readyForPickup.length}
                                    </span>
                                )}
                            </div>
                            {readyForPickup.length > 0 && (
                                <Link
                                    href={links.readyForPickup}
                                    className="text-xs font-medium text-primary hover:underline"
                                >
                                    View all
                                </Link>
                            )}
                        </CardHeader>
                        <CardContent className="px-5">
                            {readyForPickup.length > 0 ? (
                                <ul className="space-y-2.5">
                                    {readyForPickup.slice(0, 5).map((item) => {
                                        const deadline = formatDate(
                                            item.pickup_deadline,
                                        );
                                        const approvedAt = formatDate(
                                            item.approved_at,
                                        );

                                        const subtitleParts: string[] = [];
                                        if (deadline) {
                                            subtitleParts.push(
                                                `Claim by ${deadline}`,
                                            );
                                        } else if (approvedAt) {
                                            subtitleParts.push(
                                                `Approved ${approvedAt}`,
                                            );
                                        } else {
                                            subtitleParts.push(
                                                'Ready at the circulation desk',
                                            );
                                        }

                                        if (item.copy?.accession_number) {
                                            subtitleParts.push(
                                                `Copy ${item.copy.accession_number}`,
                                            );
                                        }

                                        return (
                                            <li key={item.id}>
                                                <Link
                                                    href={links.readyForPickup}
                                                    className="group flex items-center justify-between gap-3 rounded-lg border border-emerald-200/70 bg-emerald-50/50 px-3.5 py-3 transition-colors hover:bg-emerald-50/90 dark:border-emerald-900/50 dark:bg-emerald-950/25 dark:hover:bg-emerald-950/40"
                                                >
                                                    <div className="flex min-w-0 items-start gap-3">
                                                        <BookMarked className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold text-foreground group-hover:underline">
                                                                {item.book.title}
                                                            </p>
                                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                                {subtitleParts.join(
                                                                    ' · ',
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : (
                                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/25 px-4 py-8 text-center">
                                    <PackageCheck className="mb-2 size-5 text-muted-foreground/70" />
                                    <p className="text-sm font-medium text-foreground">
                                        Nothing waiting for pickup
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Approved book requests ready to claim
                                        will appear here.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </section>

                {/* Catalog Call-to-Action */}
                <Card className="py-5 shadow-xs">
                    <CardContent className="flex flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                            <h2 className="text-base font-semibold text-foreground">
                                Find your next read
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Search physical and digital titles across the
                                library collection.
                            </p>
                        </div>
                        <Button asChild size="lg" className="shrink-0">
                            <Link href={links.catalog}>
                                Browse catalog
                                <ArrowRight className="size-4" />
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

StudentDashboard.layout = {
    breadcrumbs: [
        {
            title: 'Student Dashboard',
            href: '/student',
        },
    ],
};
