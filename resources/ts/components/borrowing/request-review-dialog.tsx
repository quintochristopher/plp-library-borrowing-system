import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import type { BorrowingRequest } from '@/types/borrowing';

type RequestReviewDialogProps = {
    request: BorrowingRequest | null;
    action: 'approve' | 'reject' | null;
    open: boolean;
    processing?: boolean;
    reason: string;
    error?: string | null;
    onReasonChange: (reason: string) => void;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
};

// PLBS Phase 3.4 (F19): Confirmation dialog for librarian approve/reject actions.
export function RequestReviewDialog({
    request,
    action,
    open,
    processing = false,
    reason,
    error,
    onReasonChange,
    onOpenChange,
    onConfirm,
}: RequestReviewDialogProps) {
    const isApprove = action === 'approve';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {isApprove
                            ? 'Approve borrowing request'
                            : 'Reject borrowing request'}
                    </DialogTitle>
                    <DialogDescription>
                        {isApprove ? (
                            <>
                                Approve{' '}
                                <span className="font-semibold text-foreground">
                                    {request?.borrower.name ?? 'this borrower'}
                                </span>
                                &apos;s request for{' '}
                                <span className="font-semibold text-foreground">
                                    {request?.book.title ?? 'this book'}
                                </span>
                                ? Approving reserves an available copy for
                                pickup.
                            </>
                        ) : (
                            <>
                                Reject{' '}
                                <span className="font-semibold text-foreground">
                                    {request?.borrower.name ?? 'this borrower'}
                                </span>
                                &apos;s request for{' '}
                                <span className="font-semibold text-foreground">
                                    {request?.book.title ?? 'this book'}
                                </span>
                                ?
                            </>
                        )}
                    </DialogDescription>
                </DialogHeader>
                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}
                {!isApprove && (
                    <label className="grid gap-1 text-sm font-medium">
                        Rejection reason (optional)
                        <textarea
                            value={reason}
                            maxLength={255}
                            onChange={(event) =>
                                onReasonChange(event.target.value)
                            }
                            className="rounded-md border bg-background p-2"
                            disabled={processing}
                        />
                    </label>
                )}
                <DialogFooter>
                    <DialogClose asChild>
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11"
                            disabled={processing}
                        >
                            Cancel
                        </Button>
                    </DialogClose>
                    <Button
                        type="button"
                        variant={isApprove ? 'default' : 'destructive'}
                        className="h-11"
                        disabled={processing || !request || !action}
                        onClick={onConfirm}
                    >
                        {processing && <Spinner />}
                        {isApprove ? 'Approve request' : 'Reject request'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
