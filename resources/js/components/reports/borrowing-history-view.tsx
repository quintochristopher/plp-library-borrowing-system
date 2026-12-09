import { Head } from '@inertiajs/react';
import AlertError from '@/components/alert-error';
import { BorrowingTransactionTable } from '@/components/borrowing/borrowing-transaction-table';
import Heading from '@/components/heading';
import { HistoryFilterBar } from '@/components/reports/history-filter-bar';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Skeleton } from '@/components/ui/skeleton';
import type { BorrowingHistoryProps } from '@/types/reporting';

// F30: Share the read-only history layout. The route must scope the data
// before sending it to Inertia. The staff flag changes presentation only.
export function BorrowingHistoryView({
    staff,
    historyUrl,
    transactions,
    filters = {},
    loading,
    error,
}: BorrowingHistoryProps & { staff: boolean }) {
    const title = staff ? 'Borrowing history' : 'My borrowing history';
    return (
        <>
            <Head title={title} />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <Heading
                    title={title}
                    description={
                        staff
                            ? 'Browse released physical loans and recorded returns.'
                            : 'Review your physical loans and recorded returns.'
                    }
                />
                <HistoryFilterBar
                    filters={filters}
                    url={historyUrl}
                    loading={loading}
                    staff={staff}
                />
                {error ? (
                    <AlertError
                        title="Unable to load borrowing history"
                        errors={[error]}
                    />
                ) : (
                    <section
                        aria-label="Borrowing history results"
                        aria-busy={loading}
                        className="space-y-4"
                    >
                        {loading ? (
                            <>
                                <p
                                    role="status"
                                    className="text-sm text-muted-foreground"
                                >
                                    Loading history…
                                </p>
                                <Skeleton
                                    aria-hidden="true"
                                    className="h-28 w-full"
                                />
                            </>
                        ) : transactions ? (
                            <>
                                <p
                                    role="status"
                                    className="text-sm text-muted-foreground"
                                >
                                    {transactions.total
                                        ? `${transactions.total.toLocaleString()} matching loans`
                                        : 'No loans match these filters.'}
                                </p>
                                {transactions.data.length > 0 && (
                                    <BorrowingTransactionTable
                                        transactions={transactions.data}
                                        history
                                        showBorrower={staff}
                                    />
                                )}
                                <ResultsPagination
                                    page={transactions}
                                    label="History pagination"
                                />
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                Borrowing history is unavailable.
                            </p>
                        )}
                    </section>
                )}
            </div>
        </>
    );
}
