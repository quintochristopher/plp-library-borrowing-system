import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { accountRoleLabels, type AccountRole } from '@/types/account';

export default function AccountRoleBadge({
    role,
    className,
}: {
    role: AccountRole;
    className?: string;
}) {
    return (
        <Badge
            variant={role === 'administrator' ? 'default' : 'secondary'}
            className={cn(className)}
        >
            {accountRoleLabels[role]}
        </Badge>
    );
}
