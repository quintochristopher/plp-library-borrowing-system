import { Head, Link, router } from '@inertiajs/react';
import { useRef, useState } from 'react';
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
    const resultsStatus = useRef<HTMLParagraphElement>(null);
    const busy = loading || visiting;
    const hasFilters = Boolean(
        filters.search || filters.status || filters.condition,
    );

    function applyFilters({ search, status, condition }: InventoryFilters) {
        if (!inventoryUrl || busy) return;

        router.get(
            inventoryUrl,
            {
                ...(search ? { search } : {}),
                ...(status ? { status } : {}),
                ...(condition ? { condition } : {}),
            },
            {
                preserveState: true,
                preserveScroll: true,
                onStart: () => setVisiting(true),
                onSuccess: () => resultsStatus.current?.focus(),
                onFinish: () => setVisiting(false),
            },
        );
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
                        key={JSON.stringify([
                            filters.search,
                            filters.status,
                            filters.condition,
                        ])}
                        filters={filters}
                        disabled={!inventoryUrl || busy}
                        onApply={applyFilters}
                    />
                    <p
                        ref={resultsStatus}
                        tabIndex={-1}
                        role="status"
                        className="text-sm text-muted-foreground"
                    >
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
                                                        onStart={() =>
                                                            setVisiting(true)
                                                        }
                                                        onFinish={() =>
                                                            setVisiting(false)
                                                        }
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
