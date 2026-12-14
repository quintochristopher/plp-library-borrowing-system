import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { AnalyticsActivityTable } from '@/components/digital-analytics/analytics-activity-table';
import { AnalyticsCharts } from '@/components/digital-analytics/analytics-charts';
import { AnalyticsFilterBar } from '@/components/digital-analytics/analytics-filter-bar';
import { AnalyticsInsights } from '@/components/digital-analytics/analytics-insights';
import { AnalyticsKpiCards } from '@/components/digital-analytics/analytics-kpi-cards';
import { GenerateReportDialog } from '@/components/digital-analytics/generate-report-dialog';
import type {
    DigitalAnalyticsFilters,
    DigitalUsageAnalyticsPageProps,
} from '@/types/digital-analytics';

export default function DigitalUsageAnalyticsPage({
    analyticsUrl,
    reportUrl,
    analytics,
    error = null,
}: DigitalUsageAnalyticsPageProps) {
    const [loading, setLoading] = useState(false);

    const navigateWithFilters = (patch: Partial<DigitalAnalyticsFilters>) => {
        const next: DigitalAnalyticsFilters = {
            ...analytics.filters,
            ...patch,
        };

        const query: Record<string, string> = {
            range: next.range,
            interval: next.interval,
            type: next.type,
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

    const handleReset = () => {
        router.get(
            analyticsUrl,
            {},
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
            <Head title="Digital Usage Analytics" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                {error && (
                    <AlertError
                        title="Unable to load digital usage analytics"
                        errors={[error]}
                    />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                        Export official administrative reports or filter live
                        usage metrics below.
                    </p>
                    <GenerateReportDialog
                        reportUrl={reportUrl}
                        currentFilters={analytics.filters}
                    />
                </div>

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
                    viewsVsDownloads={analytics.charts.viewsVsDownloads}
                    mostAccessedBooks={analytics.charts.mostAccessedBooks}
                    mostDownloadedBooks={analytics.charts.mostDownloadedBooks}
                    distribution={analytics.charts.distribution}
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
            </div>
        </>
    );
}

DigitalUsageAnalyticsPage.layout = {
    headerHeading: {
        title: 'Digital Usage Analytics',
        description:
            'Monitor digital book PDF views, downloads, user engagement, and collection insights.',
    },
};
