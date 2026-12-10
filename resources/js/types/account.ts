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
    role: AccountRole;
    status: AccountStatus;
    created_at: string;
    showUrl: string;
    editUrl: string | null;
    statusUrl: string | null;
    statusOptions: AccountStatus[];
};

export type AccountDetail = AccountListItem & {
    email_verified_at: string | null;
    updated_at: string;
    student_id: string | null;
    rejection_reason: string | null;
    canChangeRole: boolean;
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
