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
    const availableCount = request?.available_copies?.length;
    const noCopiesAvailable = isApprove && availableCount === 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className={
                    isApprove
                        ? 'max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-md'
                        : undefined
                }
            >
                <DialogHeader>
                    <DialogTitle
                        className={
                            isApprove
                                ? 'pr-6 text-left leading-snug'
                                : undefined
                        }
                    >
                        {isApprove
                            ? 'Approve borrowing request'
                            : 'Reject borrowing request'}
                    </DialogTitle>
                    {!isApprove && (
                        <DialogDescription>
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
                        </DialogDescription>
                    )}
                </DialogHeader>
                {isApprove && (
                    <>
                        <dl className="divide-y border-y text-sm">
                            <div className="space-y-1 py-3">
                                <dt className="text-muted-foreground">Book</dt>
                                <dd className="font-semibold wrap-anywhere">
                                    {request?.book.title}
                                </dd>
                            </div>
                            <div className="space-y-1 py-3">
                                <dt className="text-muted-foreground">
                                    Borrower
                                </dt>
                                <dd className="font-semibold wrap-anywhere">
                                    {request?.borrower.name}
                                </dd>
                            </div>
                        </dl>
                        <DialogDescription className="leading-relaxed">
                            Approval reserves a copy for pickup.
                        </DialogDescription>
                    </>
                )}
                {isApprove && availableCount !== undefined && (
                    <div
                        className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
                            availableCount === 0
                                ? 'border-destructive/30 bg-destructive/10 text-destructive'
                                : availableCount === 1
                                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        }`}
                    >
                        <span
                            className={`size-2 rounded-full ${
                                availableCount === 0
                                    ? 'bg-destructive'
                                    : availableCount === 1
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'
                            }`}
                            aria-hidden="true"
                        />
                        {availableCount === 0
                            ? '0 copies available'
                            : availableCount === 1
                              ? '1 copy left (last available copy)'
                              : `${availableCount} copies available`}
                    </div>
                )}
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

                        disabled={
                            processing ||
                            !request ||
                            !action ||
                            noCopiesAvailable
                        }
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
