import { Head } from '@inertiajs/react';
import { useState } from 'react';
import AccountRoleBadge from '@/components/accounts/account-role-badge';
import AccountStatusActionDialog from '@/components/accounts/account-status-action-dialog';
import AccountStatusBadge from '@/components/accounts/account-status-badge';
import AccountEditDialog from '@/components/admin/accounts/account-edit-dialog';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
} from '@/components/ui/card';
import type { AccountDetail } from '@/types/account';

type AccountShowProps = {
    account: AccountDetail;
    indexUrl: string;
    errorMessage?: string;
};

export default function AccountShow({
    account,
    errorMessage,
}: AccountShowProps) {
    const [statusDialogOpen, setStatusDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const createdAt = new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    }).format(new Date(account.created_at));

    return (
        <>
            <Head title={`Account: ${account.name}`} />
            <div className="mx-auto max-w-3xl space-y-6">
                {(account.editUrl || account.statusUrl) && (
                    <div className="flex flex-wrap justify-end gap-2">
                        {account.editUrl && (
                            <Button
                                variant="outline"
                                className="w-32"
                                onClick={() => setEditDialogOpen(true)}
                            >
                                Edit account
                            </Button>
                        )}
                        {account.statusUrl && (
                            <Button
                                className="w-32"
                                variant={
                                    account.status === 'active'
                                        ? 'destructive'
                                        : 'default'
                                }
                                onClick={() => setStatusDialogOpen(true)}
                            >
                                {account.status === 'pending'
                                    ? 'Review registration'
                                    : account.status === 'rejected'
                                      ? 'Reverse rejection'
                                      : account.status === 'active'
                                        ? 'Deactivate account'
                                        : 'Activate account'}
                            </Button>
                        )}
                    </div>
                )}

                {errorMessage && (
                    <p role="alert" className="text-sm text-destructive">
                        {errorMessage}
                    </p>
                )}

                <Card>
                    <CardHeader>
                        <CardDescription>{account.email}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <dl className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <dt className="text-sm text-muted-foreground">
                                    Role
                                </dt>
                                <dd className="mt-1">
                                    <AccountRoleBadge role={account.role} />
                                </dd>
                            </div>
                            <div>
                                <dt className="text-sm text-muted-foreground">
                                    Account status
                                </dt>
                                <dd className="mt-1">
                                    <AccountStatusBadge
                                        status={account.status}
                                    />
                                </dd>
                            </div>
                            {account.student_id && (
                                <div>
                                    <dt className="text-sm text-muted-foreground">
                                        Student ID
                                    </dt>
                                    <dd>{account.student_id}</dd>
                                </div>
                            )}
                            {account.rejection_reason && (
                                <div>
                                    <dt className="text-sm text-muted-foreground">
                                        Rejection reason
                                    </dt>
                                    <dd>{account.rejection_reason}</dd>
                                </div>
                            )}
                            <div>
                                <dt className="text-sm text-muted-foreground">
                                    Created
                                </dt>
                                <dd className="mt-1">
                                    <time dateTime={account.created_at}>
                                        {createdAt}
                                    </time>
                                </dd>
                            </div>
                        </dl>
                    </CardContent>
                </Card>
            </div>

            {account.statusUrl && (
                <AccountStatusActionDialog
                    account={account}
                    actionUrl={account.statusUrl}
                    open={statusDialogOpen}
                    onOpenChange={setStatusDialogOpen}
                />
            )}
            {account.editUrl && (
                <AccountEditDialog
                    account={account}
                    open={editDialogOpen}
                    onOpenChange={setEditDialogOpen}
                />
            )}
        </>
    );
}

AccountShow.layout = ({ account }: AccountShowProps) => ({
    headerHeading: {
        title: 'Account details',
        description: account.name,
    },
});
