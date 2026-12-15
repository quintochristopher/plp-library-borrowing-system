import { Head } from '@inertiajs/react';
import AccountEditForm from '@/components/admin/accounts/account-edit-form';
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

export default function AccountEdit({ account, updateUrl }: AccountEditProps) {
    return (
        <>
            <Head title={`Edit account: ${account.name}`} />
            <div className="mx-auto max-w-2xl space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Account information</CardTitle>
                        <CardDescription>
                            Update the name, email address, or role.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <AccountEditForm
                            account={account}
                            actionUrl={updateUrl}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

AccountEdit.layout = ({ account }: AccountEditProps) => ({
    headerHeading: {
        title: 'Edit account',
        description: account.name,
    },
});
