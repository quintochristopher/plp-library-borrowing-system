import { Link } from '@inertiajs/react';
import {
    ArrowDownRight,
    ArrowUpRight,
    BookOpen,
    Download,
    Eye,
    FileDown,
    Minus,
    Users,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type {
    DigitalAnalyticsSummary,
    DigitalKpiMetric,
    DigitalRankedBookSummary,
} from '@/types/digital-analytics';

function DeltaBadge({ metric }: { metric: DigitalKpiMetric }) {
    if (metric.changePercent === null) {
        return (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                {metric.value > 0
                    ? 'No prior period baseline'
                    : 'No activity in prior period'}
            </span>
        );
    }

    const isPositive = metric.changePercent > 0;
    const isNegative = metric.changePercent < 0;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 text-xs font-medium',
                isPositive && 'text-emerald-600 dark:text-emerald-400',
                isNegative && 'text-rose-600 dark:text-rose-400',
                !isPositive && !isNegative && 'text-muted-foreground',
            )}
        >
            {isPositive ? (
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
            ) : isNegative ? (
                <ArrowDownRight className="size-3.5" aria-hidden="true" />
            ) : (
                <Minus className="size-3.5" aria-hidden="true" />
            )}
            <span>
                {isPositive ? '+' : ''}
                {metric.changePercent.toFixed(1)}%
            </span>
            <span className="font-normal text-muted-foreground">
                vs prior ({metric.previous.toLocaleString()})
            </span>
        </span>
    );
}

function MetricKpiCard({
    label,
    metric,
    icon: Icon,
    accentClass,
    loading,
}: {
    label: string;
    metric: DigitalKpiMetric;
    icon: typeof Eye;
    accentClass: string;
    loading: boolean;
}) {
    return (
        <Card className="py-4 shadow-none">
            <CardContent className="flex h-full flex-col justify-between gap-3 px-4">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-muted-foreground">
                        {label}
                    </span>
                    <div
                        className={cn(
                            'flex size-8 shrink-0 items-center justify-center rounded-lg',
                            accentClass,
                        )}
                    >
                        <Icon className="size-4" aria-hidden="true" />
                    </div>
                </div>

                <div className="space-y-1">
                    {loading ? (
                        <>
                            <Skeleton className="h-8 w-20" />
                            <Skeleton className="h-4 w-32" />
                        </>
                    ) : (
                        <>
                            <p className="text-2xl font-semibold tracking-tight tabular-nums">
                                {metric.value.toLocaleString()}
                            </p>
                            <DeltaBadge metric={metric} />
                        </>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function FeaturedBookKpiCard({
    label,
    book,
    unitLabel,
    icon: Icon,
    accentClass,
    loading,
}: {
    label: string;
    book: DigitalRankedBookSummary | null;
    unitLabel: string;
    icon: typeof BookOpen;
    accentClass: string;
    loading: boolean;
}) {
    return (
        <Card className="py-4 shadow-none">
            <CardContent className="flex h-full flex-col justify-between gap-3 px-4">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-muted-foreground">
                        {label}
                    </span>
                    <div
                        className={cn(
                            'flex size-8 shrink-0 items-center justify-center rounded-lg',
                            accentClass,
                        )}
                    >
                        <Icon className="size-4" aria-hidden="true" />
                    </div>
                </div>

                {loading ? (
                    <div className="space-y-1.5">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-4 w-24" />
                    </div>
                ) : book ? (
                    <div className="min-w-0 space-y-1">
                        <Link
                            href={book.href}
                            className="line-clamp-1 text-base font-semibold text-foreground hover:text-primary hover:underline"
                            title={book.title}
                        >
                            {book.title}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                            <span className="font-medium text-foreground tabular-nums">
                                {book.count.toLocaleString()}
                            </span>{' '}
                            {unitLabel} &middot; {book.author}
                        </p>
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        No activity recorded
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

export function AnalyticsKpiCards({
    summary,
    loading,
}: {
    summary: DigitalAnalyticsSummary;
    loading: boolean;
}) {
    return (
        <section
            aria-labelledby="digital-analytics-overview-heading"
            aria-busy={loading}
            className="space-y-3"
        >
            <h2
                id="digital-analytics-overview-heading"
                className="text-lg font-semibold"
            >
                Overview
            </h2>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <MetricKpiCard
                    label="Total Digital Views"
                    metric={summary.totalViews}
                    icon={Eye}
                    accentClass="bg-primary/10 text-primary"
                    loading={loading}
                />
                <MetricKpiCard
                    label="Total Downloads"
                    metric={summary.totalDownloads}
                    icon={Download}
                    accentClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    loading={loading}
                />
                <MetricKpiCard
                    label="Unique Users"
                    metric={summary.uniqueUsers}
                    icon={Users}
                    accentClass="bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    loading={loading}
                />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
                <FeaturedBookKpiCard
                    label="Most Accessed Book"
                    book={summary.mostAccessedBook}
                    unitLabel={
                        summary.mostAccessedBook?.count === 1 ? 'view' : 'views'
                    }
                    icon={BookOpen}
                    accentClass="bg-primary/10 text-primary"
                    loading={loading}
                />
                <FeaturedBookKpiCard
                    label="Most Downloaded Book"
                    book={summary.mostDownloadedBook}
                    unitLabel={
                        summary.mostDownloadedBook?.count === 1
                            ? 'download'
                            : 'downloads'
                    }
                    icon={FileDown}
                    accentClass="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    loading={loading}
                />
            </div>
        </section>
    );
}
