import { Badge } from '@/components/ui/badge';
import { accountRoleLabels, type AccountRole } from '@/types/account';

export default function AccountRoleBadge({ role }: { role: AccountRole }) {
    return (
        <Badge variant={role === 'administrator' ? 'default' : 'secondary'}>
            {accountRoleLabels[role]}
        </Badge>
    );
}
