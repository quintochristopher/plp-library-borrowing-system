import { CheckCircle2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { BookAvailabilityStatus } from '@/types/book';

type BookAvailabilityBadgeProps = {
    status: BookAvailabilityStatus;
    availableCopies?: number | null;
    totalCopies?: number | null;
    className?: string;
};

// PLBS Phase 3.2 (F6, F8–F10): Always pair color with an icon and readable text
// so availability is never communicated by color alone.
export function BookAvailabilityBadge({
    status,
    availableCopies,
    totalCopies,
    className,
}: BookAvailabilityBadgeProps) {
    const isAvailable = status === 'available';
    const hasCounts =
        typeof availableCopies === 'number' && typeof totalCopies === 'number';

    const label = isAvailable ? 'Available' : 'Unavailable';
    const countText = hasCounts ? ` (${availableCopies}/${totalCopies})` : '';

    return (
        <Badge
            variant={isAvailable ? 'default' : 'secondary'}
            className={cn(
                'gap-1.5 font-medium',
                !isAvailable &&
                    'border-border bg-muted text-muted-foreground',
                className,
            )}
        >
            {isAvailable ? (
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
            ) : (
                <XCircle className="size-3.5" aria-hidden="true" />
            )}
            <span>
                {label}
                {countText}
            </span>
        </Badge>
    );
}
