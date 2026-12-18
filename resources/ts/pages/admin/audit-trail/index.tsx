import { Head, router } from '@inertiajs/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import { AuditLogDetailsDialog } from '@/components/admin/audit-trail/audit-log-details-dialog';
import { AuditLogFiltersBar } from '@/components/admin/audit-trail/audit-log-filters';
import { AuditLogTable } from '@/components/admin/audit-trail/audit-log-table';
import { GenerateAuditReportDialog } from '@/components/admin/audit-trail/generate-audit-report-dialog';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type {
    AuditLogEntry,
    AuditLogFilters,
    AuditTrailPageProps,
} from '@/types/audit-log';

const SEARCH_DEBOUNCE_MS = 300;

const EMPTY_FILTERS: AuditLogFilters = {
    search: '',
    user_id: 'all',
    module: 'all',
    action_category: 'all',
    status: 'all',
    start_date: '',
    end_date: '',
};

export default function AuditTrailIndex({
    indexUrl,
    reportUrl,
    logs,
    filters,
    options,
    summary,
    errorMessage,
}: AuditTrailPageProps) {
    const [activeFilters, setActiveFilters] =
        useState<AuditLogFilters>(filters);
    const [loading, setLoading] = useState(false);
    const [inspectingLog, setInspectingLog] = useState<AuditLogEntry | null>(
        null,
    );
    const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
        undefined,
    );
    const cancelRequest = useRef<(() => void) | null>(null);

    useEffect(() => {
        setActiveFilters(filters);
    }, [filters]);

    useEffect(() => {
        function cancelPendingFilters() {
            clearTimeout(searchTimer.current);
            cancelRequest.current?.();
        }

        const indexPath = new URL(indexUrl, window.location.href).pathname;
        const stopListening = router.on('before', ({ detail: { visit } }) => {
            if (!visit.prefetch && visit.url.pathname !== indexPath) {
                cancelPendingFilters();
                setLoading(false);
            }
        });
        window.addEventListener('popstate', cancelPendingFilters);

        return () => {
            stopListening();
            window.removeEventListener('popstate', cancelPendingFilters);
            cancelPendingFilters();
        };
    }, [indexUrl]);

    function buildQueryParams(next: AuditLogFilters): Record<string, string> {
        const params: Record<string, string> = {};

        if (next.search.trim() !== '') {
            params.search = next.search.trim();
        }
        if (next.user_id !== 'all' && next.user_id !== '') {
            params.user_id = next.user_id;
        }
        if (next.module !== 'all' && next.module !== '') {
            params.module = next.module;
        }
        if (next.action_category !== 'all' && next.action_category !== '') {
            params.action_category = next.action_category;
        }
        if (next.status !== 'all' && next.status !== '') {
            params.status = next.status;
        }
        if (next.start_date !== '') {
            params.start_date = next.start_date;
        }
        if (next.end_date !== '') {
            params.end_date = next.end_date;
        }

        return params;
    }

    function requestFilters(next: AuditLogFilters) {
        clearTimeout(searchTimer.current);
        router.get(indexUrl, buildQueryParams(next), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['logs', 'filters', 'summary'],
            onCancelToken: (token) => {
                cancelRequest.current = token.cancel;
            },
            onStart: () => setLoading(true),
            onFinish: () => {
                cancelRequest.current = null;
                setLoading(false);
            },
        });
    }

    function handleSearchChange(nextSearch: string) {
        const nextFilters = { ...activeFilters, search: nextSearch };
        setActiveFilters(nextFilters);
        clearTimeout(searchTimer.current);
        cancelRequest.current?.();
        setLoading(true);
        searchTimer.current = setTimeout(() => {
            requestFilters(nextFilters);
        }, SEARCH_DEBOUNCE_MS);
    }

    function handleFilterChange<K extends keyof AuditLogFilters>(
        key: K,
        value: AuditLogFilters[K],
    ) {
        const nextFilters = { ...activeFilters, [key]: value };
        setActiveFilters(nextFilters);
        requestFilters(nextFilters);
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        requestFilters(activeFilters);
    }

    function handleClear() {
        setActiveFilters(EMPTY_FILTERS);
        requestFilters(EMPTY_FILTERS);
    }

    return (
        <>
            <Head title="Audit Trail" />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                        Export filtered activity summaries and detailed records
                        as an official PDF report.
                    </p>
                    <GenerateAuditReportDialog
                        reportUrl={reportUrl}
                        currentFilters={activeFilters}
                    />
                </div>

                <section
                    aria-label="Audit trail summary"
                    className="grid gap-4 sm:grid-cols-3"
                >
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Matching Events
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold tabular-nums">
                                {summary.matching.toLocaleString()}
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Events Today (PHT)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold tabular-nums">
                                {summary.today.toLocaleString()}
                            </p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Failed Events (Filtered)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-semibold tabular-nums">
                                {summary.failed.toLocaleString()}
                            </p>
                        </CardContent>
                    </Card>
                </section>

                <AuditLogFiltersBar
                    filters={activeFilters}
                    options={options}
                    loading={loading}
                    onSearchChange={handleSearchChange}
                    onFilterChange={handleFilterChange}
                    onSubmit={handleSubmit}
                    onClear={handleClear}
                />

                {errorMessage && (
                    <AlertError
                        title="Unable to load audit logs"
                        errors={[errorMessage]}
                    />
                )}

                <section
                    aria-label="Audit trail records"
                    aria-busy={loading}
                    className="space-y-4"
                >
                    {loading ? (
                        <div className="space-y-3">
                            <p
                                role="status"
                                className="text-sm text-muted-foreground"
                            >
                                Loading audit logs…
                            </p>
                            <Skeleton
                                aria-hidden="true"
                                className="h-48 w-full"
                            />
                        </div>
                    ) : logs.data.length === 0 ? (
                        <div className="rounded-lg border bg-card px-6 py-12 text-center">
                            <p className="text-sm font-medium">
                                No audit logs match the current filters.
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Try adjusting your search query, module,
                                activity type, or date range.
                            </p>
                        </div>
                    ) : (
                        <>
                            <p
                                role="status"
                                className="text-sm text-muted-foreground"
                            >
                                Showing {logs.data.length.toLocaleString()} of{' '}
                                {logs.total.toLocaleString()} audit{' '}
                                {logs.total === 1 ? 'entry' : 'entries'}.
                            </p>
                            <AuditLogTable
                                logs={logs.data}
                                onInspect={setInspectingLog}
                            />
                            <ResultsPagination
                                page={logs}
                                label="Audit trail pagination"
                            />
                        </>
                    )}
                </section>
            </div>

            {inspectingLog && (
                <AuditLogDetailsDialog
                    log={inspectingLog}
                    open
                    onOpenChange={(open) => {
                        if (!open) {
                            setInspectingLog(null);
                        }
                    }}
                />
            )}
        </>
    );
}

AuditTrailIndex.layout = {
    headerHeading: {
        title: 'Audit Trail',
        description:
            'Review immutable activity logs across authentication, accounts, catalog, circulation, and reports.',
    },
};
