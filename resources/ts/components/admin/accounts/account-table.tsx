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
    onViewAction: (account: AccountListItem) => void;
    onStatusAction: (account: AccountListItem) => void;
    onEditAction: (account: AccountListItem) => void;
};

function AccountActions({
    account,
    onViewAction,
    onStatusAction,
    onEditAction,
}: {
    account: AccountListItem;
    onViewAction: (account: AccountListItem) => void;
    onStatusAction: (account: AccountListItem) => void;
    onEditAction: (account: AccountListItem) => void;
}) {
    return (
        <div className="flex flex-wrap gap-2">
            <Button
                size="sm"
                variant="outline"
                className="w-24"
                onClick={() => onViewAction(account)}
            >
                View
            </Button>
            {account.editUrl && (
                <Button
                    size="sm"
                    variant="outline"
                    className="w-24"
                    onClick={() => onEditAction(account)}
                >
                    Edit
                </Button>
            )}
            {account.statusUrl && (
                <Button
                    size="sm"
                    className="w-24"
                    variant={
                        account.status === 'active' ? 'destructive' : 'default'
                    }
                    onClick={() => onStatusAction(account)}
                >
                    {account.status === 'pending'
                        ? 'Review'
                        : account.status === 'rejected'
                          ? 'Reconsider'
                          : account.status === 'active'
                            ? 'Deactivate'
                            : 'Activate'}
                </Button>
            )}
        </div>
    );
}

export default function AccountTable({
    accounts,
    onViewAction,
    onStatusAction,
    onEditAction,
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
                                        onViewAction={onViewAction}
                                        onStatusAction={onStatusAction}
                                        onEditAction={onEditAction}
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
                                onViewAction={onViewAction}
                                onStatusAction={onStatusAction}
                                onEditAction={onEditAction}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </>
    );
}
