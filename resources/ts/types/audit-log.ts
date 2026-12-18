export type AuditActionCategory =
    | 'create'
    | 'read'
    | 'update'
    | 'delete'
    | 'auth'
    | 'approval'
    | 'circulation'
    | 'export'
    | 'upload'
    | 'archive'
    | 'security';

export type AuditModule =
    | 'authentication'
    | 'accounts'
    | 'profile_requests'
    | 'catalog'
    | 'categories'
    | 'inventory'
    | 'circulation'
    | 'digital_borrowing'
    | 'reports'
    | 'profile'
    | 'security';

export type AuditStatus = 'success' | 'failed';

export type AuditLogEntry = {
    id: number;
    user_id: number | null;
    actor_name: string | null;
    actor_email: string | null;
    actor_role: string | null;
    action: string;
    action_category: AuditActionCategory;
    action_category_label: string;
    module: AuditModule;
    module_label: string;
    subject_type: string | null;
    subject_id: string | null;
    subject_label: string | null;
    description: string;
    status: AuditStatus;
    status_label: string;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    metadata: Record<string, unknown> | null;
    ip_address: string | null;
    user_agent: string | null;
    occurred_at: string;
    occurred_at_formatted: string;
};

export type AuditLogPaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginatedAuditLogs = {
    data: AuditLogEntry[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: AuditLogPaginationLink[];
};

export type AuditFilterOption = {
    value: string;
    label: string;
};

export type AuditActorOption = {
    id: number;
    name: string;
    email: string;
    role: string | null;
};

export type AuditLogFilters = {
    search: string;
    user_id: string;
    module: string;
    action_category: string;
    status: string;
    start_date: string;
    end_date: string;
};

export type AuditTrailPageProps = {
    indexUrl: string;
    reportUrl: string;
    logs: PaginatedAuditLogs;
    filters: AuditLogFilters;
    options: {
        modules: AuditFilterOption[];
        categories: AuditFilterOption[];
        statuses: AuditFilterOption[];
        actors: AuditActorOption[];
    };
    summary: {
        matching: number;
        failed: number;
        today: number;
    };
    errorMessage?: string;
};
