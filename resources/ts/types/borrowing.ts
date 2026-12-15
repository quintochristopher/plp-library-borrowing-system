import type { Book, PaginationLink } from '@/types/book';

// PLBS Phase 3.4 (F17–F23): Canonical borrowing status and condition unions
// matching app/Enums/{BorrowingRequestStatus,BorrowingTransactionStatus,BookCondition}.
export type BorrowingRequestStatus =
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'cancelled'
    | 'released';

export type BorrowingTransactionStatus = 'borrowed' | 'returned' | 'overdue';

export type BookCondition = 'good' | 'damaged' | 'lost';

export type BorrowingUserSummary = {
    id: number;
    name: string;
    student_id?: string | null;
    email?: string;
};

export type PhysicalBookCopySummary = {
    id: number;
    accession_number: string;
    condition: BookCondition;
    is_available: boolean;
};

export type BookReturnRecord = {
    id: number;
    return_date: string;
    book_condition: BookCondition;
    remarks?: string | null;
    received_by?: BorrowingUserSummary | null;
};

export type BorrowingTransaction = {
    id: number;
    request_id: number;
    borrower: BorrowingUserSummary;
    book: Pick<Book, 'id' | 'title' | 'author' | 'cover_url'>;
    copy: PhysicalBookCopySummary;
    borrow_date: string;
    due_date: string;
    transaction_status: BorrowingTransactionStatus;
    overdue_days?: number | null;
    book_return?: BookReturnRecord | null;
};

export type BorrowingRequest = {
    id: number;
    borrower: BorrowingUserSummary;
    book: Pick<
        Book,
        | 'id'
        | 'title'
        | 'author'
        | 'availability_status'
        | 'is_archived'
        | 'cover_url'
    >;
    request_status: BorrowingRequestStatus;
    request_date: string;
    reviewed_by?: BorrowingUserSummary | null;
    reviewed_at?: string | null;
    pickup_deadline?: string | null;
    rejection_reason?: string | null;
    cancel_url?: string | null;
    reserved_accession_number?: string | null;
    // Populated only after a librarian releases a physical copy at the counter.
    transaction?: BorrowingTransaction | null;
    available_copies?: PhysicalBookCopySummary[];
};

export type BorrowingFilters = {
    status?: string;
    search?: string;
};

export type PaginatedBorrowingRequests = {
    data: BorrowingRequest[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    links?: PaginationLink[];
};

export type PaginatedBorrowingTransactions = {
    data: BorrowingTransaction[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links?: PaginationLink[];
};

export type BookReleaseFormData = {
    copy_id: string;
    borrowing_days: string;
};

export type BookReturnFormData = {
    book_condition: BookCondition;
    remarks: string;
};

export type BookBorrowingState = {
    canRequest: boolean;
    hasActiveRequest?: boolean;
    activeRequestStatus?: BorrowingRequestStatus | null;
    reason?: string | null;
};

export type DigitalBorrowingEffectiveStatus =
    | 'pending'
    | 'approved'
    | 'expired'
    | 'rejected'
    | 'cancelled';

export type BookDigitalBorrowingState = {
    canRequest: boolean;
    canViewDirectly: boolean;
    hasActiveAccess: boolean;
    requestUrl: string;
    latestRequest?: {
        id: number;
        status: DigitalBorrowingEffectiveStatus;
        requested_at: string;
        expires_at?: string | null;
        expires_at_formatted?: string | null;
        access_duration_days?: number | null;
        rejection_reason?: string | null;
        cancel_url?: string | null;
    } | null;
};

export type BorrowerDigitalRequestItem = {
    id: number;
    status: DigitalBorrowingEffectiveStatus;
    is_active_access: boolean;
    requested_at_formatted: string;
    expires_at_formatted?: string | null;
    access_duration_days?: number | null;
    rejection_reason?: string | null;
    cancel_url?: string | null;
    book: {
        id: number;
        title: string;
        author: string;
        cover_url?: string | null;
        href: string;
        digital_file?: {
            original_name: string;
            file_size?: number | null;
            preview_url?: string | null;
        } | null;
    };
};

export type PaginatedBorrowerDigitalRequests = {
    data: BorrowerDigitalRequestItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    links?: PaginationLink[];
};

export type BorrowerLoanUpdate = {
    id: number;
    title: string;
    dueDate: string;
    overdueDays: number;
};

export type BorrowingActivity = Record<
    'reviewed' | 'released' | 'overdue',
    { timestamp: number; id: number } | null
>;

export type BorrowerNotificationEvent = {
    key: string;
    kind:
        | 'digital_submitted'
        | 'digital_approved'
        | 'digital_expiring'
        | 'digital_expired'
        | 'physical_due_soon'
        | 'physical_returned';
    title: string;
    timestamp: number;
    deadline: string | null;
    href: string;
};

export type BorrowerNotifications = {
    activity: BorrowingActivity;
    events: BorrowerNotificationEvent[];
    eventsSince: number;
    overdueLoans: { items: BorrowerLoanUpdate[]; href: string };
    upcomingLoans: { items: BorrowerLoanUpdate[]; href: string };
    requests: {
        id: number;
        title: string;
        status: BorrowingRequestStatus;
        pickupDeadline: string | null;
        href: string;
    }[];
    requestsUrl: string;
};
