import AccountEditForm from '@/components/admin/accounts/account-edit-form';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { AccountDetail, AccountListItem } from '@/types/account';

type AccountEditDialogProps = {
    account: AccountDetail | AccountListItem;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export default function AccountEditDialog({
    account,
    open,
    onOpenChange,
}: AccountEditDialogProps) {
    if (!account.updateUrl) {
        return null;
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Edit account</DialogTitle>
                    <DialogDescription>
                        Update the name, email address, or role.
                    </DialogDescription>
                </DialogHeader>
                <AccountEditForm
                    account={account as AccountDetail}
                    actionUrl={account.updateUrl}
                    onSuccess={() => onOpenChange(false)}
                    onCancel={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    );
}
