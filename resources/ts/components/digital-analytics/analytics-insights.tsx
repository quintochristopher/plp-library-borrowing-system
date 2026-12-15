import { Link } from '@inertiajs/react';
import {
    BookMarked,
    Clock,
    Sparkles,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { DigitalAnalyticsInsights } from '@/types/digital-analytics';

const hourFormatter = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    timeZone: 'UTC',
});

function formatHour(hour: number): string {
    return hourFormatter.format(new Date(Date.UTC(2000, 0, 1, hour)));
}

export function AnalyticsInsights({
    insights,
    loading,
}: {
    insights: DigitalAnalyticsInsights;
    loading: boolean;
}) {
    return (
        <section
            aria-labelledby="digital-analytics-insights-heading"
            aria-busy={loading}
            className="space-y-3"
        >
            <h2
                id="digital-analytics-insights-heading"
                className="text-lg font-semibold"
            >
                Collection insights
            </h2>

            {/* Quick engagement metrics */}
            <div className="grid gap-3 md:grid-cols-3">
                <Card className="py-4 shadow-none">
                    <CardContent className="space-y-1 px-4">
                        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                            <TrendingUp
                                className="size-3.5 text-primary"
                                aria-hidden="true"
                            />
                            Download conversion rate
                        </div>
                        {loading ? (
                            <Skeleton className="h-7 w-20" />
                        ) : insights.downloadConversionRate !== null ? (
                            <>
                                <p className="text-xl font-semibold tabular-nums">
                                    {insights.downloadConversionRate.toFixed(1)}
                                    %
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Downloads per digital PDF view
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No views in this period
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card className="py-4 shadow-none">
                    <CardContent className="space-y-1 px-4">
                        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                            <Sparkles
                                className="size-3.5 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                            />
                            Digital catalog engagement
                        </div>
                        {loading ? (
                            <Skeleton className="h-7 w-24" />
                        ) : insights.engagementRate !== null ? (
                            <>
                                <p className="text-xl font-semibold tabular-nums">
                                    {insights.engagementRate.toFixed(1)}%
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {insights.engagedDigitalBooks.toLocaleString()}{' '}
                                    of{' '}
                                    {insights.totalDigitalBooks.toLocaleString()}{' '}
                                    active digital titles accessed
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No active digital titles yet
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card className="py-4 shadow-none">
                    <CardContent className="space-y-1 px-4">
                        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                            <Clock
                                className="size-3.5 text-amber-600 dark:text-amber-400"
                                aria-hidden="true"
                            />
                            Peak usage window
                        </div>
                        {loading ? (
                            <Skeleton className="h-7 w-32" />
                        ) : insights.peakDay !== null &&
                          insights.peakHour !== null ? (
                            <>
                                <p className="text-xl font-semibold">
                                    {insights.peakDay} &middot;{' '}
                                    {formatHour(insights.peakHour)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Busiest day and hour (Philippine time)
                                </p>
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No activity recorded in period
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Actionable lists */}
            <div className="grid gap-3 lg:grid-cols-2">
                <Card className="gap-3 py-4 shadow-none">
                    <CardHeader className="px-4">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="flex items-center gap-2 text-sm font-semibold">
                                <TrendingDown
                                    className="size-4 text-amber-600 dark:text-amber-400"
                                    aria-hidden="true"
                                />
                                High views, low downloads
                            </h3>
                            <Badge variant="secondary" className="text-xs">
                                {insights.highViewsLowDownloads.length}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Titles frequently previewed online with fewer than
                            40% downloaded.
                        </p>
                    </CardHeader>
                    <CardContent className="px-4">
                        {loading ? (
                            <div className="space-y-2">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                        ) : insights.highViewsLowDownloads.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No titles currently match this pattern for the
                                selected period.
                            </p>
                        ) : (
                            <ul className="divide-y divide-border">
                                {insights.highViewsLowDownloads.map((book) => (
                                    <li
                                        key={book.id}
                                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                    >
                                        <div className="min-w-0">
                                            <Link
                                                href={book.href}
                                                className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                                            >
                                                {book.title}
                                            </Link>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {book.author}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right text-xs tabular-nums">
                                            <p className="font-medium text-foreground">
                                                {book.views} views &middot;{' '}
                                                {book.downloads} downloads
                                            </p>
                                            <p className="text-muted-foreground">
                                                {book.downloadRate.toFixed(0)}%
                                                download rate
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card className="gap-3 py-4 shadow-none">
                    <CardHeader className="px-4">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="flex items-center gap-2 text-sm font-semibold">
                                <BookMarked
                                    className="size-4 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                Digital books without engagement
                            </h3>
                            <Badge variant="secondary" className="text-xs">
                                {insights.zeroEngagementCount.toLocaleString()}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Active digital titles with zero views or downloads
                            during this period.
                        </p>
                    </CardHeader>
                    <CardContent className="px-4">
                        {loading ? (
                            <div className="space-y-2">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                        ) : insights.zeroEngagementBooks.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Every active digital book received engagement
                                during this period.
                            </p>
                        ) : (
                            <ul className="divide-y divide-border">
                                {insights.zeroEngagementBooks.map((book) => (
                                    <li
                                        key={book.id}
                                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                    >
                                        <div className="min-w-0">
                                            <Link
                                                href={book.href}
                                                className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                                            >
                                                {book.title}
                                            </Link>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {book.author}
                                            </p>
                                        </div>
                                        <Link
                                            href={book.href}
                                            className="shrink-0 text-xs font-medium text-primary hover:underline"
                                        >
                                            View title
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </section>
    );
}
