import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// F28/F29/F31: Display one authoritative metric and an optional authorized
// destination. Loading and unavailable metrics are visually distinct from zero.
export function DashboardSummaryCard({
    label,
    value,
    loading,
    icon: Icon,
    href,
    textLink = false,
    className,
}: {
    label: string;
    value?: number | null;
    loading?: boolean;
    icon?: LucideIcon;
    href?: string;
    textLink?: boolean;
    className?: string;
}) {
    return (
        <Card className={cn('py-4', textLink && 'pb-2', className)}>
            <CardContent
                className={cn(
                    'px-4',
                    textLink ? 'flex flex-1 flex-col gap-2' : 'space-y-2',
                )}
            >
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
                {href &&
                    (textLink ? (
                        <Link
                            href={href}
                            aria-label={`View details for ${label.toLowerCase()}`}
                            className="mt-auto inline-flex min-h-7 items-center self-end rounded-sm text-xs font-medium text-primary underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                            View details
                        </Link>
                    ) : (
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
                    ))}
            </CardContent>
        </Card>
    );
}
