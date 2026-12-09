import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { InventorySummary } from '@/types/inventory';

const metrics = [
    ['total', 'Total copies'],
    ['available', 'Available status'],
    ['reserved', 'Reserved'],
    ['borrowed', 'Borrowed'],
    ['damaged', 'Damaged'],
    ['lost', 'Lost'],
] as const;

// F25/F27: Overall status counts come from the server, independent of the
// current filter or page. A status count is distinct from catalog borrowability.
export function InventorySummaryCards({
    summary,
    loading = false,
}: {
    summary?: InventorySummary;
    loading?: boolean;
}) {
    return (
        <section aria-label="Inventory summary" aria-busy={loading}>
            {!loading && !summary ? (
                <p className="text-sm text-muted-foreground">
                    Inventory totals are unavailable.
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {metrics.map(([key, label]) => (
                        <Card key={key} className="py-4">
                            <CardContent className="px-4">
                                <dl>
                                    <dt className="text-sm text-muted-foreground">
                                        {label}
                                    </dt>
                                    <dd className="mt-1 text-2xl font-semibold tabular-nums">
                                        {loading ? (
                                            <Skeleton
                                                aria-hidden="true"
                                                className="h-8 w-12"
                                            />
                                        ) : (
                                            summary?.[key].toLocaleString()
                                        )}
                                    </dd>
                                </dl>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </section>
    );
}
