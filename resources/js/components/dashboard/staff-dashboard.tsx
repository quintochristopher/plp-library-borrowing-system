import AlertError from '@/components/alert-error';
import { DashboardSummaryCard } from '@/components/dashboard/dashboard-summary-card';
import Heading from '@/components/heading';
import { InventorySummaryCards } from '@/components/inventory/inventory-summary-cards';
import type { StaffDashboardData } from '@/types/dashboard';

// F29: Librarians and administrators receive aggregate data only. Each action
// URL requires a separate permission. Overdue loans are a subset of active loans.
export function StaffDashboard({
    summary,
    inventory,
    links,
    loading,
    error,
}: StaffDashboardData) {
    return (
        <>
            <Heading
                title="Library operations dashboard"
                description="Review borrowing activity and current physical inventory."
            />
            {loading && (
                <p role="status" className="text-sm text-muted-foreground">
                    Loading dashboard…
                </p>
            )}
            {error ? (
                <AlertError
                    title="Unable to load the staff dashboard"
                    errors={[error]}
                />
            ) : (
                <>
                    <section
                        aria-labelledby="staff-borrowing-heading"
                        aria-busy={loading}
                        className="space-y-3"
                    >
                        <h2
                            id="staff-borrowing-heading"
                            className="text-lg font-semibold"
                        >
                            Borrowing activity
                        </h2>
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <DashboardSummaryCard
                                label="Pending requests"
                                value={summary?.pending_requests}
                                loading={loading}
                                href={links?.requests}
                            />
                            <DashboardSummaryCard
                                label="Approved, awaiting release"
                                value={summary?.approved_unreleased}
                                loading={loading}
                                href={links?.circulation}
                            />
                            <DashboardSummaryCard
                                label="Active loans"
                                value={summary?.active_loans}
                                loading={loading}
                                href={links?.activeLoans}
                            />
                            <DashboardSummaryCard
                                label="Overdue loans"
                                value={summary?.overdue_loans}
                                loading={loading}
                                href={links?.overdue}
                            />
                        </div>
                    </section>
                    <section
                        aria-labelledby="staff-inventory-heading"
                        className="space-y-3"
                    >
                        <h2
                            id="staff-inventory-heading"
                            className="text-lg font-semibold"
                        >
                            Current inventory
                        </h2>
                        <InventorySummaryCards
                            summary={inventory}
                            loading={loading}
                        />
                    </section>
                </>
            )}
        </>
    );
}
