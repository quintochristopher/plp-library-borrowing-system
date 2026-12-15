export const accountRoleLabels = {
    administrator: 'Administrator',
    librarian: 'Librarian',
    borrower: 'Student / Borrower',
};

export const accountStatusLabels = {
    pending: 'Pending',
    active: 'Active',
    rejected: 'Rejected',
    inactive: 'Inactive',
};

export type AccountRole = keyof typeof accountRoleLabels;

export type AccountStatus = keyof typeof accountStatusLabels;

export type AccountListItem = {
    id: number;
    name: string;
    email: string;
    student_id: string | null;
    rejection_reason: string | null;
    role: AccountRole;
    status: AccountStatus;
    created_at: string;
    showUrl: string;
    editUrl: string | null;
    updateUrl: string | null;
    statusUrl: string | null;
    statusOptions: AccountStatus[];
    canChangeRole: boolean;
};

export type AccountDetail = AccountListItem & {
    updated_at: string;
};

export type AccountPaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginatedAccounts = {
    data: AccountListItem[];
    current_page: number;
    last_page: number;
    links: AccountPaginationLink[];
    total: number;
};
