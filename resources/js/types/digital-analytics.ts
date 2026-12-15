import type { DigitalBorrowingEffectiveStatus } from '@/types/borrowing';
import type { ReportPagination } from '@/types/reporting';

export type DigitalDateRangePreset =
    | 'today'
    | '7d'
    | '30d'
    | '90d'
    | 'year'
    | 'custom';

export type DigitalTrendInterval = 'daily' | 'weekly' | 'monthly';

export type DigitalActivitySortColumn =
    | 'occurred_at'
    | 'book_title'
    | 'user_name';

export type DigitalAnalyticsFilters = {
    range: DigitalDateRangePreset;
    start_date: string;
    end_date: string;
    interval: DigitalTrendInterval;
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
    uniqueUsers: DigitalKpiMetric;
    approvedDigitalBorrows: DigitalKpiMetric;
    pendingDigitalRequests: number;
    mostAccessedBook: DigitalRankedBookSummary | null;
};

export type DigitalTrendPoint = {
    date: string;
    views: number;
};

export type DigitalRankedChartPoint = {
    bookId: number;
    title: string;
    shortTitle: string;
    author: string;
    count: number;
    href: string;
};

export type DigitalRequestDistribution = {
    approved: number;
    pending: number;
    rejected: number;
    cancelled: number;
    total: number;
};

export type DigitalZeroEngagementBook = {
    id: number;
    title: string;
    author: string;
    href: string;
};

export type DigitalAnalyticsInsights = {
    approvalRate: number | null;
    totalDigitalBooks: number;
    engagedDigitalBooks: number;
    engagementRate: number | null;
    peakDay: string | null;
    peakHour: number | null;
    zeroEngagementCount: number;
    zeroEngagementBooks: DigitalZeroEngagementBook[];
};

export type DigitalActivityRecord = {
    id: number;
    activity_type: 'view';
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

export type DigitalBorrowingRequestItem = {
    id: number;
    status: DigitalBorrowingEffectiveStatus;
    raw_status: 'pending' | 'approved' | 'rejected' | 'cancelled';
    is_active_access: boolean;
    is_expired: boolean;
    requested_at: string;
    requested_at_formatted: string;
    reviewed_at_formatted: string | null;
    access_duration_days: number | null;
    expires_at: string | null;
    expires_at_formatted: string | null;
    rejection_reason: string | null;
    approve_url: string | null;
    reject_url: string | null;
    borrower: {
        id: number;
        name: string;
        student_id: string | null;
        email: string;
    };
    book: {
        id: number;
        title: string;
        author: string;
        href: string;
    };
    reviewer: {
        id: number;
        name: string;
    } | null;
};

export type PaginatedDigitalBorrowingRequests = ReportPagination & {
    from?: number | null;
    to?: number | null;
    per_page?: number;
    data: DigitalBorrowingRequestItem[];
};

export type DigitalRequestFilters = {
    status: string;
    search: string;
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
        mostAccessedBooks: DigitalRankedChartPoint[];
        requestDistribution: DigitalRequestDistribution;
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
    canReviewDigitalRequests: boolean;
    activeTab: 'requests' | 'analytics';
    pendingDigitalRequestsCount: number;
    digitalRequests: PaginatedDigitalBorrowingRequests | null;
    requestFilters: DigitalRequestFilters;
    error?: string | null;
};
