import { AlertTriangle, BookOpenCheck, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { BorrowingTransactionStatus } from '@/types/borrowing';

type TransactionStatusBadgeProps = {
    status: BorrowingTransactionStatus;
    className?: string;
};

const STATUS_META: Record<
    BorrowingTransactionStatus,
    {
        label: string;
        variant: 'default' | 'secondary' | 'destructive' | 'outline';
        Icon: typeof BookOpenCheck;
    }
> = {
    borrowed: {
        label: 'Borrowed',
        variant: 'default',
        Icon: BookOpenCheck,
    },
    returned: {
        label: 'Returned',
        variant: 'secondary',
        Icon: CheckCircle2,
    },
    overdue: {
        label: 'Overdue',
        variant: 'destructive',
        Icon: AlertTriangle,
    },
};

// PLBS Phase 3.4 (F18, F20–F23): Renders server-computed transaction status
// without relying on client-clock calculations.
export function TransactionStatusBadge({
    status,
    className,
}: TransactionStatusBadgeProps) {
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
