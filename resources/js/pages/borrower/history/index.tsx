import { BorrowingHistoryView } from '@/components/reports/borrowing-history-view';
import type { BorrowingHistoryProps } from '@/types/reporting';

// F30: The borrower endpoint must query only the authenticated user's loans.
// This page has no borrower selector, identity column, or staff action.
export default function BorrowerHistoryIndex(props: BorrowingHistoryProps) {
    return <BorrowingHistoryView {...props} staff={false} />;
}
