import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { accountStatusLabels, type AccountStatus } from '@/types/account';

export default function AccountStatusBadge({
    status,
    className,
}: {
    status: AccountStatus;
    className?: string;
}) {
    // The text conveys state independently of the theme-aware color treatment.
    return (
        <Badge
            variant="outline"
            className={cn(
                status === 'active'
                    ? 'border-green-700 text-green-800 dark:border-green-400 dark:text-green-300'
                    : 'border-slate-500 text-slate-700 dark:border-slate-400 dark:text-slate-300',
                className,
            )}
        >
            {accountStatusLabels[status]}
        </Badge>
    );
}
