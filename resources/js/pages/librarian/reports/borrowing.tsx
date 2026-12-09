import { Head } from '@inertiajs/react';
import AlertError from '@/components/alert-error';
import Heading from '@/components/heading';
import { BorrowingReportSummary } from '@/components/reports/borrowing-report-summary';
import { BorrowingReportTable } from '@/components/reports/borrowing-report-table';
import { ReportPeriodFilter } from '@/components/reports/report-period-filter';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Skeleton } from '@/components/ui/skeleton';
import type { BorrowingReportProps } from '@/types/reporting';

// F31: An authorized librarian controller supplies dates, full-period totals,
// paginated title aggregates, and the time at which current metrics were read.
export default function LibrarianBorrowingReport({
    reportUrl,
    period = {},
    scope,
    asOf,
    totals,
    rows,
    loading,
    error,
}: BorrowingReportProps) {
    return (
        <>
            <Head title="Borrowing reports" />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <Heading
                    title="Borrowing reports"
                    description="Review physical loans by release date and returns by return date."
                />
                <ReportPeriodFilter
                    period={period}
                    url={reportUrl}
                    loading={loading}
                />
                {(period.start_date || period.end_date || scope || asOf) && (
                    <div className="space-y-1 text-sm text-muted-foreground">
                        {(period.start_date || period.end_date) && (
                            <p>
                                Applied period:{' '}
                                {period.start_date ?? 'Any start date'} through{' '}
                                {period.end_date ?? 'Any end date'}
                            </p>
                        )}
                        {scope && <p>{scope}</p>}
                        {asOf && <p>As of {asOf}</p>}
                    </div>
                )}
                {error ? (
                    <AlertError
                        title="Unable to load the borrowing report"
                        errors={[error]}
                    />
                ) : (
                    <>
                        <BorrowingReportSummary
                            totals={totals}
                            loading={loading}
                        />
                        <section
                            aria-labelledby="borrowing-report-rows"
                            aria-busy={loading}
                            className="space-y-3"
                        >
                            <h2
                                id="borrowing-report-rows"
                                className="text-lg font-semibold"
                            >
                                Activity by title
                            </h2>
                            {loading ? (
                                <>
                                    <p
                                        role="status"
                                        className="text-sm text-muted-foreground"
                                    >
                                        Loading activity…
                                    </p>
                                    <Skeleton
                                        aria-hidden="true"
                                        className="h-28 w-full"
                                    />
                                </>
                            ) : rows ? (
                                <>
                                    <BorrowingReportTable rows={rows.data} />
                                    <ResultsPagination
                                        page={rows}
                                        label="Borrowing report pagination"
                                    />
                                </>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Borrowing activity is unavailable.
                                </p>
                            )}
                        </section>
                    </>
                )}
            </div>
        </>
    );
}
