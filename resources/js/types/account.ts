// These values are the server-facing role and status contract.
export type AccountRole = 'administrator' | 'borrower';

export type AccountStatus = 'active' | 'inactive';

export type AccountListItem = {
    id: number;
    name: string;
    email: string;
    role: AccountRole;
    status: AccountStatus;
    created_at: string;
};

export type AccountDetail = AccountListItem & {
    email_verified_at: string | null;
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
