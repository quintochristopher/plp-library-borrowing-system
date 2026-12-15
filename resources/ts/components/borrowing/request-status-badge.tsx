import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { BorrowingRequestStatus } from '@/types/borrowing';

type RequestStatusBadgeProps = {
    status: BorrowingRequestStatus;
    className?: string;
};

const STATUS_META: Record<
    BorrowingRequestStatus,
    {
        label: string;
        variant: 'default' | 'secondary' | 'destructive' | 'outline';
        Icon: typeof Clock;
    }
> = {
    pending: {
        label: 'Pending',
        variant: 'secondary',
        Icon: Clock,
    },
    approved: {
        label: 'Approved',
        variant: 'default',
        Icon: CheckCircle2,
    },
    rejected: {
        label: 'Rejected',
        variant: 'destructive',
        Icon: XCircle,
    },
    cancelled: { label: 'Cancelled', variant: 'outline', Icon: XCircle },
    released: { label: 'Released', variant: 'default', Icon: CheckCircle2 },
};

// PLBS Phase 3.4 (F18–F19): Pairs icon and text with semantic color so request state
// is never communicated by color alone.
export function RequestStatusBadge({
    status,
    className,
}: RequestStatusBadgeProps) {
    const { label, variant, Icon } = STATUS_META[status];

    return (
        <Badge
            variant={variant}
            className={cn('gap-1.5 font-medium', className)}
        >
            <Icon className="size-3.5" aria-hidden="true" />
            <span>{label}</span>
        </Badge>
    );
}
