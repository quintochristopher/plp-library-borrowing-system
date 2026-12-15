import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Bell,
    CalendarDays,
    CheckCircle2,
    ChevronRight,
    Clock,
    PackageCheck,
    TriangleAlert,
    X,
    XCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { BorrowerNotificationHistory } from '@/components/borrower-notification-history';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import type {
    BreadcrumbItem as BreadcrumbItemType,
    HeaderBackLink,
    HeaderHeading,
} from '@/types';
import type {
    BorrowerLoanUpdate,
    BorrowerNotificationEvent,
    BorrowerNotifications,
    BorrowingActivity,
    BorrowingRequestStatus,
} from '@/types/borrowing';

const notificationRefreshMs = 60_000;
const notificationPopupMs = 5_000;
const notificationFadeMs = 300;
const activityKinds = ['reviewed', 'released', 'overdue'] as const;

type BorrowingNotificationState = {
    activity: BorrowingActivity;
    seenEvents: Record<string, number>;
    cleared: string[];
    unseen: boolean;
};

function readNotificationState(key: string): BorrowingNotificationState | null {
    try {
        const stored = JSON.parse(localStorage.getItem(key) ?? 'null');
        if (
            typeof stored?.unseen === 'boolean' &&
            activityKinds.every((kind) => {
                const marker = stored.activity?.[kind];
                return (
                    marker === null ||
                    (Number.isSafeInteger(marker?.timestamp) &&
                        Number.isSafeInteger(marker?.id))
                );
            })
        ) {
            return {
                ...stored,
                seenEvents:
                    stored.seenEvents && typeof stored.seenEvents === 'object'
                        ? stored.seenEvents
                        : {},
                cleared: Array.isArray(stored.cleared)
                    ? stored.cleared.filter(
                          (key: unknown) => typeof key === 'string',
                      )
                    : [],
            };
        }
    } catch {
        // Private browsing or malformed stored data can leave no saved state.
    }

    return null;
}

function isNewActivity(
    current: BorrowingActivity[keyof BorrowingActivity],
    previous: BorrowingActivity[keyof BorrowingActivity],
): boolean {
    return (
        current !== null &&
        (previous === null ||
            current.timestamp > previous.timestamp ||
            (current.timestamp === previous.timestamp &&
                current.id > previous.id))
    );
}

const shortDateFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});
const fullDateFormatter = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
});
const deadlineFormatter = new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
});

const eventDetails = {
    digital_submitted: { label: 'Digital request submitted', icon: Clock },
    digital_approved: { label: 'Digital access approved', icon: CheckCircle2 },
    digital_expiring: { label: 'Digital access expiring soon', icon: Clock },
    digital_expired: { label: 'Digital access expired', icon: TriangleAlert },
    physical_due_soon: { label: 'Physical book due soon', icon: CalendarDays },
    physical_returned: { label: 'Physical book returned', icon: CheckCircle2 },
} satisfies Record<
    BorrowerNotificationEvent['kind'],
    { label: string; icon: LucideIcon }
>;

function isDeadlineReminder(event: BorrowerNotificationEvent): boolean {
    return (
        event.kind === 'physical_due_soon' || event.kind === 'digital_expiring'
    );
}

function requestNotificationKey(
    item: BorrowerNotifications['requests'][number],
): string {
    return `request:${item.id}:${item.status}`;
}

function overdueNotificationKey(loan: BorrowerLoanUpdate): string {
    return `overdue:${loan.id}`;
}

const requestStatuses = {
    pending: { label: 'Pending', icon: Clock, tone: 'text-muted-foreground' },
    approved: {
        label: 'Approved',
        icon: CheckCircle2,
        tone: 'text-emerald-700 dark:text-emerald-400',
    },
    rejected: { label: 'Rejected', icon: XCircle, tone: 'text-destructive' },
    cancelled: {
        label: 'Cancelled',
        icon: XCircle,
        tone: 'text-muted-foreground',
    },
    released: { label: 'Released', icon: PackageCheck, tone: 'text-primary' },
} satisfies Record<
    BorrowingRequestStatus,
    { label: string; icon: LucideIcon; tone: string }
>;

function notificationDate(date: string): string {
    const value = new Date(date);
    const formatter =
        value.getUTCFullYear() === new Date().getUTCFullYear()
            ? shortDateFormatter
            : fullDateFormatter;

    return formatter.format(value);
}

