import { BookOpen, ClipboardList, Clock, PackageCheck } from 'lucide-react';
import AlertError from '@/components/alert-error';
import { DashboardInventoryHealth } from '@/components/dashboard/dashboard-inventory-health';
import { DashboardSummaryCard } from '@/components/dashboard/dashboard-summary-card';
import { DashboardTrends } from '@/components/dashboard/dashboard-trends';
import { MostBorrowedBooks } from '@/components/dashboard/most-borrowed-books';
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
    admin,
}: StaffDashboardData) {
    return (
        <>
            {admin ? (
                <h1 className="text-2xl font-semibold sm:text-3xl">
                    Welcome, Admin!
                </h1>
            ) : (
                <Heading
                    title="Library operations dashboard"
                    description="Review borrowing activity and current physical inventory."
                />
            )}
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
                            {admin
                                ? 'Borrowing Activity'
                                : 'Borrowing activity'}
                        </h2>
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <DashboardSummaryCard
                                label="Pending requests"
                                value={summary?.pending_requests}
                                loading={loading}
                                href={links?.requests}
                                icon={admin ? ClipboardList : undefined}
                                textLink={Boolean(admin)}
                            />
                            <DashboardSummaryCard
                                label={
                                    admin
                                        ? 'Awaiting release'
                                        : 'Approved, awaiting release'
                                }
                                value={summary?.approved_unreleased}
                                loading={loading}
                                href={links?.circulation}
                                icon={admin ? PackageCheck : undefined}
                                textLink={Boolean(admin)}
                            />
                            <DashboardSummaryCard
                                label="Active loans"
                                value={summary?.active_loans}
                                loading={loading}
                                href={links?.activeLoans}
                                icon={admin ? BookOpen : undefined}
                                textLink={Boolean(admin)}
                            />
                            <DashboardSummaryCard
                                label="Overdue loans"
                                value={summary?.overdue_loans}
                                loading={loading}
                                href={links?.overdue}
                                icon={admin ? Clock : undefined}
                                textLink={Boolean(admin)}
                                className={
                                    admin
                                        ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/30'
                                        : undefined
                                }
                            />
                        </div>
                    </section>
                    {admin ? (
                        <>
                            <DashboardTrends trends={admin.trends} />
                            <DashboardInventoryHealth
                                health={admin.inventoryHealth}
                                copies={inventory}
                            />
                            <MostBorrowedBooks books={admin.mostBorrowed} />
                        </>
                    ) : (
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
                    )}
                </>
            )}
        </>
    );
}
