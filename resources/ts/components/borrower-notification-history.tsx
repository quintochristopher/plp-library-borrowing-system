import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { BorrowerNotificationEvent } from '@/types/borrowing';
import type { ReportPagination } from '@/types/reporting';

const labels = {
    digital_submitted: 'Digital request submitted',
    digital_approved: 'Digital access approved',
    digital_expiring: 'Digital access expiring soon',
    digital_expired: 'Digital access expired',
    physical_submitted: 'Physical request submitted',
    physical_approved: 'Physical request approved',
    physical_rejected: 'Physical request rejected',
    physical_released: 'Physical book released',
    physical_due_soon: 'Physical book due soon',
    physical_overdue: 'Physical book overdue',
    physical_returned: 'Physical book returned',
};

type TimelineEvent = Omit<BorrowerNotificationEvent, 'kind'> & {
    kind: keyof typeof labels;
};

const timeFormatter = new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
});

type TimelinePage = ReportPagination & { data: TimelineEvent[] };

export function BorrowerNotificationHistory({
    onClose,
    returnFocus,
}: {
    onClose: () => void;
    returnFocus: RefObject<HTMLButtonElement | null>;
}) {
    const [query, setQuery] = useState({ page: 1 });
    const [notifications, setNotifications] = useState<TimelinePage | null>(
        null,
    );
    const [failed, setFailed] = useState(false);
    const results = useRef<HTMLDivElement>(null);

    function loadPage(page: number) {
        setNotifications(null);
        setFailed(false);
        setQuery({ page });
        if (results.current) results.current.scrollTop = 0;
    }

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            try {
                const response = await fetch(
                    `/borrower/notifications/history?page=${query.page}`,
                    {
                        headers: { Accept: 'application/json' },
                        signal: controller.signal,
                    },
                );
                if (!response.ok)
                    throw new Error('Unable to load notifications.');
                const data: { notifications: TimelinePage } =
                    await response.json();
                if (!controller.signal.aborted)
                    setNotifications(data.notifications);
            } catch {
                if (!controller.signal.aborted) setFailed(true);
            }
        }
        void load();
        return () => controller.abort();
    }, [query]);

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent
                className="flex max-h-[min(70dvh,32rem)] max-w-[calc(100%-2rem)] flex-col gap-0 p-0 sm:max-w-sm"
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    returnFocus.current?.focus();
                }}
            >
                <DialogHeader className="shrink-0 border-b px-4 py-3 pr-10 text-left">
                    <DialogTitle>Full notifications</DialogTitle>
                    <DialogDescription>
                        Borrowing activity from the last 30 days.
                    </DialogDescription>
                </DialogHeader>
                <div
                    ref={results}
                    className="min-h-0 overflow-y-auto overscroll-contain"
                >
                    {failed ? (
                        <div className="space-y-2 p-4">
                            <p role="alert" className="text-sm">
                                Unable to load notifications.
                            </p>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => loadPage(query.page)}
                            >
                                Retry
                            </Button>
                        </div>
                    ) : !notifications ? (
                        <p
                            role="status"
                            className="p-4 text-sm text-muted-foreground"
                        >
                            Loading notifications…
                        </p>
                    ) : notifications.data.length ? (
                        <ul className="divide-y">
                            {notifications.data.map((event) => {
                                const occurredAt = new Date(
                                    event.timestamp * 1000,
                                );
                                return (
                                    <li key={event.key}>
                                        <Link
                                            href={event.href}
                                            onClick={onClose}
                                            className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50 focus-visible:bg-muted/50"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="font-medium wrap-anywhere">
                                                    {event.title}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {labels[event.kind]}
                                                </p>
                                                <time
                                                    dateTime={occurredAt.toISOString()}
                                                    className="text-xs text-muted-foreground"
                                                >
                                                    {timeFormatter.format(
                                                        occurredAt,
                                                    )}{' '}
                                                    PHT
                                                </time>
                                            </div>
                                            <ChevronRight
                                                aria-hidden="true"
                                                className="size-4 shrink-0 text-muted-foreground"
                                            />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="p-4 text-sm text-muted-foreground">
                            No recent notifications.
                        </p>
                    )}
                </div>
                {notifications && notifications.last_page > 1 && (
                    <nav
                        aria-label="Notification pages"
                        className="flex shrink-0 items-center justify-between gap-2 border-t px-4 py-2"
                    >
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={!notifications.prev_page_url}
                            onClick={() =>
                                loadPage(notifications.current_page - 1)
                            }
                        >
                            Previous
                        </Button>
                        <span className="text-xs text-muted-foreground">
                            Page {notifications.current_page} of{' '}
                            {notifications.last_page}
                        </span>
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={!notifications.next_page_url}
                            onClick={() =>
                                loadPage(notifications.current_page + 1)
                            }
                        >
                            Next
                        </Button>
                    </nav>
                )}
            </DialogContent>
        </Dialog>
    );
}
