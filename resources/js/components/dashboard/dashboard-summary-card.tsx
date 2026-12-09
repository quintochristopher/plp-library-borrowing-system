import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// F28/F29/F31: Display one authoritative metric and an optional authorized
// destination. Loading and unavailable metrics are visually distinct from zero.
export function DashboardSummaryCard({
    label,
    value,
    loading,
    icon: Icon,
    href,
}: {
    label: string;
    value?: number | null;
    loading?: boolean;
    icon?: LucideIcon;
    href?: string;
}) {
    return (
        <Card className="py-4">
            <CardContent className="space-y-2 px-4">
                <dl>
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                        {Icon && (
                            <Icon
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        {label}
                    </dt>
                    <dd className="mt-1 font-semibold tabular-nums">
                        {loading ? (
                            <Skeleton className="h-8 w-12" aria-hidden="true" />
                        ) : value == null ? (
                            <span className="text-sm font-normal text-muted-foreground">
                                Unavailable
                            </span>
                        ) : (
                            <span className="text-2xl">
                                {value.toLocaleString()}
                            </span>
                        )}
                    </dd>
                </dl>
                {href && (
                    <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                    >
                        <Link
                            href={href}
                            aria-label={`View ${label.toLowerCase()}`}
                        >
                            View details
                        </Link>
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
