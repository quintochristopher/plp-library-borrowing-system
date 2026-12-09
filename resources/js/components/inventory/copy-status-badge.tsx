import { CircleAlert, CircleCheck, CircleMinus, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { CopyStatus } from '@/types/inventory';

const statusDisplay = {
    available: { label: 'Available', icon: CircleCheck, variant: 'secondary' },
    reserved: { label: 'Reserved', icon: Clock, variant: 'outline' },
    borrowed: { label: 'Borrowed', icon: Clock, variant: 'outline' },
    damaged: { label: 'Damaged', icon: CircleAlert, variant: 'outline' },
    lost: { label: 'Lost', icon: CircleMinus, variant: 'destructive' },
} as const;

// F24/F27: Displays the server's per-copy status separately from physical
// condition and the catalog's title-level availability badge.
export function CopyStatusBadge({ status }: { status: CopyStatus }) {
    const { label, icon: Icon, variant } = statusDisplay[status];

    return (
        <Badge variant={variant}>
            <Icon aria-hidden="true" />
            {label}
        </Badge>
    );
}
