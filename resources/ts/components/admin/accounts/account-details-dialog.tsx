import AccountStatusBadge from '@/components/accounts/account-status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { accountRoleLabels, type AccountListItem } from '@/types/account';

type AccountDetailsDialogProps = {
    account: AccountListItem;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

function formatCreatedDate(value: string) {
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
}

export default function AccountDetailsDialog({
    account,
    open,
    onOpenChange,
}: AccountDetailsDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Account details</DialogTitle>
                    <DialogDescription>
                        Account information for {account.name}.
                    </DialogDescription>
                </DialogHeader>
                <dl className="grid gap-4 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-2">
                    <div className="min-w-0 sm:col-span-2">
                        <dt className="font-medium text-muted-foreground">
                            Email
                        </dt>
                        <dd className="mt-1 leading-5 font-medium break-all">
                            {account.email}
                        </dd>
                    </div>
                    <div>
                        <dt className="font-medium text-muted-foreground">
                            Role
                        </dt>
                        <dd className="mt-1 leading-5 font-medium">
                            {accountRoleLabels[account.role]}
                        </dd>
                    </div>
                    <div>
                        <dt className="font-medium text-muted-foreground">
                            Status
                        </dt>
                        <dd className="mt-1 flex h-6 items-center">
                            <AccountStatusBadge
                                status={account.status}
                                className="text-sm"
                            />
                        </dd>
                    </div>
                    {account.student_id && (
                        <div>
                            <dt className="font-medium text-muted-foreground">
                                Student ID
                            </dt>
                            <dd className="mt-1 leading-5 font-medium">
                                {account.student_id}
                            </dd>
                        </div>
                    )}
                    <div>
                        <dt className="font-medium text-muted-foreground">
                            Created
                        </dt>
                        <dd className="mt-1 leading-5 font-medium">
                            {formatCreatedDate(account.created_at)}
                        </dd>
                    </div>
                    {account.rejection_reason && (
                        <div className="sm:col-span-2">
                            <dt className="font-medium text-muted-foreground">
                                Rejection reason
                            </dt>
                            <dd className="mt-1 leading-5 font-medium">
                                {account.rejection_reason}
                            </dd>
                        </div>
                    )}
                </dl>
                <DialogFooter>
                    <Button type="button" onClick={() => onOpenChange(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
