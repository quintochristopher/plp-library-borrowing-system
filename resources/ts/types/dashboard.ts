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
    'id' | 'book' | 'borrow_date' | 'due_date' | 'transaction_status'
> & {
    copy?: { accession_number: string } | null;
    overdue_days?: number;
};

export type DashboardPickupRequest = {
    id: number;
    book: {
        id: number;
        title: string;
        author: string;
        cover_url?: string | null;
    };
    copy?: { accession_number: string } | null;
    pickup_deadline?: string | null;
    approved_at?: string | null;
};

type DashboardState = {
    summary?: BorrowingDashboardSummary;
    loading?: boolean;
    error?: string | null;
};

export type DashboardBookSummary = {
    id: number;
    title: string;
    author: string;
    cover_url?: string | null;
};

export type BorrowerDashboardData = DashboardState & {
    variant: 'borrower';
    stats?: { total_loans: number; returned: number; total_requests: number };
    recentRequests?: {
        id: number;
        book: DashboardBookSummary;
        status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'released';
        requested_at: string;
    }[];
    newArrivals?: DashboardBookSummary[];
    dueLoans?: DashboardLoan[];
    readyForPickup?: DashboardPickupRequest[];
    links?: {
        catalog?: string;
        requests?: string;
        pendingRequests?: string;
        readyForPickup?: string;
        history?: string;
        overdueLoans?: string;
    };
};

export type StaffDashboardData = DashboardState & {
    variant: 'staff';
    inventory?: InventorySummary;
    links?: {
        requests?: string;
        circulation?: string;
        activeLoans?: string;
        overdue?: string;
    };
    admin?: {
        trends: DashboardTrends;
        inventoryHealth: DashboardInventoryHealth;
        mostBorrowed: MostBorrowedBook[];
    };
};

type DashboardBook = {
    id: number;
    title: string;
    href: string;
};

export type MostBorrowedBook = Pick<DashboardBook, 'id' | 'title'> & {
    coverUrl: string | null;
    checkoutCount: number;
};

export type DashboardTrends = {
    volume: Record<
        'daily' | 'weekly' | 'monthly',
        { date: string; count: number }[]
    >;
    hours: number[][];
    averageDays: number | null;
    returns: {
        date: string;
        onTime: number;
        late: number;
        averageDays: number | null;
    }[];
};

export type DashboardInventoryHealth = {
    activeTitles: number;
    repairFlagged: number;
    lostThisMonth: number;
    damagedThisMonth: number;
    neverBorrowedCount: number;
    neverBorrowed: DashboardBook[];
    lowStock: (DashboardBook & {
        availableCopies: number;
        checkoutCount: number;
    })[];
};

export type DashboardData = BorrowerDashboardData | StaffDashboardData;
