import type { ReportPagination } from '@/types/reporting';

export type DigitalDateRangePreset =
    | 'today'
    | '7d'
    | '30d'
    | '90d'
    | 'year'
    | 'custom';

export type DigitalTrendInterval = 'daily' | 'weekly' | 'monthly';

export type DigitalActivityTypeFilter = 'all' | 'view' | 'download';

export type DigitalActivitySortColumn =
    | 'occurred_at'
    | 'book_title'
    | 'user_name'
    | 'activity_type';

export type DigitalAnalyticsFilters = {
    range: DigitalDateRangePreset;
    start_date: string;
    end_date: string;
    interval: DigitalTrendInterval;
    type: DigitalActivityTypeFilter;
    search: string;
    sort: DigitalActivitySortColumn;
    direction: 'asc' | 'desc';
};

export type DigitalKpiMetric = {
    value: number;
    previous: number;
    changePercent: number | null;
};

export type DigitalRankedBookSummary = {
    id: number;
    title: string;
    author: string;
    count: number;
    href: string;
};

export type DigitalAnalyticsSummary = {
    totalViews: DigitalKpiMetric;
    totalDownloads: DigitalKpiMetric;
    uniqueUsers: DigitalKpiMetric;
    mostAccessedBook: DigitalRankedBookSummary | null;
    mostDownloadedBook: DigitalRankedBookSummary | null;
};

export type DigitalTrendPoint = {
    date: string;
    views: number;
    downloads: number;
    total: number;
};

export type DigitalComparisonPoint = {
    bookId: number;
    title: string;
    shortTitle: string;
    views: number;
    downloads: number;
    total: number;
    href: string;
};

export type DigitalRankedChartPoint = {
    bookId: number;
    title: string;
    shortTitle: string;
    author: string;
    count: number;
    href: string;
};

export type DigitalDistribution = {
    views: number;
    downloads: number;
    total: number;
    viewPercentage: number;
    downloadPercentage: number;
};

export type DigitalHighViewLowDownloadBook = {
    id: number;
    title: string;
    author: string;
    views: number;
    downloads: number;
    downloadRate: number;
    href: string;
};

export type DigitalZeroEngagementBook = {
    id: number;
    title: string;
    author: string;
    href: string;
};

export type DigitalAnalyticsInsights = {
    downloadConversionRate: number | null;
    totalDigitalBooks: number;
    engagedDigitalBooks: number;
    engagementRate: number | null;
    peakDay: string | null;
    peakHour: number | null;
    highViewsLowDownloads: DigitalHighViewLowDownloadBook[];
    zeroEngagementCount: number;
    zeroEngagementBooks: DigitalZeroEngagementBook[];
};

export type DigitalActivityRecord = {
    id: number;
    activity_type: 'view' | 'download';
    occurred_at: string;
    occurred_at_formatted: string;
    book: {
        id: number;
        title: string;
        author: string;
        href: string;
    };
    user: {
        id: number;
        name: string;
        student_id: string | null;
        role: string | null;
    };
};

export type DigitalUsageAnalyticsPayload = {
    filters: DigitalAnalyticsFilters;
    period: {
        label: string;
        start: string;
        end: string;
        previousStart: string;
        previousEnd: string;
        asOf: string;
    };
    summary: DigitalAnalyticsSummary;
    charts: {
        trends: DigitalTrendPoint[];
        viewsVsDownloads: DigitalComparisonPoint[];
        mostAccessedBooks: DigitalRankedChartPoint[];
        mostDownloadedBooks: DigitalRankedChartPoint[];
        distribution: DigitalDistribution;
    };
    insights: DigitalAnalyticsInsights;
    activities: ReportPagination & {
        from?: number | null;
        to?: number | null;
        per_page?: number;
        data: DigitalActivityRecord[];
    };
};

export type DigitalUsageAnalyticsPageProps = {
    analyticsUrl: string;
    reportUrl: string;
    analytics: DigitalUsageAnalyticsPayload;
    error?: string | null;
};
