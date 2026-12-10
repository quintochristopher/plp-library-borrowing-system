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
    indexUrl: string;
    errorMessage?: string;
};

export default function AccountShow({
    account,
    indexUrl,
    errorMessage,
}: AccountShowProps) {
    const [statusDialogOpen, setStatusDialogOpen] = useState(false);

    return (
        <>
            <Head title={`Account: ${account.name}`} />
            <div className="mx-auto max-w-3xl space-y-6">
                <Button asChild variant="ghost">
                    <Link href={indexUrl}>Back to list</Link>
                </Button>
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
                        {account.editUrl && (
                            <Button asChild variant="outline">
                                <Link
                                    href={account.editUrl}
                                >
                                    Edit account
                                </Link>
                            </Button>
                        )}
                        {account.statusUrl && (
                            <Button
                                variant={
                                    account.status === 'active'
                                        ? 'destructive'
                                        : 'default'
                                }
                                onClick={() => setStatusDialogOpen(true)}
                            >
                                {account.status === 'pending'
                                    ? 'Review registration'
                                    : account.status === 'active'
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
                            {account.student_id && (
                                <div>
                                    <dt className="text-sm text-muted-foreground">Student ID</dt>
                                    <dd>{account.student_id}</dd>
                                </div>
                            )}
                            {account.rejection_reason && (
                                <div>
                                    <dt className="text-sm text-muted-foreground">Rejection reason</dt>
                                    <dd>{account.rejection_reason}</dd>
                                </div>
                            )}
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

            {account.statusUrl && (
                <AccountStatusActionDialog
                    account={account}
                    actionUrl={account.statusUrl}
                    open={statusDialogOpen}
                    onOpenChange={setStatusDialogOpen}
                />
            )}
        </>
    );
}
