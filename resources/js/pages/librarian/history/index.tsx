import { BorrowingHistoryView } from '@/components/reports/borrowing-history-view';
import type { BorrowingHistoryProps } from '@/types/reporting';

// F30: Only the authorized librarian history endpoint supplies cross-borrower
// records and search. Transaction rows remain read-only.
export default function LibrarianHistoryIndex(props: BorrowingHistoryProps) {
    return <BorrowingHistoryView {...props} staff />;
}
