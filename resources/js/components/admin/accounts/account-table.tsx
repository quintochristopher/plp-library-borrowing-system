import { Link } from '@inertiajs/react';
import AccountRoleBadge from '@/components/accounts/account-role-badge';
import AccountStatusBadge from '@/components/accounts/account-status-badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import type { AccountListItem } from '@/types/account';

type AccountTableProps = {
    accounts: AccountListItem[];
    // These are server-provided UI capabilities, not a substitute for authorization.
    capabilities: {
        canUpdate: boolean;
        canChangeStatus: boolean;
    };
    onStatusAction: (account: AccountListItem) => void;
};

function AccountActions({
    account,
    capabilities,
    onStatusAction,
}: {
    account: AccountListItem;
    capabilities: AccountTableProps['capabilities'];
    onStatusAction: (account: AccountListItem) => void;
}) {
    return (
        <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
                <Link href={`/admin/accounts/${account.id}`}>View</Link>
            </Button>
            {capabilities.canUpdate && (
                <Button asChild size="sm" variant="outline">
                    <Link href={`/admin/accounts/${account.id}/edit`}>
                        Edit
                    </Link>
                </Button>
            )}
            {capabilities.canChangeStatus && (
                <Button
                    size="sm"
                    variant={
                        account.status === 'active' ? 'destructive' : 'default'
                    }
                    onClick={() => onStatusAction(account)}
                >
                    {account.status === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
            )}
        </div>
    );
}

export default function AccountTable({
    accounts,
    capabilities,
    onStatusAction,
}: AccountTableProps) {
    return (
        <>
            {/* Use stacked cards at mobile widths to avoid page-wide horizontal scrolling. */}
            <div className="hidden md:block">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>
                                <span className="sr-only">Actions</span>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {accounts.map((account) => (
                            <TableRow key={account.id}>
                                <TableCell className="font-medium">
                                    {account.name}
                                </TableCell>
                                <TableCell>{account.email}</TableCell>
                                <TableCell>
                                    <AccountRoleBadge role={account.role} />
                                </TableCell>
                                <TableCell>
                                    <AccountStatusBadge
                                        status={account.status}
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    <AccountActions
                                        account={account}
                                        capabilities={capabilities}
                                        onStatusAction={onStatusAction}
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <ul className="grid gap-3 md:hidden">
                {accounts.map((account) => (
                    <li
                        key={account.id}
                        className="rounded-lg border bg-card p-4 text-card-foreground"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                                <h2 className="font-medium break-words">
                                    {account.name}
                                </h2>
                                <p className="text-sm break-all text-muted-foreground">
                                    {account.email}
                                </p>
                            </div>
                            <AccountStatusBadge status={account.status} />
                        </div>
                        <div className="mt-3">
                            <AccountRoleBadge role={account.role} />
                        </div>
                        <div className="mt-4">
                            <AccountActions
                                account={account}
                                capabilities={capabilities}
                                onStatusAction={onStatusAction}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </>
    );
}
