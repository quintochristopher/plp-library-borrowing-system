import { useId } from 'react';
import { ReportQueryForm } from '@/components/reports/report-query-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HistoryFilters } from '@/types/reporting';

// F30: History dates refer to the original release date. Only the librarian
// view renders a search field. The borrower route always scopes by session user.
export function HistoryFilterBar({
    filters,
    url,
    loading,
    staff,
}: {
    filters: HistoryFilters;
    url?: string;
    loading?: boolean;
    staff: boolean;
}) {
    const id = useId();
    return (
        <ReportQueryForm
            label="History filters"
            url={url}
            disabled={loading}
            key={JSON.stringify([
                filters.start_date,
                filters.end_date,
                filters.status,
                staff ? filters.search : undefined,
            ])}
        >
            <div className="space-y-2">
                <Label htmlFor={`${id}-status`}>Loan status</Label>
                <select
                    id={`${id}-status`}
                    name="status"
                    defaultValue={filters.status ?? ''}
                    className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <option value="">All statuses</option>
                    <option value="borrowed">Borrowed</option>
                    <option value="overdue">Overdue</option>
                    <option value="returned">Returned</option>
                </select>
            </div>
            <div className="space-y-2">
                <Label htmlFor={`${id}-start`}>Borrowed from</Label>
                <Input
                    id={`${id}-start`}
                    name="start_date"
                    type="date"
                    defaultValue={filters.start_date}
                    className="h-11"
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor={`${id}-end`}>Borrowed through</Label>
                <Input
                    id={`${id}-end`}
                    name="end_date"
                    type="date"
                    defaultValue={filters.end_date}
                    className="h-11"
                />
            </div>
            {staff && (
                <div className="space-y-2">
                    <Label htmlFor={`${id}-search`}>
                        Borrower, title, or accession number
                    </Label>
                    <Input
                        id={`${id}-search`}
                        name="search"
                        type="search"
                        defaultValue={filters.search}
                        className="h-11"
                    />
                </div>
            )}
        </ReportQueryForm>
    );
}
