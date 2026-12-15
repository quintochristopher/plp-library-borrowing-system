import { Link, useForm } from '@inertiajs/react';
import { BookCover } from '@/components/books/book-cover';
import { RequestStatusBadge } from '@/components/borrowing/request-status-badge';
import { TransactionStatusBadge } from '@/components/borrowing/transaction-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { BorrowingRequest } from '@/types/borrowing';

type BorrowRequestCardProps = {
    request: BorrowingRequest;
    bookHref?: string;
};

// PLBS Phase 3.4 (F18): Borrower-facing request summary card for mobile and list views.
// Displays linked borrowing transaction and due date once the book is released.
export function BorrowRequestCard({
    request,
    bookHref,
}: BorrowRequestCardProps) {
    const targetHref = bookHref ?? `/books/${request.book.id}`;
    const cancellation = useForm<{ request?: string }>({});

    return (
        <Card className="py-4">
            <CardContent className="flex gap-4 px-4">
                <div className="w-16 shrink-0 sm:w-20">
                    <BookCover
                        title={request.book.title}
                        coverUrl={request.book.cover_url}
                        className="rounded-md shadow-sm"
                    />
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                            {request.book.is_archived ? (
                                <p className="font-semibold">
                                    {request.book.title}
                                </p>
                            ) : (
                                <Link
                                    href={targetHref}
                                    className="font-semibold hover:text-primary hover:underline focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    {request.book.title}
                                </Link>
                            )}
                            <p className="text-sm text-muted-foreground">
                                {request.book.author}
                            </p>
                        </div>
                        <RequestStatusBadge status={request.request_status} />
                    </div>

                    <dl className="grid gap-2 border-t border-border pt-3 text-xs sm:grid-cols-2">
                        <div>
                            <dt className="text-muted-foreground">
                                Requested on
                            </dt>
                            <dd className="font-medium text-foreground">
                                {request.request_date}
                            </dd>
                        </div>
                        {request.reviewed_at && (
                            <div>
                                <dt className="text-muted-foreground">
                                    Reviewed on
                                </dt>
                                <dd className="font-medium text-foreground">
                                    {request.reviewed_at}
                                    {request.reviewed_by
                                        ? ` by ${request.reviewed_by.name}`
                                        : ''}
                                </dd>
                            </div>
                        )}
                    </dl>

                    {request.request_status === 'approved' &&
                        request.pickup_deadline && (
                            <p className="text-sm">
                                Pick up by {request.pickup_deadline}.
                            </p>
                        )}
                    {request.rejection_reason && (
                        <p className="text-sm">
                            Reason for rejection: {request.rejection_reason}
                        </p>
                    )}
                    {request.cancel_url && (
                        <div className="space-y-2">
                            {cancellation.errors.request && (
                                <p
                                    role="alert"
                                    className="text-sm text-destructive"
                                >
                                    {cancellation.errors.request}
                                </p>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={cancellation.processing}
                                onClick={() =>
                                    request.cancel_url &&
                                    cancellation.patch(request.cancel_url, {
                                        preserveScroll: true,
                                    })
                                }
                            >
                                Cancel request
                            </Button>
                        </div>
                    )}

                    {request.transaction && (
                        <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-foreground">
                                    Released Copy (
                                    {request.transaction.copy.accession_number})
                                </span>
                                <TransactionStatusBadge
                                    status={
                                        request.transaction.transaction_status
                                    }
                                />
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2">
                                <div>
                                    <span className="text-muted-foreground">
                                        Borrowed:{' '}
                                    </span>
                                    <span className="font-medium">
                                        {request.transaction.borrow_date}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">
                                        Due date:{' '}
                                    </span>
                                    <span className="font-medium">
                                        {request.transaction.due_date}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