function NotificationRow({
    href,
    icon: Icon,
    tone,
    title,
    children,
}: {
    href: string;
    icon: LucideIcon;
    tone: string;
    title: string;
    children: ReactNode;
}) {
    return (
        <DropdownMenuItem asChild>
            <Link
                href={href}
                className="min-h-11 cursor-pointer items-start gap-2.5 px-2 py-1.5"
            >
                <Icon
                    aria-hidden="true"
                    className={cn('mt-0.5 size-4', tone)}
                />
                <div className="min-w-0 flex-1">
                    <p className="font-semibold wrap-anywhere">{title}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        {children}
                    </p>
                </div>
                <ChevronRight
                    aria-hidden="true"
                    className="size-3.5 self-center text-muted-foreground"
                />
            </Link>
        </DropdownMenuItem>
    );
}

function LoanUpdates({
    label,
    items,
    href,
    overdue = false,
}: {
    label: string;
    items: BorrowerLoanUpdate[];
    href: string;
    overdue?: boolean;
}) {
    if (!items.length) return null;

    return (
        <DropdownMenuGroup
            aria-label={label}
            className="border-t border-border/70 px-1 py-1"
        >
            <DropdownMenuLabel className="py-0.5 text-xs text-muted-foreground">
                {label}
            </DropdownMenuLabel>
            {items.map((loan) => (
                <NotificationRow
                    key={loan.id}
                    href={href}
                    icon={overdue ? TriangleAlert : CalendarDays}
                    tone={
                        overdue
                            ? 'text-destructive'
                            : 'text-amber-700 dark:text-amber-400'
                    }
                    title={loan.title}
                >
                    {overdue && (
                        <>
                            <span className="font-semibold text-destructive">
                                {loan.overdueDays > 0
                                    ? loan.overdueDays +
                                      ' ' +
                                      (loan.overdueDays === 1
                                          ? 'day'
                                          : 'days') +
                                      ' overdue'
                                    : 'Overdue'}
                            </span>
                            <span aria-hidden="true"> · </span>
                        </>
                    )}
                    Due {notificationDate(loan.dueDate)}
                </NotificationRow>
            ))}
        </DropdownMenuGroup>
    );
}

