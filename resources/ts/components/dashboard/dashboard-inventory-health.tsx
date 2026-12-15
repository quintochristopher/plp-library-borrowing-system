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
            </div>
        </section>
    );
}
