import { BorrowingHistoryView } from '@/components/reports/borrowing-history-view';
import type { BorrowingHistoryProps } from '@/types/reporting';

// F30: Only the authorized administrator history endpoint supplies cross-borrower
// records and search. Transaction rows remain read-only.
export default function AdminHistoryIndex(props: BorrowingHistoryProps) {
    return <BorrowingHistoryView {...props} staff />;
}
