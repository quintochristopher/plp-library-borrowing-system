import { Head } from '@inertiajs/react';
import { useId } from 'react';
import AlertError from '@/components/alert-error';
import { InventorySummaryCards } from '@/components/inventory/inventory-summary-cards';
import { GenerateLibraryReportDialog } from '@/components/reports/generate-library-report-dialog';
import { InventoryReportTable } from '@/components/reports/inventory-report-table';
import { ReportQueryForm } from '@/components/reports/report-query-form';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { copyStatuses } from '@/types/inventory';
import type { InventoryReportProps } from '@/types/reporting';

const selectClass =
    'h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring';

// F32: Read current physical inventory from the administrator controller. A status
// filter matches titles with that status, while the breakdown counts all copies
// on those titles. The current schema does not support historical snapshots.
export default function AdminInventoryReport({
    reportUrl,
    pdfUrl,
    filters = {},
    categories,
    scope,
    asOf,
    summary,
    rows,
    loading,
    error,
}: InventoryReportProps) {
    const id = useId();
    const categoryLabel = filters.category
        ? (categories?.find(({ value }) => value === String(filters.category))
              ?.label ?? 'Unknown category')
        : 'All categories';
    return (
        <>
            <Head title="Inventory reports" />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <ReportQueryForm
                    label="Inventory report filters"
                    url={reportUrl}
                    disabled={loading}
                    action={
                        pdfUrl && (
                            <GenerateLibraryReportDialog
                                title="Inventory Report"
                                url={pdfUrl}
                                disabled={Boolean(error)}
                                filters={[
                                    {
                                        label: 'Book title',
                                        value:
                                            filters.search?.trim() ||
                                            'Any title',
                                    },
                                    {
                                        label: 'Category',
                                        value: categoryLabel,
                                    },
                                    {
                                        label: 'Copy status',
                                        value: filters.status
                                            ? filters.status[0].toUpperCase() +
                                              filters.status.slice(1)
                                            : 'All statuses',
                                    },
                                ]}
                            />
                        )
                    }
                >
                    <div className="min-w-0 space-y-2">
                        <Label htmlFor={`${id}-title`}>Book title</Label>
                        <Input
                            id={`${id}-title`}
                            name="search"
                            type="search"
                            maxLength={255}
                            defaultValue={filters.search}
                            className="h-11"
                        />
                    </div>
                    {categories && (
                        <div className="min-w-0 space-y-2">
                            <Label htmlFor={`${id}-category`}>Category</Label>
                            <select
                                id={`${id}-category`}
                                name="category"
                                className={selectClass}
                                defaultValue={filters.category ?? ''}
                            >
                                <option value="">All categories</option>
                                {categories.map(({ value, label }) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    <div className="min-w-0 space-y-2">
                        <Label htmlFor={`${id}-status`}>
                            Titles with copy status
                        </Label>
                        <select
                            id={`${id}-status`}
                            name="status"
                            className={selectClass}
                            defaultValue={filters.status ?? ''}
                        >
                            <option value="">All statuses</option>
                            {copyStatuses.map((status) => (
                                <option key={status} value={status}>
                                    {status[0].toUpperCase() + status.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>
                </ReportQueryForm>
                {(scope || asOf) && (
                    <div className="space-y-1 text-sm text-muted-foreground">
                        {scope && <p>{scope}</p>}
                        {asOf && <p>As of {asOf}</p>}
                    </div>
                )}
                {error ? (
                    <AlertError
                        title="Unable to load the inventory report"
                        errors={[error]}
                    />
                ) : (
                    <>
                        <section
                            aria-labelledby="inventory-report-totals"
                            className="space-y-3"
                        >
                            <h2
                                id="inventory-report-totals"
                                className="text-lg font-semibold"
                            >
                                Totals across matching titles
                            </h2>
                            <InventorySummaryCards
                                summary={summary}
                                loading={loading}
                            />
                        </section>
                        <section
                            aria-labelledby="inventory-report-rows"
                            aria-busy={loading}
                            className="space-y-3"
                        >
                            <h2
                                id="inventory-report-rows"
                                className="text-lg font-semibold"
                            >
                                Copies by title
                            </h2>
                            {loading ? (
                                <>
                                    <p
                                        role="status"
                                        className="text-sm text-muted-foreground"
                                    >
                                        Loading inventory…
                                    </p>
                                    <Skeleton
                                        aria-hidden="true"
                                        className="h-28 w-full"
                                    />
                                </>
                            ) : rows ? (
                                <>
                                    <p
                                        role="status"
                                        className="text-sm text-muted-foreground"
                                    >
                                        {rows.total.toLocaleString()}{' '}
                                        {rows.total === 1 ? 'title' : 'titles'}{' '}
                                        found
                                    </p>
                                    <InventoryReportTable rows={rows.data} />
                                    <ResultsPagination
                                        page={rows}
                                        label="Inventory report pagination"
                                    />
                                </>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Inventory breakdown is unavailable.
                                </p>
                            )}
                        </section>
                    </>
                )}
            </div>
        </>
    );
}

AdminInventoryReport.layout = {
    headerHeading: {
        title: 'Inventory Reports',
        description: 'Review current physical copy counts by title.',
    },
};
