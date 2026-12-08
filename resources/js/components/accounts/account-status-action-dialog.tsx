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
import type { AccountStatus } from '@/types/account';

type AccountStatusActionDialogProps = {
    account: {
        id: number;
        name: string;
        status: AccountStatus;
    };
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
    // Submit the new state only after the administrator confirms the action.
    const nextStatus: AccountStatus =
        account.status === 'active' ? 'inactive' : 'active';
    const action = nextStatus === 'active' ? 'Activate' : 'Deactivate';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{action} account?</DialogTitle>
                    <DialogDescription>
                        {nextStatus === 'active'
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
                                    title={`Unable to ${action.toLowerCase()} this account.`}
                                />
                            </div>
                            <input
                                type="hidden"
                                name="status"
                                value={nextStatus}
                            />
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
                                    {processing ? 'Saving…' : action}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
