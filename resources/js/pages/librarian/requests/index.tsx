import { Head, router } from '@inertiajs/react';
import { Inbox, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import { BorrowRequestTable } from '@/components/borrowing/borrow-request-table';
import { RequestReviewDialog } from '@/components/borrowing/request-review-dialog';
import Heading from '@/components/heading';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import type {
    BorrowingFilters,
    BorrowingRequest,
    PaginatedBorrowingRequests,
} from '@/types/borrowing';

type LibrarianRequestsIndexProps = {
    requests?: PaginatedBorrowingRequests;
    filters?: BorrowingFilters;
    error?: string | null;
};

const ALL_STATUS = 'all';

// PLBS Phase 3.4 (F19): Librarian request queue for approving or rejecting pending requests.
export default function LibrarianRequestsIndex({
    requests,
    filters: initialFilters = {},
    error = null,
}: LibrarianRequestsIndexProps) {
    const [statusFilter, setStatusFilter] = useState(
        initialFilters.status || 'pending',
    );
    const [search, setSearch] = useState(initialFilters.search ?? '');
    const [loading, setLoading] = useState(false);

    const [selectedRequest, setSelectedRequest] =
        useState<BorrowingRequest | null>(null);
    const [reviewAction, setReviewAction] = useState<
        'approve' | 'reject' | null
    >(null);
    const [reviewing, setReviewing] = useState(false);
    const [reason, setReason] = useState('');
    const [actionError, setActionError] = useState<string | null>(null);

    const items = requests?.data ?? [];

    const applyFilters = (nextStatus: string, nextSearch: string) => {
        const query: Record<string, string> = {};
        query.status = nextStatus;
        if (nextSearch.trim()) query.search = nextSearch.trim();

        router.get('/librarian/requests', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });
    };

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        applyFilters(statusFilter, search);
    };

    const handleConfirmReview = () => {
        if (!selectedRequest || !reviewAction || reviewing) return;

        setActionError(null);
        const endpoint =
            reviewAction === 'approve'
                ? `/librarian/requests/${selectedRequest.id}/approve`
                : `/librarian/requests/${selectedRequest.id}/reject`;

        router.post(
            endpoint,
            reviewAction === 'reject' ? { reason } : {},
            {
                preserveScroll: true,
                onStart: () => setReviewing(true),
                onFinish: () => setReviewing(false),
                onSuccess: () => {
                    setSelectedRequest(null);
                    setReviewAction(null);
                },
                onError: (errors) => {
                    const first = Object.values(errors).find(Boolean);
                    setActionError(
                        first || 'Unable to update borrowing request.',
                    );
                },
            },
        );
    };

    return (
        <>
            <Head title="Borrowing Requests" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <Heading
                    title="Borrowing Requests"
                    description="Review pending physical book requests from borrowers. Approved requests proceed to counter release."
                />

                <form
                    onSubmit={handleSearchSubmit}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4"
                >
                    <div className="relative min-w-[220px] flex-1">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            type="search"
                            aria-label="Search requests"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by borrower or book title"
                            className="h-11 pl-9"
                            disabled={loading}
                        />
                    </div>
                    <div className="w-full sm:w-48">
                        <Select
                            value={statusFilter}
                            onValueChange={(value) => {
                                setStatusFilter(value);
                                applyFilters(value, search);
                            }}
                            disabled={loading}
                        >
                            <SelectTrigger
                                aria-label="Filter by request status"
                                className="h-11 w-full"
                            >
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL_STATUS}>
                                    All statuses
                                </SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="approved">
                                    Approved
                                </SelectItem>
                                <SelectItem value="rejected">
                                    Rejected
                                </SelectItem>
                                <SelectItem value="released">Released</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Button type="submit" className="h-11" disabled={loading}>
                        Search
                    </Button>
                </form>

                {(error || actionError) && (
                    <AlertError
                        title="Request error"
                        errors={[error || actionError || '']}
                    />
                )}

                {loading ? (
                    <Card className="p-4">
                        <div className="space-y-3">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton key={index} className="h-12 w-full" />
                            ))}
                        </div>
                    </Card>
                ) : items.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                            <Inbox
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <h2 className="text-lg font-semibold">
                                    No borrowing requests found
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Requests matching your filter will appear here.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <BorrowRequestTable
                        requests={items}
                        onApproveClick={(req) => {
                            setActionError(null);
                            setSelectedRequest(req);
                            setReviewAction('approve');
                        }}
                        onRejectClick={(req) => {
                            setActionError(null);
                            setReason('');
                            setSelectedRequest(req);
                            setReviewAction('reject');
                        }}
                    />
                )}

                {requests && !loading && <ResultsPagination page={requests} label="Borrowing request pages" />}

                <RequestReviewDialog
                    request={selectedRequest}
                    action={reviewAction}
                    open={Boolean(selectedRequest && reviewAction)}
                    processing={reviewing}
                    reason={reason}
                    error={actionError}
                    onReasonChange={setReason}
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedRequest(null);
                            setReviewAction(null);
                        }
                    }}
                    onConfirm={handleConfirmReview}
                />
            </div>
        </>
    );
}
