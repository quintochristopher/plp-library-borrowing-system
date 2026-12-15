import { Head, router } from '@inertiajs/react';
import { BarChart3, Inbox } from 'lucide-react';
import { useEffect, useState } from 'react';
import AlertError from '@/components/alert-error';
import { AnalyticsActivityTable } from '@/components/digital-analytics/analytics-activity-table';
import { AnalyticsCharts } from '@/components/digital-analytics/analytics-charts';
import { AnalyticsFilterBar } from '@/components/digital-analytics/analytics-filter-bar';
import { AnalyticsInsights } from '@/components/digital-analytics/analytics-insights';
import { AnalyticsKpiCards } from '@/components/digital-analytics/analytics-kpi-cards';
import { DigitalBorrowingRequestsPanel } from '@/components/digital-analytics/digital-borrowing-requests-panel';
import { GenerateReportDialog } from '@/components/digital-analytics/generate-report-dialog';
import { Badge } from '@/components/ui/badge';
import type {
    DigitalAnalyticsFilters,
    DigitalRequestFilters,
    DigitalUsageAnalyticsPageProps,
} from '@/types/digital-analytics';

export default function DigitalUsageAnalyticsPage({
    analyticsUrl,
    reportUrl,
    analytics,
    canReviewDigitalRequests,
    activeTab: initialTab,
    pendingDigitalRequestsCount,
    digitalRequests,
    requestFilters,
    error = null,
}: DigitalUsageAnalyticsPageProps) {
    const [tab, setTab] = useState<'requests' | 'analytics'>(
        canReviewDigitalRequests ? initialTab : 'analytics',
    );
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setTab(canReviewDigitalRequests ? initialTab : 'analytics');
    }, [canReviewDigitalRequests, initialTab]);

    const navigateWithFilters = (patch: Partial<DigitalAnalyticsFilters>) => {
        const next: DigitalAnalyticsFilters = {
            ...analytics.filters,
            ...patch,
        };

        const query: Record<string, string> = {
            tab: 'analytics',
            range: next.range,
            interval: next.interval,
            sort: next.sort,
            direction: next.direction,
        };

        if (next.range === 'custom') {
            if (next.start_date) query.start_date = next.start_date;
            if (next.end_date) query.end_date = next.end_date;
        }

        if (next.search) {
            query.search = next.search;
        }

        router.get(analyticsUrl, query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });
    };

    const navigateWithRequestFilters = (
        patch: Partial<DigitalRequestFilters>,
    ) => {
        const next: DigitalRequestFilters = {
            ...requestFilters,
            ...patch,
        };

        const query: Record<string, string> = {
            tab: 'requests',
            request_status: next.status,
        };

        if (next.search) {
            query.request_search = next.search;
        }

        router.get(analyticsUrl, query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });
    };

    const handleTabChange = (nextTab: 'requests' | 'analytics') => {
        setTab(nextTab);
        router.get(
            analyticsUrl,
            { tab: nextTab },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
            },
        );
    };

    const handleReset = () => {
        router.get(
            analyticsUrl,
            { tab: 'analytics' },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
            },
        );
    };

    return (
        <>
            <Head title="Digital Borrowing & Analytics" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                {error && (
                    <AlertError
                        title="Unable to load digital borrowing module"
                        errors={[error]}
                    />
                )}

                {canReviewDigitalRequests && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div
                            role="tablist"
                            aria-label="Digital borrowing sections"
                            className="inline-flex rounded-lg bg-muted p-1"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={tab === 'requests'}
                                onClick={() => handleTabChange('requests')}
                                className="inline-flex min-h-9 items-center gap-2 rounded-md px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-xs"
                            >
                                <Inbox className="size-4" aria-hidden="true" />
                                Borrowing Requests
                                {pendingDigitalRequestsCount > 0 && (
                                    <Badge
                                        variant="secondary"
                                        className="bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                    >
                                        {pendingDigitalRequestsCount}
                                    </Badge>
                                )}
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={tab === 'analytics'}
                                onClick={() => handleTabChange('analytics')}
                                className="inline-flex min-h-9 items-center gap-2 rounded-md px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-xs"
                            >
                                <BarChart3
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Usage Analytics
                            </button>
                        </div>

                        {tab === 'analytics' && (
                            <GenerateReportDialog
                                reportUrl={reportUrl}
                                currentFilters={analytics.filters}
                            />
                        )}
                    </div>
                )}

                {canReviewDigitalRequests &&
                tab === 'requests' &&
                digitalRequests ? (
                    <DigitalBorrowingRequestsPanel
                        requests={digitalRequests}
                        filters={requestFilters}
                        loading={loading}
                        onFilterChange={navigateWithRequestFilters}
                    />
                ) : (
                    <>
                        {!canReviewDigitalRequests && (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-muted-foreground">
                                    Export official administrative reports or
                                    filter live digital viewing metrics below.
                                </p>
                                <GenerateReportDialog
                                    reportUrl={reportUrl}
                                    currentFilters={analytics.filters}
                                />
                            </div>
                        )}

                        <AnalyticsFilterBar
                            filters={analytics.filters}
                            period={analytics.period}
                            loading={loading}
                            onApply={navigateWithFilters}
                            onReset={handleReset}
                        />

                        <AnalyticsKpiCards
                            summary={analytics.summary}
                            loading={loading}
                        />

                        <AnalyticsCharts
                            trends={analytics.charts.trends}
                            interval={analytics.filters.interval}
                            onIntervalChange={(interval) =>
                                navigateWithFilters({ interval })
                            }
                            mostAccessedBooks={
                                analytics.charts.mostAccessedBooks
                            }
                            requestDistribution={
                                analytics.charts.requestDistribution
                            }
                            loading={loading}
                        />

                        <AnalyticsInsights
                            insights={analytics.insights}
                            loading={loading}
                        />

                        <AnalyticsActivityTable
                            activities={analytics.activities}
                            filters={analytics.filters}
                            loading={loading}
                            onFilterChange={navigateWithFilters}
                        />
                    </>
                )}
            </div>
        </>
    );
}

DigitalUsageAnalyticsPage.layout = ({
    canReviewDigitalRequests,
}: DigitalUsageAnalyticsPageProps) => ({
    headerHeading: {
        title: 'Digital Borrowing & Analytics',
        description: canReviewDigitalRequests
            ? 'Review digital PDF borrowing requests and monitor digital book views, user engagement, and collection insights.'
            : 'Monitor digital book PDF views, user engagement, and collection insights.',
    },
});
