import { Link, router } from '@inertiajs/react';
import { Check, CheckCircle2, Clock, Inbox, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import AlertError from '@/components/alert-error';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { DigitalBorrowingEffectiveStatus } from '@/types/borrowing';
import type {
    DigitalBorrowingRequestItem,
    DigitalRequestFilters,
    PaginatedDigitalBorrowingRequests,
} from '@/types/digital-analytics';

const DURATION_PRESETS = [1, 3, 7, 14];

function StatusBadge({ status }: { status: DigitalBorrowingEffectiveStatus }) {
    switch (status) {
        case 'pending':
            return (
                <Badge
                    variant="secondary"
                    className="gap-1 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                >
                    <Clock className="size-3" aria-hidden="true" />
                    Pending
                </Badge>
            );
        case 'approved':
            return (
                <Badge
                    variant="secondary"
                    className="gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                >
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    Active access
                </Badge>
            );
        case 'expired':
            return <Badge variant="outline">Expired</Badge>;
        case 'rejected':
            return <Badge variant="destructive">Rejected</Badge>;
        case 'cancelled':
            return <Badge variant="secondary">Cancelled</Badge>;
    }
}

type DigitalBorrowingRequestsPanelProps = {
    requests: PaginatedDigitalBorrowingRequests;
    filters: DigitalRequestFilters;
    loading: boolean;
    onFilterChange: (patch: Partial<DigitalRequestFilters>) => void;
};

export function DigitalBorrowingRequestsPanel({
    requests,
    filters,
    loading,
    onFilterChange,
}: DigitalBorrowingRequestsPanelProps) {
    const [searchInput, setSearchInput] = useState(filters.search);
    const [selectedRequest, setSelectedRequest] =
        useState<DigitalBorrowingRequestItem | null>(null);
    const [reviewAction, setReviewAction] = useState<
        'approve' | 'reject' | null
    >(null);
    const [durationDays, setDurationDays] = useState('3');
    const [rejectionReason, setRejectionReason] = useState('');
    const [processing, setProcessing] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);

    useEffect(() => {
        setSearchInput(filters.search);
    }, [filters.search]);

    const handleSearchSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        onFilterChange({ search: searchInput.trim() });
    };

    const handleClearSearch = () => {
        setSearchInput('');
        onFilterChange({ search: '' });
    };

    const openApproveDialog = (item: DigitalBorrowingRequestItem) => {
        setSelectedRequest(item);
        setReviewAction('approve');
        setDurationDays('3');
        setActionError(null);
    };

    const openRejectDialog = (item: DigitalBorrowingRequestItem) => {
        setSelectedRequest(item);
        setReviewAction('reject');
        setRejectionReason('');
        setActionError(null);
    };

    const closeDialog = () => {
        if (processing) return;
        setSelectedRequest(null);
        setReviewAction(null);
        setActionError(null);
    };

    const handleConfirmReview = () => {
        if (!selectedRequest || !reviewAction || processing) return;

        const endpoint =
            reviewAction === 'approve'
                ? selectedRequest.approve_url
                : selectedRequest.reject_url;

        if (!endpoint) return;

        setActionError(null);

        const payload =
            reviewAction === 'approve'
                ? {
                      duration_days:
                          durationDays === '' ? null : Number(durationDays),
                  }
                : { reason: rejectionReason.trim() || null };

        router.post(endpoint, payload, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => {
                setSelectedRequest(null);
                setReviewAction(null);
            },
            onError: (errors) => {
                const first = Object.values(errors).find(Boolean);
                setActionError(
                    first || 'Unable to update digital borrowing request.',
                );
            },
        });
    };

    return (
        <section
            aria-labelledby="digital-borrowing-requests-heading"
            aria-busy={loading}
            className="space-y-4"
        >
            <Card className="gap-4 py-4 shadow-none">
                <CardHeader className="flex-col gap-4 px-4">
                    <div>
                        <h2
                            id="digital-borrowing-requests-heading"
                            className="text-base font-semibold"
                        >
                            Digital Borrowing Requests
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Review borrower requests and grant time-limited
                            view-only PDF access. Administrators and librarians
                            can approve or reject digital requests.
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <form
                            onSubmit={handleSearchSubmit}
                            className="flex w-full items-center gap-1.5 sm:max-w-sm"
                        >
                            <div className="relative flex-1">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <Input
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) =>
                                        setSearchInput(e.target.value)
                                    }
                                    placeholder="Search borrower or book..."
                                    aria-label="Search digital borrowing requests"
                                    className="h-9 w-full pr-8 pl-8 text-xs"
                                />
                                {searchInput && (
                                    <button
                                        type="button"
                                        onClick={handleClearSearch}
                                        aria-label="Clear search"
                                        className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                )}
                            </div>
                            <Button
                                type="submit"
                                variant="outline"
                                size="sm"
                                disabled={loading}
                                className="h-9 shrink-0"
                            >
                                Search
                            </Button>
                        </form>

                        <div className="flex w-full flex-col gap-1.5 sm:w-48">
                            <Label
                                htmlFor="digital-request-status-filter"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Status
                            </Label>
                            <Select
                                value={filters.status}
                                onValueChange={(value) =>
                                    onFilterChange({ status: value })
                                }
                                disabled={loading || processing}
                            >
                                <SelectTrigger
                                    id="digital-request-status-filter"
                                    aria-label="Filter digital requests by status"
                                    className="h-9 w-full text-xs"
                                >
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pending">
                                        Pending
                                    </SelectItem>
                                    <SelectItem value="active">
                                        Active access
                                    </SelectItem>
                                    <SelectItem value="expired">
                                        Expired
                                    </SelectItem>
                                    <SelectItem value="approved">
                                        All approved
                                    </SelectItem>
                                    <SelectItem value="rejected">
                                        Rejected
                                    </SelectItem>
                                    <SelectItem value="cancelled">
                                        Cancelled
                                    </SelectItem>
                                    <SelectItem value="all">
                                        All statuses
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="space-y-4 px-4">
                    {loading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton key={index} className="h-12 w-full" />
                            ))}
                        </div>
                    ) : requests.data.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 py-12 text-center">
                            <Inbox
                                className="size-8 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <p className="text-sm font-medium text-foreground">
                                No digital borrowing requests found
                            </p>
                            <p className="max-w-sm text-xs text-muted-foreground">
                                Requests matching your current status and search
                                filter will appear here.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto rounded-lg border border-border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Book</TableHead>
                                            <TableHead>Borrower</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>
                                                Requested / Access Window
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Actions
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {requests.data.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="max-w-xs">
                                                    <Link
                                                        href={item.book.href}
                                                        className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                                                        title={item.book.title}
                                                    >
                                                        {item.book.title}
                                                    </Link>
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {item.book.author}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="font-medium text-foreground">
                                                        {item.borrower.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {item.borrower
                                                            .student_id
                                                            ? `ID: ${item.borrower.student_id}`
                                                            : item.borrower
                                                                  .email}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <StatusBadge
                                                        status={item.status}
                                                    />
                                                </TableCell>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    <div>
                                                        Requested:{' '}
                                                        <span className="text-foreground tabular-nums">
                                                            {
                                                                item.requested_at_formatted
                                                            }
                                                        </span>
                                                    </div>
                                                    {item.expires_at_formatted && (
                                                        <div className="mt-0.5">
                                                            {item.is_expired
                                                                ? 'Expired: '
                                                                : 'Expires: '}
                                                            <span className="font-medium text-foreground tabular-nums">
                                                                {
                                                                    item.expires_at_formatted
                                                                }
                                                            </span>
                                                            {item.access_duration_days && (
                                                                <span>
                                                                    {' '}
                                                                    (
                                                                    {
                                                                        item.access_duration_days
                                                                    }
                                                                    d)
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                    {item.status ===
                                                        'rejected' &&
                                                        item.rejection_reason && (
                                                            <div className="mt-0.5 max-w-xs truncate text-destructive">
                                                                Reason:{' '}
                                                                {
                                                                    item.rejection_reason
                                                                }
                                                            </div>
                                                        )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {item.approve_url &&
                                                    item.reject_url ? (
                                                        <div className="inline-flex items-center justify-end gap-1">
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                className="min-h-11 text-primary hover:text-primary"
                                                                onClick={() =>
                                                                    openApproveDialog(
                                                                        item,
                                                                    )
                                                                }
                                                            >
                                                                <Check
                                                                    className="size-4"
                                                                    aria-hidden="true"
                                                                />
                                                                Approve
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                className="min-h-11 text-destructive hover:text-destructive"
                                                                onClick={() =>
                                                                    openRejectDialog(
                                                                        item,
                                                                    )
                                                                }
                                                            >
                                                                <X
                                                                    className="size-4"
                                                                    aria-hidden="true"
                                                                />
                                                                Reject
                                                            </Button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            {item.reviewer
                                                                ? `Reviewed by ${item.reviewer.name}`
                                                                : '—'}
                                                        </span>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-xs text-muted-foreground tabular-nums">
                                    Showing{' '}
                                    <span className="font-medium text-foreground">
                                        {(requests.from ?? 1).toLocaleString()}
                                    </span>
                                    &ndash;
                                    <span className="font-medium text-foreground">
                                        {(
                                            requests.to ?? requests.data.length
                                        ).toLocaleString()}
                                    </span>{' '}
                                    of{' '}
                                    <span className="font-medium text-foreground">
                                        {requests.total.toLocaleString()}
                                    </span>{' '}
                                    requests
                                </p>

                                <ResultsPagination
                                    page={requests}
                                    label="Digital borrowing requests pagination"
                                />
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Approve / Reject Review Dialog */}
            <Dialog
                open={Boolean(selectedRequest && reviewAction)}
                onOpenChange={(open) => {
                    if (!open) closeDialog();
                }}
            >
                <DialogContent
                    className={
                        reviewAction === 'approve'
                            ? 'max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-md'
                            : 'sm:max-w-md'
                    }
                >
                    <DialogHeader>
                        <DialogTitle
                            className={
                                reviewAction === 'approve'
                                    ? 'pr-6 text-left leading-snug'
                                    : undefined
                            }
                        >
                            {reviewAction === 'approve'
                                ? 'Approve digital request'
                                : 'Reject Digital Borrowing Request'}
                        </DialogTitle>
                        {reviewAction !== 'approve' && (
                            <DialogDescription>
                                {selectedRequest && (
                                    <>
                                        <strong>
                                            {selectedRequest.book.title}
                                        </strong>{' '}
                                        requested by{' '}
                                        <strong>
                                            {selectedRequest.borrower.name}
                                        </strong>
                                        .
                                    </>
                                )}
                            </DialogDescription>
                        )}
                    </DialogHeader>
                    {reviewAction === 'approve' && selectedRequest && (
                        <dl className="divide-y border-y text-sm">
                            <div className="space-y-1 py-3">
                                <dt className="text-muted-foreground">Book</dt>
                                <dd className="font-semibold wrap-anywhere">
                                    {selectedRequest.book.title}
                                </dd>
                            </div>
                            <div className="space-y-1 py-3">
                                <dt className="text-muted-foreground">
                                    Borrower
                                </dt>
                                <dd className="font-semibold wrap-anywhere">
                                    {selectedRequest.borrower.name}
                                </dd>
                            </div>
                        </dl>
                    )}

                    <div className="space-y-4">
                        {reviewAction === 'approve' ? (
                            <div className="space-y-3">
                                <Label htmlFor="digital-access-days">
                                    Viewing access duration (days)
                                </Label>
                                <div className="flex flex-wrap items-center gap-2">
                                    {DURATION_PRESETS.map((days) => (
                                        <Button
                                            key={days}
                                            type="button"
                                            size="sm"
                                            variant={
                                                durationDays === String(days)
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            disabled={processing}
                                            onClick={() =>
                                                setDurationDays(String(days))
                                            }
                                            className="h-9"
                                            aria-pressed={
                                                durationDays === String(days)
                                            }
                                        >
                                            {days} {days === 1 ? 'day' : 'days'}
                                        </Button>
                                    ))}
                                    <div className="flex items-center gap-2">
                                        <Input
                                            id="digital-access-days"
                                            inputMode="numeric"
                                            value={durationDays}
                                            disabled={processing}
                                            onChange={(e) => {
                                                if (
                                                    !/\D/.test(e.target.value)
                                                ) {
                                                    setDurationDays(
                                                        e.target.value,
                                                    );
                                                }
                                            }}
                                            aria-describedby="digital-access-days-hint"
                                            className="h-9 w-16"
                                        />
                                        <span className="text-sm text-muted-foreground">
                                            days
                                        </span>
                                    </div>
                                </div>
                                <DialogDescription>
                                    <span id="digital-access-days-hint">
                                        View-only access for 1–30 days.
                                    </span>
                                </DialogDescription>
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <Label htmlFor="digital-rejection-reason">
                                    Rejection reason (optional)
                                </Label>
                                <Input
                                    id="digital-rejection-reason"
                                    value={rejectionReason}
                                    maxLength={255}
                                    disabled={processing}
                                    onChange={(e) =>
                                        setRejectionReason(e.target.value)
                                    }
                                    placeholder="e.g., Digital access limit reached for this term"
                                />
                            </div>
                        )}

                        {actionError && (
                            <AlertError
                                title="Unable to process request"
                                errors={[actionError]}
                            />
                        )}
                    </div>

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                className={
                                    reviewAction === 'approve'
                                        ? 'h-11'
                                        : undefined
                                }
                                disabled={processing}
                            >
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            type="button"
                            variant={
                                reviewAction === 'reject'
                                    ? 'destructive'
                                    : 'default'
                            }
                            disabled={processing}
                            className={
                                reviewAction === 'approve' ? 'h-11' : undefined
                            }
                            onClick={handleConfirmReview}
                        >
                            {processing && <Spinner />}
                            {reviewAction === 'approve'
                                ? 'Approve request'
                                : 'Confirm rejection'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}
