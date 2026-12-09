import type { BorrowingTransaction } from '@/types/borrowing';
import type { InventorySummary } from '@/types/inventory';

// F28/F29: The dashboard controller chooses the authorized variant. Missing
// metrics are unavailable, and zero is a valid server result.
export type BorrowingDashboardSummary = Partial<
    Record<
        | 'pending_requests'
        | 'approved_unreleased'
        | 'active_loans'
        | 'overdue_loans',
        number | null
    >
>;

export type DashboardLoan = Pick<
    BorrowingTransaction,
    'id' | 'book' | 'due_date' | 'transaction_status'
>;

type DashboardState = {
    summary?: BorrowingDashboardSummary;
    loading?: boolean;
    error?: string | null;
};

export type BorrowerDashboardData = DashboardState & {
    variant: 'borrower';
    dueLoans?: DashboardLoan[];
    links?: { catalog?: string; requests?: string; history?: string };
};

export type StaffDashboardData = DashboardState & {
    variant: 'staff';
    inventory?: InventorySummary;
    links?: { requests?: string; circulation?: string; activeLoans?: string; overdue?: string };
};

export type DashboardData = BorrowerDashboardData | StaffDashboardData;
