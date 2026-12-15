import { Head, router } from '@inertiajs/react';
import { Inbox, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AlertError from '@/components/alert-error';
import { BorrowRequestTable } from '@/components/borrowing/borrow-request-table';
import { RequestReviewDialog } from '@/components/borrowing/request-review-dialog';
import { ResultsPagination } from '@/components/reports/results-pagination';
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
const SEARCH_DEBOUNCE_MS = 300;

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
    const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
        undefined,
    );
    const cancelFilterVisit = useRef<(() => void) | undefined>(undefined);
    const filterVersion = useRef(0);

    useEffect(() => {
        const removeListener = router.on('before', ({ detail: { visit } }) => {
            if (!visit.prefetch && searchTimer.current !== undefined) {
                clearTimeout(searchTimer.current);
                searchTimer.current = undefined;
                setLoading(false);
            }
        });

        return () => {
            removeListener();
            clearTimeout(searchTimer.current);
            ++filterVersion.current;
            cancelFilterVisit.current?.();
        };
    }, []);

    const [selectedRequest, setSelectedRequest] =
        useState<BorrowingRequest | null>(null);
    const [reviewAction, setReviewAction] = useState<
        'approve' | 'reject' | null
    >(null);
    const [reviewing, setReviewing] = useState(false);
    const [reason, setReason] = useState('');
    const [actionError, setActionError] = useState<string | null>(null);

    const items = requests?.data ?? [];

    const filterRequests = (
        nextStatus: string,
        nextSearch: string,
        delay = 0,
    ) => {
        clearTimeout(searchTimer.current);
        searchTimer.current = undefined;
        const version = ++filterVersion.current;
        cancelFilterVisit.current?.();
        cancelFilterVisit.current = undefined;
        setLoading(true);

        const visit = () => {
            searchTimer.current = undefined;
            const query: Record<string, string> = { status: nextStatus };
            const term = nextSearch.trim();
            if (term) query.search = term;

            router.get('/librarian/requests', query, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onCancelToken: (token) => {
                    cancelFilterVisit.current = () => token.cancel();
                },
                onFinish: () => {
                    if (filterVersion.current === version) {
                        cancelFilterVisit.current = undefined;
                        setLoading(false);
                    }
                },
            });
        };

        if (delay) {
            searchTimer.current = setTimeout(visit, delay);
        } else {
            visit();
        }
    };

    const handleConfirmReview = () => {
        if (!selectedRequest || !reviewAction || reviewing || loading) return;

        setActionError(null);
        const endpoint =
            reviewAction === 'approve'
                ? `/librarian/requests/${selectedRequest.id}/approve`
                : `/librarian/requests/${selectedRequest.id}/reject`;

        router.post(endpoint, reviewAction === 'reject' ? { reason } : {}, {
            preserveScroll: true,
            onStart: () => setReviewing(true),
            onFinish: () => setReviewing(false),
            onSuccess: () => {
                setSelectedRequest(null);
                setReviewAction(null);
            },
            onError: (errors) => {
                const first = Object.values(errors).find(Boolean);
                setActionError(first || 'Unable to update borrowing request.');
            },
        });
    };

    return (
        <>
            <Head title="Borrowing Requests" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
                    <div className="relative min-w-[220px] flex-1">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            type="search"
                            aria-label="Search requests"
                            value={search}
                            onChange={(event) => {
                                const value = event.target.value;
                                setSearch(value);
                                filterRequests(
                                    statusFilter,
                                    value,
                                    SEARCH_DEBOUNCE_MS,
                                );
                            }}
                            maxLength={255}
                            placeholder="Search by borrower, student ID, or book title"
                            className="h-11 pl-9"
                            disabled={reviewing}
                        />
                    </div>
                    <div className="w-full sm:w-48">
                        <Select
                            value={statusFilter}
                            onValueChange={(value) => {
                                setStatusFilter(value);
                                filterRequests(value, search);
                            }}
                            disabled={reviewing}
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
                                <SelectItem value="released">
                                    Released
                                </SelectItem>
                                <SelectItem value="cancelled">
                                    Cancelled
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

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
                                    Requests matching your filter will appear
                                    here.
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

                {requests && !loading && (
                    <ResultsPagination
                        page={requests}
                        label="Borrowing request pages"
                    />
                )}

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

LibrarianRequestsIndex.layout = {
    headerHeading: {
        title: 'Borrowing Requests',
        description:
            'Review requests before physical books are released at the counter.',
    },
};
