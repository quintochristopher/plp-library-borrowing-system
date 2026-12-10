import { Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { DashboardInventoryHealth as HealthData } from '@/types/dashboard';
import type { InventorySummary } from '@/types/inventory';

function InventoryCounts({ items }: { items: [string, number][] }) {
    return (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {items.map(([label, value]) => (
                <div key={label} className="space-y-0.5">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-lg font-semibold tabular-nums">
                        {value.toLocaleString()}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export function DashboardInventoryHealth({
    health,
    copies,
}: {
    health: HealthData;
    copies?: InventorySummary;
}) {
    return (
        <section
            aria-labelledby="inventory-health-heading"
            className="space-y-3"
        >
            <h2 id="inventory-health-heading" className="text-lg font-semibold">
                Inventory health
            </h2>
            <div className="grid gap-3 lg:grid-cols-2">
                <Card className="gap-3 py-4 shadow-none">
                    <CardHeader className="px-4">
                        <h3 className="text-sm font-semibold">
                            Catalog snapshot
                        </h3>
                    </CardHeader>
                    <CardContent className="px-4">
                        <InventoryCounts
                            items={[
                                ['Active titles', health.activeTitles],
                                ...(copies
                                    ? ([
                                          ['Physical copies', copies.total],
                                          ['Available', copies.available],
                                          ['On loan', copies.borrowed],
                                          ['Reserved', copies.reserved],
                                          ['Lost', copies.lost],
                                      ] satisfies [string, number][])
                                    : []),
                            ]}
                        />
                    </CardContent>
                </Card>
                <Card className="gap-3 py-4 shadow-none">
                    <CardHeader className="px-4">
                        <h3 className="text-sm font-semibold">
                            Condition and repair
                        </h3>
                    </CardHeader>
                    <CardContent className="space-y-3 px-4">
                        <InventoryCounts
                            items={[
                                ...(copies
                                    ? ([
                                          ['Currently damaged', copies.damaged],
                                      ] satisfies [string, number][])
                                    : []),
                                ['Flagged for repair', health.repairFlagged],
                                [
                                    'Recorded lost this month',
                                    health.lostThisMonth,
                                ],
                                [
                                    'Recorded damaged this month',
                                    health.damagedThisMonth,
                                ],
                            ]}
                        />
                        <p className="text-xs text-muted-foreground">
                            Monthly counts come from recorded loan outcomes.
                        </p>
                    </CardContent>
                </Card>
                <Card className="gap-3 py-4 shadow-none lg:col-span-2">
                    <CardHeader className="px-4">
                        <h3 className="text-sm font-semibold">
                            Titles to review
                        </h3>
                    </CardHeader>
                    <CardContent className="grid gap-5 px-4 md:grid-cols-2 md:gap-8">
                        <div className="min-w-0 space-y-2">
                            <h4 className="text-sm font-medium">
                                High demand, low stock
                            </h4>
                            <p className="text-xs text-muted-foreground">
                                Top 10 by checkouts over 30 days, with one or
                                zero available copies.
                            </p>
                            {health.lowStock.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No low-stock alerts.
                                </p>
                            ) : (
                                <ul className="divide-y">
                                    {health.lowStock.map((book) => (
                                        <li
                                            key={book.id}
                                            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm"
                                        >
                                            <Link
                                                href={book.href}
                                                className="font-medium wrap-anywhere hover:underline focus-visible:underline"
                                            >
                                                {book.title}
                                            </Link>
                                            <span className="text-xs text-muted-foreground">
                                                {book.availableCopies} available
                                                · {book.checkoutCount}{' '}
                                                {book.checkoutCount === 1
                                                    ? 'checkout'
                                                    : 'checkouts'}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div className="min-w-0 space-y-2">
                            <h4 className="text-sm font-medium">
                                Never borrowed{' '}
                                <span className="ms-1 text-xs text-muted-foreground">
                                    (
                                    {health.neverBorrowedCount.toLocaleString()}
                                    )
                                </span>
                            </h4>
                            <p className="text-xs text-muted-foreground">
                                Active physical titles with no recorded
                                checkouts.
                            </p>
                            {health.neverBorrowed.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No titles to review.
                                </p>
                            ) : (
                                <>
                                    <ul className="divide-y">
                                        {health.neverBorrowed.map((book) => (
                                            <li
                                                key={book.id}
                                                className="py-2 text-sm"
                                            >
                                                <Link
                                                    href={book.href}
                                                    className="font-medium wrap-anywhere hover:underline focus-visible:underline"
                                                >
                                                    {book.title}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                    {health.neverBorrowedCount >
                                        health.neverBorrowed.length && (
                                        <p className="text-xs text-muted-foreground">
                                            Showing{' '}
                                            {health.neverBorrowed.length} of{' '}
                                            {health.neverBorrowedCount.toLocaleString()}{' '}
                                            titles.
                                        </p>
                                    )}
                                </>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </section>
    );
}
