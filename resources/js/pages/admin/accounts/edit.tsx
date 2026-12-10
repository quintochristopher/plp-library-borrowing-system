import { Head, Link } from '@inertiajs/react';
import AccountEditForm from '@/components/admin/accounts/account-edit-form';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { AccountDetail } from '@/types/account';

type AccountEditProps = {
    account: AccountDetail;
    updateUrl: string;
};

export default function AccountEdit({
    account,
    updateUrl,
}: AccountEditProps) {
    return (
        <>
            <Head title={`Edit account: ${account.name}`} />
            <div className="mx-auto max-w-2xl space-y-6">
                <div>
                    <Button asChild variant="ghost" className="-ml-3">
                        <Link href={account.showUrl}>
                            Back to account
                        </Link>
                    </Button>
                    <h1 className="mt-2 text-2xl font-semibold">
                        Edit account
                    </h1>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Account information</CardTitle>
                        <CardDescription>
                            Update the name, email address, or role.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <AccountEditForm account={account} actionUrl={updateUrl} />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
