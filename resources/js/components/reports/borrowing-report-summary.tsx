import { DashboardSummaryCard } from '@/components/dashboard/dashboard-summary-card';
import type { BorrowingReportTotals } from '@/types/reporting';

// F31: Use dataset-wide server aggregates. Period returns can include loans
// released earlier. Current counts are optional and separate from period events.
export function BorrowingReportSummary({
    totals,
    loading,
}: {
    totals?: BorrowingReportTotals;
    loading?: boolean;
}) {
    return (
        <div className="space-y-4">
            <section
                aria-labelledby="period-totals"
                aria-busy={loading}
                className="space-y-3"
            >
                <h2 id="period-totals" className="text-lg font-semibold">
                    Period totals
                </h2>
                <div className="grid grid-cols-2 gap-3">
                    <DashboardSummaryCard
                        label="Loans released in period"
                        value={totals?.released}
                        loading={loading}
                    />
                    <DashboardSummaryCard
                        label="Returns recorded in period"
                        value={totals?.returned}
                        loading={loading}
                    />
                </div>
            </section>
            {(totals?.current_outstanding != null ||
                totals?.current_overdue != null) && (
                <section aria-labelledby="current-totals" className="space-y-3">
                    <h2 id="current-totals" className="text-lg font-semibold">
                        Current loans across all release dates
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                        {totals.current_outstanding != null && (
                            <DashboardSummaryCard
                                label="Outstanding"
                                value={totals.current_outstanding}
                                loading={loading}
                            />
                        )}
                        {totals.current_overdue != null && (
                            <DashboardSummaryCard
                                label="Overdue"
                                value={totals.current_overdue}
                                loading={loading}
                            />
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}
