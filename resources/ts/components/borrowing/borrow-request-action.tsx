import { Link, router, usePage } from '@inertiajs/react';
import { BookPlus, Clock, Eye, FileText, Info } from 'lucide-react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { BookCover } from '@/components/books/book-cover';
import { BookPdfViewerDialog } from '@/components/books/book-pdf-viewer-dialog';
import { RequestStatusBadge } from '@/components/borrowing/request-status-badge';
import { Badge } from '@/components/ui/badge';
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
import type { Book } from '@/types/book';
import type {
    BookBorrowingState,
    BookDigitalBorrowingState,
} from '@/types/borrowing';

type BorrowRequestActionProps = {
    book: Book;
    borrowingState?: BookBorrowingState;
    digitalBorrowingState?: BookDigitalBorrowingState;
    submitUrl?: string;
};

// Book-detail actions for requesting a physical copy and requesting/viewing
// a digital PDF through staff-approved digital borrowing.
export function BorrowRequestAction({
    book,
    borrowingState,
    digitalBorrowingState,
    submitUrl,
}: BorrowRequestActionProps) {
    const { auth } = usePage().props;
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [digitalConfirmOpen, setDigitalConfirmOpen] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [digitalProcessing, setDigitalProcessing] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);
    const [digitalErrors, setDigitalErrors] = useState<string[]>([]);

    const isPhysicalUnavailable =
        book.is_archived || book.availability_status !== 'available';
    const hasActiveRequest = Boolean(borrowingState?.hasActiveRequest);
    const canRequestPhysical =
        Boolean(borrowingState?.canRequest) &&
        !isPhysicalUnavailable &&
        !hasActiveRequest;

    const hasDigitalCopy = Boolean(
        !book.is_archived &&
        book.has_digital_copy &&
        book.digital_file?.preview_url,
    );

    const latestDigital = digitalBorrowingState?.latestRequest ?? null;
    const canViewDigitalNow = Boolean(
        hasDigitalCopy &&
        (digitalBorrowingState?.canViewDirectly ||
            digitalBorrowingState?.hasActiveAccess),
    );
    const hasPendingDigitalRequest =
        hasDigitalCopy && latestDigital?.status === 'pending';
    const canRequestDigital = Boolean(
        hasDigitalCopy &&
        digitalBorrowingState?.canRequest &&
        !canViewDigitalNow &&
        !hasPendingDigitalRequest,
    );

    const handleOpenConfirm = () => {
        if (!canRequestPhysical || processing) return;
        setErrors([]);
        setConfirmOpen(true);
    };

    const handleConfirmRequest = () => {
        if (!canRequestPhysical || processing) return;

        setErrors([]);
        const targetUrl = submitUrl ?? `/books/${book.id}/borrow-requests`;

        router.post(
            targetUrl,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onSuccess: () => setConfirmOpen(false),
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

    const handleOpenDigitalConfirm = () => {
        if (!canRequestDigital || digitalProcessing) return;
        setDigitalErrors([]);
        setDigitalConfirmOpen(true);
    };

    const handleConfirmDigitalRequest = () => {
        if (!canRequestDigital || digitalProcessing) return;

        setDigitalErrors([]);
        const targetUrl =
            digitalBorrowingState?.requestUrl ??
            `/books/${book.id}/digital-borrow-requests`;

        router.post(
            targetUrl,
            {},
            {
                preserveScroll: true,
                onStart: () => setDigitalProcessing(true),
                onSuccess: () => setDigitalConfirmOpen(false),
                onFinish: () => setDigitalProcessing(false),
                onError: (serverErrors) => {
                    const messages = Object.values(serverErrors).filter(
                        (msg): msg is string => Boolean(msg),
                    );
                    setDigitalErrors(
                        messages.length > 0
                            ? messages
                            : ['Unable to submit digital borrowing request.'],
                    );
                },
            },
        );
    };

    const handleCancelPendingDigital = () => {
        if (!latestDigital?.cancel_url || digitalProcessing) return;

        router.patch(
            latestDigital.cancel_url,
            {},
            {
                preserveScroll: true,
                onStart: () => setDigitalProcessing(true),
                onFinish: () => setDigitalProcessing(false),
            },
        );
    };

    return (
        <div className="space-y-4 border-t border-border pt-6">
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    type="button"
                    size="lg"
                    className="h-11 px-6"
                    disabled={!canRequestPhysical || processing}
                    onClick={handleOpenConfirm}
                >
                    <BookPlus className="size-4" aria-hidden="true" />
                    Request physical copy
                </Button>

                {canViewDigitalNow ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        className="h-11 px-6"
                        onClick={() => setViewerOpen(true)}
                    >
                        <Eye className="size-4" aria-hidden="true" />
                        View PDF
                    </Button>
                ) : hasPendingDigitalRequest ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        className="h-11 px-6"
                        disabled
                    >
                        <Clock className="size-4" aria-hidden="true" />
                        Digital request pending
                    </Button>
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        className="h-11 px-6"
                        disabled={!canRequestDigital || digitalProcessing}
                        onClick={handleOpenDigitalConfirm}
                    >
                        <FileText className="size-4" aria-hidden="true" />
                        Request digital access
                    </Button>
                )}
            </div>

            <div className="space-y-1.5 text-sm text-muted-foreground">
                {hasActiveRequest && borrowingState?.activeRequestStatus ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <span>
                            You already have an active physical request:
                        </span>
                        <RequestStatusBadge
                            status={borrowingState.activeRequestStatus}
                        />
                    </div>
                ) : isPhysicalUnavailable ? (
                    <p>
                        No physical copies are currently available to request.
                    </p>
                ) : !borrowingState?.canRequest ? (
                    <p>
                        {borrowingState?.reason ||
                            'Sign in with a borrower account to request a physical copy.'}
                    </p>
                ) : (
                    <p>
                        Submit a physical borrowing request for staff review. An
                        approved request reserves a copy for pickup.
                    </p>
                )}

                {!hasDigitalCopy ? (
                    <p className="text-xs text-muted-foreground/80">
                        Digital PDF is not available for this title.
                    </p>
                ) : digitalBorrowingState?.hasActiveAccess &&
                  !digitalBorrowingState.canViewDirectly &&
                  latestDigital?.expires_at_formatted ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge
                            variant="secondary"
                            className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        >
                            Digital access active
                        </Badge>
                        <span>
                            View-only PDF access expires on{' '}
                            <strong className="font-medium text-foreground">
                                {latestDigital.expires_at_formatted}
                            </strong>
                            .
                        </span>
                    </div>
                ) : hasPendingDigitalRequest ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge
                            variant="secondary"
                            className="bg-amber-500/10 text-amber-700 dark:text-amber-300"
                        >
                            Pending staff approval
                        </Badge>
                        <span>
                            Your digital borrowing request is awaiting staff
                            review.
                        </span>
                        {latestDigital?.cancel_url && (
                            <button
                                type="button"
                                disabled={digitalProcessing}
                                onClick={handleCancelPendingDigital}
                                className="font-medium text-destructive hover:underline disabled:opacity-50"
                            >
                                Cancel request
                            </button>
                        )}
                    </div>
                ) : latestDigital?.status === 'expired' ? (
                    <p className="text-xs text-muted-foreground">
                        Your previous digital viewing access expired
                        {latestDigital.expires_at_formatted
                            ? ` on ${latestDigital.expires_at_formatted}`
                            : ''}
                        . You may submit a new digital request.
                    </p>
                ) : latestDigital?.status === 'rejected' ? (
                    <p className="text-xs text-muted-foreground">
                        Your previous digital request was declined
                        {latestDigital.rejection_reason
                            ? `: "${latestDigital.rejection_reason}"`
                            : ''}
                        . You may submit a new request or check{' '}
                        <Link
                            href="/borrower/requests?tab=digital"
                            className="font-medium text-primary hover:underline"
                        >
                            My Requests
                        </Link>
                        .
                    </p>
                ) : digitalBorrowingState?.canRequest ? (
                    <p className="text-xs text-muted-foreground">
                        Digital PDFs are view-only and require staff approval
                        for timed viewing access.
                    </p>
                ) : null}
            </div>

            {/* Physical Borrowing Confirmation Dialog */}
            <Dialog
                open={confirmOpen}
                onOpenChange={(open) => {
                    if (!processing) {
                        setConfirmOpen(open);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Confirm Borrowing Request</DialogTitle>
                        <DialogDescription>
                            Review the request summary below before submitting
                            to the library.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="flex items-center gap-3.5 rounded-xl border border-border/80 bg-muted/40 p-3">
                            <div className="w-14 shrink-0">
                                <BookCover
                                    title={book.title}
                                    coverUrl={book.cover_url}
                                    className="rounded-md"
                                />
                            </div>
                            <div className="min-w-0 space-y-0.5">
                                <p className="line-clamp-2 text-sm font-semibold text-foreground">
                                    {book.title}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                    by {book.author}
                                </p>
                                {book.category && (
                                    <p className="text-xs text-muted-foreground">
                                        {book.category.name}
                                    </p>
                                )}
                            </div>
                        </div>

                        <dl className="divide-y divide-border rounded-xl border border-border/80 text-sm">
                            {auth?.user?.name && (
                                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                    <dt className="text-muted-foreground">
                                        Borrower
                                    </dt>
                                    <dd className="font-medium text-foreground">
                                        {auth.user.name}
                                    </dd>
                                </div>
                            )}
                            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                <dt className="text-muted-foreground">
                                    Format
                                </dt>
                                <dd className="font-medium text-foreground">
                                    Physical copy
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                <dt className="shrink-0 whitespace-nowrap text-muted-foreground">
                                    Loan period
                                </dt>
                                <dd className="min-w-0 text-right font-medium text-foreground">
                                    Set by the library when the book is released
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                <dt className="text-muted-foreground">
                                    Pickup window
                                </dt>
                                <dd className="font-medium text-foreground">
                                    3 days after approval
                                </dd>
                            </div>
                        </dl>

                        <div className="flex items-start gap-2.5 rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
                            <Info
                                className="mt-0.5 size-4 shrink-0 text-primary"
                                aria-hidden="true"
                            />
                            <p>
                                A librarian will review your request. Once
                                approved, a copy will be reserved for you to
                                claim at the circulation desk.
                            </p>
                        </div>

                        {errors.length > 0 && (
                            <AlertError
                                title="Request could not be submitted"
                                errors={errors}
                            />
                        )}
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-10"
                                disabled={processing}
                            >
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            type="button"
                            className="h-10"
                            disabled={!canRequestPhysical || processing}
                            onClick={handleConfirmRequest}
                        >
                            {processing && <Spinner />}
                            Confirm request
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Digital Borrowing Confirmation Dialog */}
            <Dialog
                open={digitalConfirmOpen}
                onOpenChange={(open) => {
                    if (!digitalProcessing) {
                        setDigitalConfirmOpen(open);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Request Digital Borrowing</DialogTitle>
                        <DialogDescription>
                            Submit a request to view this book&apos;s digital
                            PDF online for a limited borrowing period.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="flex items-center gap-3.5 rounded-xl border border-border/80 bg-muted/40 p-3">
                            <div className="w-14 shrink-0">
                                <BookCover
                                    title={book.title}
                                    coverUrl={book.cover_url}
                                    className="rounded-md"
                                />
                            </div>
                            <div className="min-w-0 space-y-0.5">
                                <p className="line-clamp-2 text-sm font-semibold text-foreground">
                                    {book.title}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                    by {book.author}
                                </p>
                                {book.digital_file?.original_name && (
                                    <p className="truncate text-xs text-muted-foreground">
                                        {book.digital_file.original_name}
                                    </p>
                                )}
                            </div>
                        </div>

                        <dl className="divide-y divide-border rounded-xl border border-border/80 text-sm">
                            {auth?.user?.name && (
                                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                    <dt className="text-muted-foreground">
                                        Borrower
                                    </dt>
                                    <dd className="font-medium text-foreground">
                                        {auth.user.name}
                                    </dd>
                                </div>
                            )}
                            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                <dt className="text-muted-foreground">
                                    Access mode
                                </dt>
                                <dd className="font-medium text-foreground">
                                    In-app PDF viewing (no downloads)
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                <dt className="text-muted-foreground">
                                    Approval
                                </dt>
                                <dd className="font-medium text-foreground">
                                    Staff review required
                                </dd>
                            </div>
                        </dl>

                        <div className="flex items-start gap-2.5 rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
                            <Info
                                className="mt-0.5 size-4 shrink-0 text-primary"
                                aria-hidden="true"
                            />
                            <p>
                                Once approved by library staff, you will be able
                                to read the PDF inside the library viewer for
                                the granted duration.
                            </p>
                        </div>

                        {digitalErrors.length > 0 && (
                            <AlertError
                                title="Digital request could not be submitted"
                                errors={digitalErrors}
                            />
                        )}
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-10"
                                disabled={digitalProcessing}
                            >
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            type="button"
                            className="h-10"
                            disabled={!canRequestDigital || digitalProcessing}
                            onClick={handleConfirmDigitalRequest}
                        >
                            {digitalProcessing && <Spinner />}
                            Submit digital request
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* In-App View-Only PDF Viewer Modal */}
            {canViewDigitalNow && (
                <BookPdfViewerDialog
                    book={book}
                    open={viewerOpen}
                    onOpenChange={setViewerOpen}
                    expiresAtFormatted={
                        !digitalBorrowingState?.canViewDirectly
                            ? latestDigital?.expires_at_formatted
                            : null
                    }
                />
            )}
        </div>
    );
}
