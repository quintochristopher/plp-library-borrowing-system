import { Check, X } from 'lucide-react';
import { RequestStatusBadge } from '@/components/borrowing/request-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { BorrowingRequest } from '@/types/borrowing';

type BorrowRequestTableProps = {
    requests: BorrowingRequest[];
    onApproveClick: (request: BorrowingRequest) => void;
    onRejectClick: (request: BorrowingRequest) => void;
};

// PLBS Phase 3.4 (F19): Librarian borrowing request queue.
// Approve/Reject actions are shown only for pending requests (Business Rule R8).
export function BorrowRequestTable({
    requests,
    onApproveClick,
    onRejectClick,
}: BorrowRequestTableProps) {
    return (
        <>
            <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
                <Table className="staff-table">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Borrower</TableHead>
                            <TableHead>Book</TableHead>
                            <TableHead>Requested</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">
                                Actions
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {requests.map((request) => (
                            <TableRow key={request.id}>
                                <TableCell>
                                    <div className="font-medium">
                                        {request.borrower.name}
                                    </div>
                                    {request.borrower.student_id && (
                                        <div className="text-xs text-muted-foreground">
                                            {request.borrower.student_id}
                                        </div>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <div className="font-medium">
                                        {request.book.title}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {request.book.author}
                                    </div>
                                </TableCell>
                                <TableCell>{request.request_date}</TableCell>
                                <TableCell>
                                    <RequestStatusBadge
                                        status={request.request_status}
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    {request.request_status === 'pending' ? (
                                        <div className="inline-flex items-center justify-end gap-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="min-h-11 text-primary hover:text-primary"
                                                onClick={() =>
                                                    onApproveClick(request)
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
                                                    onRejectClick(request)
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
                                            {request.reviewed_at
                                                ? `Reviewed ${request.reviewed_at}`
                                                : 'Reviewed'}
                                        </span>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <div className="grid gap-3 md:hidden">
                {requests.map((request) => (
                    <Card key={request.id} className="py-4">
                        <CardContent className="space-y-3 px-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h2 className="font-semibold">
                                        {request.book.title}
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        {request.borrower.name}
                                        {request.borrower.student_id
                                            ? ` (${request.borrower.student_id})`
                                            : ''}
                                    </p>
                                </div>
                                <RequestStatusBadge
                                    status={request.request_status}
                                />
                            </div>

                            <p className="text-xs text-muted-foreground">
                                Requested on {request.request_date}
                            </p>

                            {request.request_status === 'pending' && (
                                <div className="flex gap-2 border-t border-border pt-3">
                                    <Button
                                        type="button"
                                        size="sm"
                                        className="h-11 flex-1"
                                        onClick={() => onApproveClick(request)}
                                    >
                                        <Check
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Approve
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="h-11 flex-1"
                                        onClick={() => onRejectClick(request)}
                                    >
                                        <X
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Reject
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </>
    );
}