function BorrowerNotificationBell({ borrowerId }: { borrowerId: number }) {
    const storageKey = 'plbs:borrowing-notifications:' + borrowerId;
    const [unseen, setUnseen] = useState(
        () => readNotificationState(storageKey)?.unseen ?? false,
    );
    const [cleared, setCleared] = useState(
        () => readNotificationState(storageKey)?.cleared ?? [],
    );
    const [updates, setUpdates] = useState<BorrowerNotifications | null>(null);
    const [failed, setFailed] = useState(false);
    const [popup, setPopup] = useState<number | null>(null);
    const [popupFading, setPopupFading] = useState(false);
    const request = useRef<AbortController | null>(null);
    const paneOpen = useRef(false);
    const lastState = useRef<BorrowingNotificationState | null>(null);
    const [historyOpen, setHistoryOpen] = useState(false);

    const saveState = useCallback(
        (state: BorrowingNotificationState) => {
            lastState.current = state;
            try {
                localStorage.setItem(storageKey, JSON.stringify(state));
            } catch {
                // Keep working for this page when browser storage is unavailable.
            }
        },
        [storageKey],
    );

    const loadUpdates = useCallback(
        async (opening = false, force = false) => {
            if (request.current && !opening && !force) return;

            request.current?.abort();
            const controller = new AbortController();
            request.current = controller;
            if (opening) {
                setUpdates(null);
                setFailed(false);
            }

            try {
                const response = await fetch('/borrower/notifications', {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });

                if (!response.ok)
                    throw new Error('Unable to load notifications.');

                const data: BorrowerNotifications = await response.json();
                if (controller.signal.aborted) return;

                const applyUpdates = () => {
                    if (controller.signal.aborted) return;

                    const previous =
                        readNotificationState(storageKey) ?? lastState.current;
                    const activity = { ...data.activity };
                    let hasPhysicalUpdate = false;

                    if (previous) {
                        for (const kind of activityKinds) {
                            if (
                                isNewActivity(
                                    activity[kind],
                                    previous.activity[kind],
                                )
                            ) {
                                hasPhysicalUpdate = true;
                            } else {
                                activity[kind] = previous.activity[kind];
                            }
                        }
                    }

                    const seenEvents = Object.fromEntries(
                        Object.entries(previous?.seenEvents ?? {}).filter(
                            ([, timestamp]) => timestamp >= data.eventsSince,
                        ),
                    );
                    const newEvents = data.events.filter(
                        (event) => !Object.hasOwn(seenEvents, event.key),
                    );
                    for (const event of newEvents) {
                        seenEvents[event.key] = event.timestamp;
                    }

                    // Successful submissions already show a confirmation toast.
                    const showPopup =
                        hasPhysicalUpdate ||
                        newEvents.some(
                            (event) => event.kind !== 'digital_submitted',
                        );

                    const nextState = {
                        activity,
                        seenEvents,
                        cleared: previous?.cleared ?? [],
                        unseen:
                            !paneOpen.current &&
                            (hasPhysicalUpdate ||
                                newEvents.length > 0 ||
                                (previous?.unseen ?? false)),
                    };
                    saveState(nextState);
                    setCleared(nextState.cleared);
                    setUnseen(nextState.unseen);

                    if (paneOpen.current) {
                        setUpdates(data);
                        setFailed(false);
                        setPopup(null);
                    } else if (showPopup) {
                        setPopupFading(false);
                        setPopup((version) => (version ?? 0) + 1);
                    }
                };

                if (navigator.locks) {
                    await navigator.locks.request(storageKey, applyUpdates);
                } else {
                    applyUpdates();
                }
            } catch {
                if (paneOpen.current && !controller.signal.aborted) {
                    setFailed(true);
                }
            } finally {
                if (request.current === controller) request.current = null;
            }
        },
        [saveState, storageKey],
    );

    useEffect(() => {
        if (popup === null) return;

        const fade = window.setTimeout(
            () => setPopupFading(true),
            notificationPopupMs,
        );
        const hide = window.setTimeout(
            () => setPopup(null),
            notificationPopupMs + notificationFadeMs,
        );
        return () => {
            window.clearTimeout(fade);
            window.clearTimeout(hide);
        };
    }, [popup]);

    useEffect(() => {
        const refreshWhenVisible = () => {
            if (!document.hidden) void loadUpdates();
        };
        const syncUnseen = (event: StorageEvent) => {
            if (event.key !== storageKey) return;
            const state = readNotificationState(storageKey);
            if (!state) return;
            setCleared(state.cleared);
            setUnseen(!paneOpen.current && state.unseen);
            if (!state.unseen) setPopup(null);
        };
        const stopListeningForSubmission = router.on('flash', (event) => {
            const id = event.detail.flash?.digitalRequestSubmittedId;
            if (typeof id !== 'number') return;

            void loadUpdates(false, true);
        });
        refreshWhenVisible();
        const interval = window.setInterval(
            refreshWhenVisible,
            notificationRefreshMs,
        );
        window.addEventListener('focus', refreshWhenVisible);
        window.addEventListener('storage', syncUnseen);
        document.addEventListener('visibilitychange', refreshWhenVisible);

        return () => {
            window.clearInterval(interval);
            window.removeEventListener('focus', refreshWhenVisible);
            window.removeEventListener('storage', syncUnseen);
            stopListeningForSubmission();
            document.removeEventListener(
                'visibilitychange',
                refreshWhenVisible,
            );
            request.current?.abort();
            request.current = null;
        };
    }, [loadUpdates, storageKey]);

    const upcomingLoans = updates?.upcomingLoans.items.filter(
        (loan) =>
            !updates.events.some(
                (event) => event.key === `physical_due_soon:${loan.id}`,
            ),
    );
    const clearedKeys = new Set(cleared);
    const overdueLoans =
        updates?.overdueLoans.items.filter(
            (loan) => !clearedKeys.has(overdueNotificationKey(loan)),
        ) ?? [];
    const requests =
        updates?.requests.filter(
            (item) => !clearedKeys.has(requestNotificationKey(item)),
        ) ?? [];
    const events =
        updates?.events.filter(
            (event) => isDeadlineReminder(event) || !clearedKeys.has(event.key),
        ) ?? [];
    const clearableKeys = [
        ...overdueLoans.map(overdueNotificationKey),
        ...requests.map(requestNotificationKey),
        ...events
            .filter((event) => !isDeadlineReminder(event))
            .map((event) => event.key),
    ];

    function clearNotifications() {
        const clearVisibleUpdates = () => {
            const previous =
                readNotificationState(storageKey) ?? lastState.current;
            if (!previous) return;

            const next = [...new Set([...previous.cleared, ...clearableKeys])];
            saveState({ ...previous, cleared: next });
            setCleared(next);
        };

        if (navigator.locks) {
            void navigator.locks.request(storageKey, clearVisibleUpdates);
        } else {
            clearVisibleUpdates();
        }
    }

    return (
        <DropdownMenu
            onOpenChange={(open) => {
                paneOpen.current = open;
                if (open) void loadUpdates(true);
                else {
                    setHistoryOpen(false);
                    request.current?.abort();
                }
            }}
        >
            <div className="relative ml-auto shrink-0">
                <div
                    role="status"
                    className="pointer-events-none absolute top-1/2 right-full mr-2 -translate-y-1/2"
                >
                    {popup !== null && (
                        <div
                            className={cn(
                                'relative w-max max-w-[calc(100vw-6rem)] rounded-lg border bg-popover px-3 py-1.5 text-xs font-medium text-popover-foreground shadow-sm transition-opacity duration-300 motion-reduce:transition-none',
                                popupFading ? 'opacity-0' : 'opacity-100',
                            )}
                        >
                            New borrowing update
                            <span
                                aria-hidden="true"
                                className="absolute top-1/2 -right-1 size-2 -translate-y-1/2 rotate-45 border-t border-r bg-popover"
                            />
                        </div>
                    )}
                </div>
                <DropdownMenuTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground"
                        aria-label={
                            unseen
                                ? 'Notifications, new updates'
                                : 'Notifications'
                        }
                    >
                        <span className="relative inline-flex">
                            <Bell aria-hidden="true" />
                            {unseen && (
                                <span
                                    aria-hidden="true"
                                    className="absolute -top-1 -right-1 size-2.5 rounded-full bg-red-600 ring-2 ring-background dark:bg-red-400"
                                />
                            )}
                        </span>
                    </Button>
                </DropdownMenuTrigger>
            </div>
            <DropdownMenuContent
                align="end"
                sideOffset={6}
                collisionPadding={8}
                className={cn(
                    'flex max-w-[calc(100vw-1rem)] flex-col rounded-xl p-0',
                    historyOpen
                        ? 'max-h-[min(32rem,var(--radix-dropdown-menu-content-available-height))] w-96'
                        : 'max-h-[min(26rem,var(--radix-dropdown-menu-content-available-height))] w-80',
                )}
            >
                <div className="flex shrink-0 items-center gap-2 px-3 py-1">
                    <Bell aria-hidden="true" className="size-4 text-primary" />
                    <DropdownMenuLabel className="flex-1 px-0 font-semibold">
                        {historyOpen ? 'Full notifications' : 'Notifications'}
                    </DropdownMenuLabel>
                    <DropdownMenuItem
                        asChild
                        className="size-8 cursor-pointer justify-center p-0"
                    >
                        <button type="button" aria-label="Close notifications">
                            <X aria-hidden="true" className="size-4" />
                        </button>
                    </DropdownMenuItem>
                </div>
                {historyOpen ? (
                    <BorrowerNotificationHistory />
                ) : (
                    <div className="min-h-0 overflow-y-auto overscroll-contain">
                        {failed ? (
                            <div className="border-t px-2 py-1">
                                <p role="alert" className="px-2 py-1 text-sm">
                                    Unable to load notifications.
                                </p>
                                <DropdownMenuItem
                                    onSelect={(event) => {
                                        event.preventDefault();
                                        void loadUpdates(true);
                                    }}
                                >
                                    Retry
                                </DropdownMenuItem>
                            </div>
                        ) : !updates ? (
                            <p
                                role="status"
                                className="border-t px-3 py-3 text-sm text-muted-foreground"
                            >
                                Loading notifications…
                            </p>
                        ) : (
                            <>
                                <LoanUpdates
                                    label="Overdue books"
                                    {...updates.overdueLoans}
                                    items={overdueLoans}
                                    overdue
                                />
                                {events.length > 0 && (
                                    <DropdownMenuGroup
                                        aria-label="Borrowing alerts"
                                        className="border-t border-border/70 px-1 py-1"
                                    >
                                        <DropdownMenuLabel className="py-0.5 text-xs text-muted-foreground">
                                            Borrowing alerts
                                        </DropdownMenuLabel>
                                        {events.map((event) => (
                                            <NotificationRow
                                                key={event.key}
                                                href={event.href}
                                                icon={
                                                    eventDetails[event.kind]
                                                        .icon
                                                }
                                                tone={
                                                    event.kind ===
                                                    'digital_expired'
                                                        ? 'text-destructive'
                                                        : 'text-primary'
                                                }
                                                title={event.title}
                                            >
                                                {eventDetails[event.kind].label}
                                                {(event.deadline ||
                                                    event.kind ===
                                                        'physical_returned') && (
                                                    <>
                                                        {' · '}
                                                        {deadlineFormatter.format(
                                                            new Date(
                                                                event.deadline ??
                                                                    event.timestamp *
                                                                        1000,
                                                            ),
                                                        )}{' '}
                                                        PHT
                                                    </>
                                                )}
                                            </NotificationRow>
                                        ))}
                                    </DropdownMenuGroup>
                                )}
                                <LoanUpdates
                                    label="Upcoming due dates"
                                    {...updates.upcomingLoans}
                                    items={upcomingLoans ?? []}
                                />
                                {requests.length > 0 && (
                                    <DropdownMenuGroup
                                        aria-label="Request updates"
                                        className="border-t border-border/70 px-1 py-1"
                                    >
                                        <DropdownMenuLabel className="py-0.5 text-xs text-muted-foreground">
                                            Request updates
                                        </DropdownMenuLabel>
                                        {requests.map((item) => {
                                            const status =
                                                requestStatuses[item.status];
                                            return (
                                                <NotificationRow
                                                    key={item.id}
                                                    href={item.href}
                                                    icon={status.icon}
                                                    tone={status.tone}
                                                    title={item.title}
                                                >
                                                    <span
                                                        className={cn(
                                                            'font-medium',
                                                            status.tone,
                                                        )}
                                                    >
                                                        {item.pickupDeadline
                                                            ? 'Ready for pickup'
                                                            : status.label}
                                                    </span>
                                                    {item.pickupDeadline && (
                                                        <>
                                                            {' '}
                                                            by{' '}
                                                            {notificationDate(
                                                                item.pickupDeadline,
                                                            )}
                                                        </>
                                                    )}
                                                </NotificationRow>
                                            );
                                        })}
                                    </DropdownMenuGroup>
                                )}
                                {!overdueLoans.length &&
                                    !upcomingLoans?.length &&
                                    !events.length &&
                                    !requests.length && (
                                        <p className="border-t px-3 py-3 text-sm text-muted-foreground">
                                            No borrowing updates yet.
                                        </p>
                                    )}
                            </>
                        )}
                    </div>
                )}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-1 border-t px-2 py-0.5">
                    {!historyOpen && (
                        <DropdownMenuItem
                            disabled={failed || clearableKeys.length === 0}
                            onSelect={(event) => {
                                event.preventDefault();
                                clearNotifications();
                            }}
                            className="min-h-9 cursor-pointer text-xs font-medium text-primary"
                        >
                            Clear notifications
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                        onSelect={(event) => {
                            event.preventDefault();
                            setHistoryOpen(!historyOpen);
                        }}
                        className="min-h-9 cursor-pointer text-xs font-medium text-primary"
                    >
                        {historyOpen
                            ? 'Back to notifications'
                            : 'Full notifications'}
                    </DropdownMenuItem>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function AppSidebarHeader({
    breadcrumbs = [],
    backLink,
    headerHeading,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    backLink?: HeaderBackLink;
    headerHeading?: HeaderHeading;
}) {
    const { auth, capabilities } = usePage().props;

    return (
        <header
            className={`relative z-10 flex shrink-0 items-center gap-2 border-b border-sidebar-border/50 px-6 shadow-sm shadow-black/10 transition-[width,height] ease-linear md:px-4 dark:shadow-black/30 ${
                headerHeading
                    ? 'min-h-16 py-2.5'
                    : 'h-16 group-has-data-[collapsible=icon]/sidebar-wrapper:h-12'
            }`}
        >
            <div className="flex min-w-0 items-center gap-2.5">
                <SidebarTrigger className="-ml-1 shrink-0" />
                {backLink && (
                    <>
                        <Separator orientation="vertical" className="h-4" />
                        <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="h-8 shrink-0 gap-1.5 px-2.5 text-muted-foreground hover:text-foreground"
                        >
                            <Link
                                href={backLink.href}
                                aria-label={backLink.label}
                            >
                                <ArrowLeft
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                <span
                                    className={
                                        headerHeading
                                            ? 'hidden sm:inline'
                                            : undefined
                                    }
                                >
                                    {backLink.label}
                                </span>
                            </Link>
                        </Button>
                    </>
                )}
                {headerHeading && (
                    <>
                        <Separator orientation="vertical" className="h-6" />
                        <div className="min-w-0">
                            <h1 className="text-lg leading-tight font-semibold tracking-tight wrap-anywhere text-foreground">
                                {headerHeading.title}
                            </h1>
                            {headerHeading.description && (
                                <p className="mt-0.5 text-xs leading-snug wrap-anywhere text-muted-foreground">
                                    {headerHeading.description}
                                </p>
                            )}
                        </div>
                    </>
                )}
                {!headerHeading && <Breadcrumbs breadcrumbs={breadcrumbs} />}
            </div>
            {capabilities.canViewBorrowingRequests && (
                <BorrowerNotificationBell
                    key={auth.user.id}
                    borrowerId={auth.user.id}
                />
            )}
        </header>
    );
}
