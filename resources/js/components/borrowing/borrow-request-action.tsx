import { router, usePage } from '@inertiajs/react';
import { BookPlus, Download, Info } from 'lucide-react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { BookCover } from '@/components/books/book-cover';
import { RequestStatusBadge } from '@/components/borrowing/request-status-badge';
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
import type { BookBorrowingState } from '@/types/borrowing';

type BorrowRequestActionProps = {
    book: Book;
    borrowingState?: BookBorrowingState;
    submitUrl?: string;
};

function formatFileSize(bytes?: number | null): string | null {
    if (!bytes || bytes <= 0) return null;

    const units = ['B', 'KB', 'MB', 'GB'];
    let value = bytes;
    let unitIndex = 0;

    while (value >= 1024 && unitIndex < units.length - 1) {
        value /= 1024;
        unitIndex++;
    }

    return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

// PLBS Phase 3.4 (F17): Book-detail actions for requesting a physical copy
// (with confirmation summary modal) and downloading the digital PDF when available.
export function BorrowRequestAction({
    book,
    borrowingState,
    submitUrl,
}: BorrowRequestActionProps) {
    const { auth } = usePage().props;
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [downloadOpen, setDownloadOpen] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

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
            book.digital_file?.download_url,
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

                <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="h-11 px-6"
                    disabled={!hasDigitalCopy}
                    onClick={() => setDownloadOpen(true)}
                >
                    <Download className="size-4" aria-hidden="true" />
                    Download PDF
                </Button>
            </div>

            <div className="space-y-1 text-sm text-muted-foreground">
                {hasActiveRequest && borrowingState?.activeRequestStatus ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <span>You already have an active request:</span>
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

                {!hasDigitalCopy && (
                    <p className="text-xs text-muted-foreground/80">
                        Digital PDF is not available for this title.
                    </p>
                )}
            </div>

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
                        {/* Book Summary */}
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

                        {/* Request Details */}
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
                                <dt className="text-muted-foreground">
                                    Loan period
                                </dt>
                                <dd className="font-medium text-foreground">
                                    7 days from release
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

            {/* Confirm PDF Download Modal */}
            <Dialog open={downloadOpen} onOpenChange={setDownloadOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Confirm PDF Download</DialogTitle>
                        <DialogDescription>
                            Review the digital copy details below before
                            downloading.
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
                            <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                <dt className="text-muted-foreground">
                                    Format
                                </dt>
                                <dd className="font-medium text-foreground">
                                    Digital PDF
                                </dd>
                            </div>
                            {book.digital_file?.original_name && (
                                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                    <dt className="shrink-0 text-muted-foreground">
                                        File name
                                    </dt>
                                    <dd className="truncate font-medium text-foreground">
                                        {book.digital_file.original_name}
                                    </dd>
                                </div>
                            )}
                            {formatFileSize(book.digital_file?.file_size) && (
                                <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
                                    <dt className="text-muted-foreground">
                                        File size
                                    </dt>
                                    <dd className="font-medium text-foreground">
                                        {formatFileSize(
                                            book.digital_file?.file_size,
                                        )}
                                    </dd>
                                </div>
                            )}
                        </dl>

                        <div className="flex items-start gap-2.5 rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
                            <Info
                                className="mt-0.5 size-4 shrink-0 text-primary"
                                aria-hidden="true"
                            />
                            <p>
                                This digital copy is provided for personal
                                academic use through the university library.
                            </p>
                        </div>
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-10"
                            >
                                Cancel
                            </Button>
                        </DialogClose>
                        {hasDigitalCopy && book.digital_file?.download_url && (
                            <Button asChild className="h-10">
                                <a
                                    href={book.digital_file.download_url}
                                    download={book.digital_file.original_name}
                                    onClick={() => setDownloadOpen(false)}
                                >
                                    <Download
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Confirm download
                                </a>
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
