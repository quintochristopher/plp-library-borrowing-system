import { router } from '@inertiajs/react';
import { BookPlus } from 'lucide-react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { RequestStatusBadge } from '@/components/borrowing/request-status-badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { Book } from '@/types/book';
import type { BookBorrowingState } from '@/types/borrowing';

type BorrowRequestActionProps = {
    book: Book;
    borrowingState?: BookBorrowingState;
    submitUrl?: string;
};

// PLBS Phase 3.4 (F17): Book-detail action for submitting a physical borrowing request.
// Approval does not reserve a copy, and the server remains authoritative if availability changes.
export function BorrowRequestAction({
    book,
    borrowingState,
    submitUrl,
}: BorrowRequestActionProps) {
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

    const isUnavailable =
        book.is_archived || book.availability_status !== 'available';
    const hasActiveRequest = Boolean(borrowingState?.hasActiveRequest);
    const canRequest = Boolean(borrowingState?.canRequest) && !isUnavailable && !hasActiveRequest;

    const handleRequest = () => {
        if (!canRequest || processing) return;

        setErrors([]);
        const targetUrl = submitUrl ?? `/books/${book.id}/borrow-requests`;

        router.post(
            targetUrl,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onError: (serverErrors) => {
                    const messages = Object.values(serverErrors).filter(
                        (msg): msg is string => Boolean(msg),
                    );
                    setErrors(
                        messages.length > 0
                            ? messages
                            : ['Unable to submit borrowing request.'],
                    );
                },
            },
        );
    };

    return (
        <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                    <h2 className="text-sm font-semibold">
                        Physical Borrowing
                    </h2>
                    {hasActiveRequest && borrowingState?.activeRequestStatus ? (
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <span>You already have an active request:</span>
                            <RequestStatusBadge
                                status={borrowingState.activeRequestStatus}
                            />
                        </div>
                    ) : isUnavailable ? (
                        <p className="text-sm text-muted-foreground">
                            No physical copies are currently available to request.
                        </p>
                    ) : !borrowingState?.canRequest ? (
                        <p className="text-sm text-muted-foreground">
                            {borrowingState?.reason ||
                                'Sign in with a borrower account to request a physical copy.'}
                        </p>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            Submit a request for librarian review. Approval does not hold a copy until counter release.
                        </p>
                    )}
                </div>

                <Button
                    type="button"
                    className="h-11"
                    disabled={!canRequest || processing}
                    onClick={handleRequest}
                >
                    {processing ? (
                        <Spinner />
                    ) : (
                        <BookPlus className="size-4" aria-hidden="true" />
                    )}
                    Request physical copy
                </Button>
            </div>

            {errors.length > 0 && (
                <AlertError
                    title="Request could not be submitted"
                    errors={errors}
                />
            )}
        </div>
    );
}
