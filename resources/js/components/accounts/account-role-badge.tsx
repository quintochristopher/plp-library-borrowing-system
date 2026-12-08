import { Badge } from '@/components/ui/badge';
import type { AccountRole } from '@/types/account';

export default function AccountRoleBadge({ role }: { role: AccountRole }) {
    return (
        <Badge variant={role === 'administrator' ? 'default' : 'secondary'}>
            {/* Keep internal role values distinct from their user-facing labels. */}
            {role === 'administrator' ? 'Administrator' : 'Student / Borrower'}
        </Badge>
    );
}
