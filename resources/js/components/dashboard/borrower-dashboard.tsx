import { Link } from '@inertiajs/react';
import AlertError from '@/components/alert-error';
import { TransactionStatusBadge } from '@/components/borrowing/transaction-status-badge';
import { DashboardSummaryCard } from '@/components/dashboard/dashboard-summary-card';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { BorrowerDashboardData } from '@/types/dashboard';

// F28: All metrics and due loans belong to the authenticated borrower.
// The server sorts and classifies loans. Approval alone does not reserve a copy.
export function BorrowerDashboard({
    summary,
    dueLoans,
    links,
    loading,
    error,
}: BorrowerDashboardData) {
    return (
        <>
            <Heading
                title="My library dashboard"
                description="Track your requests, loans, and due dates."
            />
            <div className="flex flex-wrap gap-2">
                {(
                    [
                        ['Browse catalog', links?.catalog],
                        ['My requests', links?.requests],
                        ['My history', links?.history],
                    ] as const
                ).map(
                    ([label, url]) =>
                        url && (
                            <Button
                                key={label}
                                asChild
                                variant="outline"
                                className="h-11"
                            >
                                <Link href={url}>{label}</Link>
                            </Button>
                        ),
                )}
            </div>
            {error && (
                <AlertError
                    title="Unable to load your dashboard"
                    errors={[error]}
                />
            )}
            {loading && (
                <p role="status" className="text-sm text-muted-foreground">
                    Loading your dashboard…
                </p>
            )}
            {!error && (
                <section
                    aria-label="My borrowing summary"
                    aria-busy={loading}
                    className="grid grid-cols-2 gap-3 lg:grid-cols-4"
                >
                    <DashboardSummaryCard
                        label="Pending requests"
                        value={summary?.pending_requests}
                        loading={loading}
                    />
                    <DashboardSummaryCard
                        label="Approved, awaiting release"
                        value={summary?.approved_unreleased}
                        loading={loading}
                    />
                    <DashboardSummaryCard
                        label="Active loans"
                        value={summary?.active_loans}
                        loading={loading}
                    />
                    <DashboardSummaryCard
                        label="Overdue loans"
                        value={summary?.overdue_loans}
                        loading={loading}
                    />
                </section>
            )}
            {!error && (
                <section
                    aria-labelledby="borrower-due-heading"
                    aria-busy={loading}
                    className="space-y-3"
                >
                    <h2
                        id="borrower-due-heading"
                        className="text-lg font-semibold"
                    >
                        Upcoming and overdue
                    </h2>
                    <Card className="py-4">
                        <CardContent className="px-4">
                            {loading ? (
                                <Skeleton
                                    aria-hidden="true"
                                    className="h-16 w-full"
                                />
                            ) : dueLoans?.length ? (
                                <ul className="divide-y">
                                    {dueLoans.map((loan) => (
                                        <li
                                            key={loan.id}
                                            className="flex flex-wrap items-start justify-between gap-2 py-3"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-medium wrap-anywhere">
                                                    {loan.book.title}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    Due {loan.due_date}
                                                </p>
                                            </div>
                                            <TransactionStatusBadge
                                                status={loan.transaction_status}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    {dueLoans
                                        ? 'You have no upcoming or overdue loans.'
                                        : 'Due dates are unavailable.'}
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </section>
            )}
        </>
    );
}
