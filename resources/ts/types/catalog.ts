// These server-derived flags control navigation and UI affordances only.
// Laravel routes and policies remain the authorization boundary.
export type CatalogCapabilities = {
    canViewCatalog: boolean;
    canManageBooks: boolean;
    canManageCategories: boolean;
    // PLBS Phase 3.4 (F17–F23): Borrowing UI affordances derived from server gates.
    canRequestPhysicalBorrowing?: boolean;
    canViewBorrowingRequests?: boolean;
    canManageBorrowing?: boolean;
    // F24/F27: Inventory affordances require an active librarian and live routes.
    canManageInventory?: boolean;
    // F30–F32: Staff dashboard access alone never grants history or reports.
    canViewOwnBorrowingHistory?: boolean;
    canViewLibraryBorrowingHistory?: boolean;
    canViewLibraryReports?: boolean;
    canViewDigitalUsageAnalytics?: boolean;
    canReviewDigitalBorrowingRequests?: boolean;
    canViewAuditLogs?: boolean;
};

export type BookFormat = 'Physical' | 'Digital';

export type Book = {
    id: string;
    title: string;
    author: string;
    category: string;
    year: number;
    type: BookFormat;
    available: number;
    total: number;
    description: string;
    archived?: boolean;
};

export type CatalogFilters = {
    search?: string;
    category?: string;
    type?: BookFormat | 'all';
};
