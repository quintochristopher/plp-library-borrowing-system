import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import AlertError from '@/components/alert-error';
import Heading from '@/components/heading';
import { InventoryFilterBar } from '@/components/inventory/inventory-filter-bar';
import { InventorySummaryCards } from '@/components/inventory/inventory-summary-cards';
import { PhysicalBookCopyTable } from '@/components/inventory/physical-book-copy-table';
import { Button } from '@/components/ui/button';
import type {
    InventoryFilters,
    InventorySummary,
    PaginatedInventoryCopies,
} from '@/types/inventory';

const SEARCH_DEBOUNCE_MS = 300;

type Props = {
    inventoryUrl?: string;
    summary?: InventorySummary;
    copies?: PaginatedInventoryCopies;
    filters?: InventoryFilters;
    loading?: boolean;
    error?: string | null;
};

// F25/F27: Server props provide overall status totals and separately paginated
// filter results. GET visits keep results shareable through the URL.
export default function LibrarianInventoryIndex({
    inventoryUrl,
    summary,
    copies,
    filters = {},
    loading = false,
    error,
}: Props) {
    const [visiting, setVisiting] = useState(false);
    const [draftFilters, setDraftFilters] = useState(filters);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
        undefined,
    );
    const cancelRequest = useRef<(() => void) | null>(null);
    const busy = loading || visiting;
    const hasFilters = Boolean(
        filters.search || filters.status || filters.condition,
    );

    useEffect(() => {
        if (!inventoryUrl) return;

        function cancelPendingFilters() {
            clearTimeout(searchTimer.current);
            cancelRequest.current?.();
        }

        const inventoryPath = new URL(inventoryUrl, window.location.href)
            .pathname;
        const stopListening = router.on('before', ({ detail: { visit } }) => {
            if (!visit.prefetch && visit.url.pathname !== inventoryPath) {
                cancelPendingFilters();
                setVisiting(false);
            }
        });
        window.addEventListener('popstate', cancelPendingFilters);

        return () => {
            stopListening();
            window.removeEventListener('popstate', cancelPendingFilters);
            cancelPendingFilters();
        };
    }, [inventoryUrl]);

    function finishVisit() {
        cancelRequest.current = null;
        setVisiting(false);
    }

    function requestFilters({ search, status, condition }: InventoryFilters) {
        clearTimeout(searchTimer.current);
        if (!inventoryUrl || loading) return;

        const query = search?.trim();

        router.get(
            inventoryUrl,
            {
                ...(query ? { search: query } : {}),
                ...(status ? { status } : {}),
                ...(condition ? { condition } : {}),
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['copies', 'filters'],
                onCancelToken: (token) => {
                    cancelRequest.current = token.cancel;
                },
                onStart: () => setVisiting(true),
                onFinish: finishVisit,
            },
        );
    }

    function changeSearch(search: string) {
        clearTimeout(searchTimer.current);
        cancelRequest.current?.();
        const nextFilters = { ...draftFilters, search };
        setDraftFilters(nextFilters);
        setVisiting(true);
        searchTimer.current = setTimeout(() => {
            requestFilters(nextFilters);
        }, SEARCH_DEBOUNCE_MS);
    }

    function changeFilters(nextFilters: InventoryFilters) {
        setDraftFilters(nextFilters);
        requestFilters(nextFilters);
    }

    return (
        <>
            <Head title="Inventory" />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <Heading
                    title="Inventory"
                    description="Monitor the status and condition of physical book copies."
                />
                <InventorySummaryCards summary={summary} loading={loading} />
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold">
                        Physical book copies
                    </h2>
                    <InventoryFilterBar
                        filters={draftFilters}
                        disabled={!inventoryUrl || loading}
                        canClear={
                            hasFilters ||
                            Boolean(
                                draftFilters.search ||
                                draftFilters.status ||
                                draftFilters.condition,
                            )
                        }
                        onSearchChange={changeSearch}
                        onFilterChange={changeFilters}
                    />
                    <p role="status" className="text-sm text-muted-foreground">
                        {busy
                            ? 'Loading inventory…'
                            : !error && copies
                              ? `${copies.total.toLocaleString()} ${copies.total === 1 ? 'copy' : 'copies'} found`
                              : ''}
                    </p>
                    <section
                        aria-label="Inventory results"
                        aria-busy={busy}
                        className="space-y-4"
                    >
                        {error ? (
                            <AlertError
                                title="Unable to load inventory"
                                errors={[error]}
                            />
                        ) : (
                            <>
                                <PhysicalBookCopyTable
                                    copies={copies?.data}
                                    showBook
                                    loading={loading}
                                    emptyMessage={
                                        hasFilters
                                            ? 'No copies match the current filters.'
                                            : 'No physical copies have been registered.'
                                    }
                                />
                                {!loading && copies && copies.last_page > 1 && (
                                    <nav
                                        aria-label="Inventory pagination"
                                        className="flex flex-wrap items-center gap-3"
                                    >
                                        <span className="text-sm text-muted-foreground">
                                            Page {copies.current_page} of{' '}
                                            {copies.last_page}
                                        </span>
                                        {(
                                            [
                                                [
                                                    'Previous',
                                                    copies.prev_page_url,
                                                ],
                                                ['Next', copies.next_page_url],
                                            ] as const
                                        ).map(([label, url]) =>
                                            url ? (
                                                <Button
                                                    key={label}
                                                    asChild
                                                    variant="outline"
                                                    className="h-11"
                                                >
                                                    <Link
                                                        href={url}
                                                        preserveState
                                                        preserveScroll
                                                        onBefore={() => !busy}
                                                        onCancelToken={(
                                                            token,
                                                        ) => {
                                                            cancelRequest.current =
                                                                token.cancel;
                                                        }}
                                                        onStart={() =>
                                                            setVisiting(true)
                                                        }
                                                        onFinish={finishVisit}
                                                    >
                                                        {label}
                                                    </Link>
                                                </Button>
                                            ) : (
                                                <Button
                                                    key={label}
                                                    type="button"
                                                    variant="outline"
                                                    className="h-11"
                                                    disabled
                                                >
                                                    {label}
                                                </Button>
                                            ),
                                        )}
                                    </nav>
                                )}
                            </>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}
