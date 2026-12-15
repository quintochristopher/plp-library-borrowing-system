import type {
    BorrowingTransaction,
    BorrowingTransactionStatus,
    PaginatedBorrowingTransactions,
} from '@/types/borrowing';
import type { Book } from '@/types/book';
import type { CopyStatus, InventorySummary } from '@/types/inventory';

// F30: Personal history can omit borrower identity. Only historical return
// date and condition are needed from the return record.
export type HistoryTransaction = Omit<
    BorrowingTransaction,
    'borrower' | 'book_return' | 'copy'
> & {
    borrower?: BorrowingTransaction['borrower'];
    copy: Pick<BorrowingTransaction['copy'], 'id' | 'accession_number'>;
    book_return?: Pick<
        NonNullable<BorrowingTransaction['book_return']>,
        'return_date' | 'book_condition'
    > | null;
};

export type ReportPeriod = { start_date?: string; end_date?: string };

export type HistoryFilters = ReportPeriod & {
    status?: BorrowingTransactionStatus;
    search?: string;
};

export type ReportPagination = Pick<
    PaginatedBorrowingTransactions,
    'current_page' | 'last_page' | 'total'
> & {
    prev_page_url: string | null;
    next_page_url: string | null;
};

export type BorrowingHistoryProps = {
    historyUrl?: string;
    transactions?: ReportPagination & { data: HistoryTransaction[] };
    filters?: HistoryFilters;
    loading?: boolean;
    error?: string | null;
};

// F31: Release and return counts use separate event dates in the same period.
// Current outstanding and overdue counts are independently scoped snapshots.
export type BorrowingReportTotals = {
    released: number;
    returned: number;
    current_outstanding?: number | null;
    current_overdue?: number | null;
};

export type BorrowingReportRow = {
    book: Pick<Book, 'id' | 'title'>;
} & Pick<BorrowingReportTotals, 'released' | 'returned'>;

export type BorrowingReportProps = {
    reportUrl?: string;
    pdfUrl?: string;
    period?: ReportPeriod;
    scope?: string;
    asOf?: string;
    totals?: BorrowingReportTotals;
    rows?: ReportPagination & { data: BorrowingReportRow[] };
    loading?: boolean;
    error?: string | null;
};

// F32: Inventory comes from current copy state. Keep raw status and actual
// borrowability separate for archived titles, and never infer earlier state.
export type InventoryReportFilters = {
    search?: string;
    category?: string;
    status?: CopyStatus;
};

export type InventoryReportRow = {
    book: Pick<Book, 'id' | 'title' | 'is_archived'>;
    category?: string | null;
    counts: InventorySummary;
    borrowable_copies?: number | null;
};

export type InventoryReportProps = {
    reportUrl?: string;
    pdfUrl?: string;
    filters?: InventoryReportFilters;
    categories?: { value: string; label: string }[];
    scope?: string;
    asOf?: string;
    summary?: InventorySummary;
    rows?: ReportPagination & { data: InventoryReportRow[] };
    loading?: boolean;
    error?: string | null;
};
