import { Form } from '@inertiajs/react';
import { useRef } from 'react';
import FormErrorSummary from '@/components/forms/form-error-summary';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { AccountListItem } from '@/types/account';

type AccountStatusActionDialogProps = {
    account: AccountListItem;
    actionUrl: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export default function AccountStatusActionDialog({
    account,
    actionUrl,
    open,
    onOpenChange,
}: AccountStatusActionDialogProps) {
    const errorSummaryRef = useRef<HTMLDivElement>(null);
    const [nextStatus] = account.statusOptions;
    const reviewing = account.status === 'pending';
    const action = nextStatus === 'inactive' ? 'Deactivate' : 'Activate';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {reviewing
                            ? 'Review borrower registration'
                            : `${action} account?`}
                    </DialogTitle>
                    <DialogDescription>
                        {reviewing
                            ? `Review the registration for ${account.name}.`
                            : nextStatus === 'active'
                              ? `This will allow ${account.name} to use their account again.`
                              : `${account.name} will no longer be able to use their account.`}
                    </DialogDescription>
                </DialogHeader>
                <Form
                    action={actionUrl}
                    method="patch"
                    onError={() => errorSummaryRef.current?.focus()}
                    onSuccess={() => onOpenChange(false)}
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div
                                ref={errorSummaryRef}
                                tabIndex={-1}
                                className="outline-none"
                            >
                                <FormErrorSummary
                                    errors={errors}
                                    title="Unable to update account status."
                                />
                            </div>
                            {reviewing ? (
                                <>
                                    <label className="grid gap-1">
                                        Decision
                                        <select
                                            name="status"
                                            defaultValue=""
                                            required
                                            className="rounded-md border bg-background p-2"
                                        >
                                            <option value="" disabled>
                                                Select a decision
                                            </option>
                                            <option value="active">
                                                Approve
                                            </option>
                                            <option value="rejected">
                                                Reject
                                            </option>
                                        </select>
                                    </label>
                                    <label className="grid gap-1">
                                        Rejection reason (optional)
                                        <textarea
                                            name="rejection_reason"
                                            maxLength={255}
                                            className="rounded-md border bg-background p-2"
                                        />
                                    </label>
                                </>
                            ) : (
                                <input
                                    type="hidden"
                                    name="status"
                                    value={nextStatus}
                                />
                            )}
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onOpenChange(false)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    variant={
                                        nextStatus === 'inactive'
                                            ? 'destructive'
                                            : 'default'
                                    }
                                    disabled={processing}
                                >
                                    {processing
                                        ? 'Saving…'
                                        : reviewing
                                          ? 'Save decision'
                                          : action}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
