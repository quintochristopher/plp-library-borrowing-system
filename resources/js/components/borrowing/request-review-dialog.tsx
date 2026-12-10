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
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
};

// PLBS Phase 3.4 (F19): Confirmation dialog for librarian approve/reject actions.
// Intentionally omits a rejection-reason field because the current schema has no reason column.
export function RequestReviewDialog({
    request,
    action,
    open,
    processing = false,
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
                                ? Approving marks the request ready for counter release; it does not reserve a copy.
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
