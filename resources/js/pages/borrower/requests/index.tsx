import { Head, Link, router, usePage } from '@inertiajs/react';
import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { BorrowRequestCard } from '@/components/borrowing/borrow-request-card';
import Heading from '@/components/heading';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
    PaginatedBorrowingRequests,
} from '@/types/borrowing';

type BorrowerRequestsIndexProps = {
    requests?: PaginatedBorrowingRequests;
    filters?: BorrowingFilters;
    error?: string | null;
};

const ALL_STATUS = 'all';

// PLBS Phase 3.4 (F18): Borrower's own physical borrowing request monitoring page.
// Displays pending, approved, and rejected requests plus linked loan/due-date info after release.
export default function BorrowerRequestsIndex({
    requests,
    filters: initialFilters = {},
    error = null,
}: BorrowerRequestsIndexProps) {
    const [statusFilter, setStatusFilter] = useState(
        initialFilters.status || ALL_STATUS,
    );
    const [loading, setLoading] = useState(false);
    // F28/F30: Keep request monitoring separate from released loan history.
    const { capabilities, borrowerHistoryUrl } = usePage().props;

    const items = requests?.data ?? [];

    const handleStatusChange = (value: string) => {
        setStatusFilter(value);
        const query: Record<string, string> = {};
        if (value !== ALL_STATUS) query.status = value;

        router.get('/borrower/requests', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });
    };

    return (
        <>
            <Head title="My Borrowing Requests" />

            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <Heading
                        title="My Borrowing Requests"
                        description="Track your physical book requests and active due dates."
                    />

                    {capabilities?.canViewOwnBorrowingHistory && borrowerHistoryUrl && (
                        <Button asChild variant="outline" className="h-11">
                            <Link href={borrowerHistoryUrl}>My borrowing history</Link>
                        </Button>
                    )}

                    <div className="w-full sm:w-52">
                        <Select
                            value={statusFilter}
                            onValueChange={handleStatusChange}
                            disabled={loading}
                        >
                            <SelectTrigger
                                aria-label="Filter by request status"
                                className="h-11 w-full"
                            >
                                <SelectValue placeholder="All statuses" />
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
                </div>

                {error && (
                    <AlertError
                        title="Unable to load requests"
                        errors={[error]}
                    />
                )}

                {loading ? (
                    <div className="grid gap-4">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <Skeleton key={index} className="h-32 w-full rounded-xl" />
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                            <BookOpen
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <h2 className="text-lg font-semibold">
                                    No borrowing requests found
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Browse the catalog to request an available physical book.
                                </p>
                            </div>
                            <Button asChild variant="outline" className="h-11">
                                <Link href="/books">Browse catalog</Link>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4">
                        {items.map((request) => (
                            <BorrowRequestCard
                                key={request.id}
                                request={request}
                            />
                        ))}
                    </div>
                )}
                {requests && !loading && <ResultsPagination page={requests} label="My request pages" />}
            </div>
        </>
    );
}
