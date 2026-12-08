import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import AccountRoleBadge from '@/components/accounts/account-role-badge';
import AccountStatusActionDialog from '@/components/accounts/account-status-action-dialog';
import AccountStatusBadge from '@/components/accounts/account-status-badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { AccountDetail } from '@/types/account';

type AccountShowProps = {
    account: AccountDetail;
    statusActionUrl: string;
    // These flags control visibility only; the server must enforce permissions.
    canUpdate: boolean;
    canChangeStatus: boolean;
    errorMessage?: string;
};

export default function AccountShow({
    account,
    statusActionUrl,
    canUpdate,
    canChangeStatus,
    errorMessage,
}: AccountShowProps) {
    const [statusDialogOpen, setStatusDialogOpen] = useState(false);

    return (
        <>
            <Head title={`Account: ${account.name}`} />
            <div className="mx-auto max-w-3xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold">
                            Account details
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            View account information and available actions.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {canUpdate && (
                            <Button asChild variant="outline">
                                <Link
                                    href={`/admin/accounts/${account.id}/edit`}
                                >
                                    Edit account
                                </Link>
                            </Button>
                        )}
                        {canChangeStatus && (
                            <Button
                                variant={
                                    account.status === 'active'
                                        ? 'destructive'
                                        : 'default'
                                }
                                onClick={() => setStatusDialogOpen(true)}
                            >
                                {account.status === 'active'
                                    ? 'Deactivate account'
                                    : 'Activate account'}
                            </Button>
                        )}
                    </div>
                </div>

                {errorMessage && (
                    <p role="alert" className="text-sm text-destructive">
                        {errorMessage}
                    </p>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>{account.name}</CardTitle>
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
                            <div>
                                <dt className="text-sm text-muted-foreground">
                                    Email verification
                                </dt>
                                <dd className="mt-1">
                                    {account.email_verified_at
                                        ? 'Verified'
                                        : 'Not verified'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-sm text-muted-foreground">
                                    Created
                                </dt>
                                <dd className="mt-1">
                                    <time dateTime={account.created_at}>
                                        {account.created_at}
                                    </time>
                                </dd>
                            </div>
                        </dl>
                    </CardContent>
                </Card>
            </div>

            {canChangeStatus && (
                <AccountStatusActionDialog
                    account={account}
                    actionUrl={statusActionUrl.replace(
                        ':account',
                        String(account.id),
                    )}
                    open={statusDialogOpen}
                    onOpenChange={setStatusDialogOpen}
                />
            )}
        </>
    );
}
