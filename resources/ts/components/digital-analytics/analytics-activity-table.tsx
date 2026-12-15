import { Link } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Download,
    Eye,
    FileSearch,
    Search,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type {
    DigitalActivityRecord,
    DigitalActivitySortColumn,
    DigitalActivityTypeFilter,
    DigitalAnalyticsFilters,
} from '@/types/digital-analytics';
import type { ReportPagination } from '@/types/reporting';

type AnalyticsActivityTableProps = {
    activities: ReportPagination & {
        from?: number | null;
        to?: number | null;
        per_page?: number;
        data: DigitalActivityRecord[];
    };
    filters: DigitalAnalyticsFilters;
    loading: boolean;
    onFilterChange: (patch: Partial<DigitalAnalyticsFilters>) => void;
};

const TYPE_OPTIONS: { value: DigitalActivityTypeFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'view', label: 'Views' },
    { value: 'download', label: 'Downloads' },
];

function SortButton({
    column,
    label,
    currentSort,
    currentDirection,
    onSort,
}: {
    column: DigitalActivitySortColumn;
    label: string;
    currentSort: DigitalActivitySortColumn;
    currentDirection: 'asc' | 'desc';
    onSort: (column: DigitalActivitySortColumn) => void;
}) {
    const isActive = currentSort === column;

    return (
        <button
            type="button"
            onClick={() => onSort(column)}
            className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"
        >
            <span>{label}</span>
            {isActive ? (
                currentDirection === 'asc' ? (
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                ) : (
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                )
            ) : (
                <ArrowUpDown
                    className="size-3.5 text-muted-foreground/60"
                    aria-hidden="true"
                />
            )}
        </button>
    );
}

export function AnalyticsActivityTable({
    activities,
    filters,
    loading,
    onFilterChange,
}: AnalyticsActivityTableProps) {
    const [searchInput, setSearchInput] = useState(filters.search);

    useEffect(() => {
        setSearchInput(filters.search);
    }, [filters.search]);

    const handleSearchSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        onFilterChange({ search: searchInput.trim() });
    };

    const handleClearSearch = () => {
        setSearchInput('');
        onFilterChange({ search: '' });
    };

    const handleSort = (column: DigitalActivitySortColumn) => {
        const nextDirection =
            filters.sort === column && filters.direction === 'desc'
                ? 'asc'
                : 'desc';
        onFilterChange({ sort: column, direction: nextDirection });
    };

    return (
        <section
            aria-labelledby="digital-analytics-records-heading"
            aria-busy={loading}
            className="space-y-3"
        >
            <Card className="gap-4 py-4 shadow-none">
                <CardHeader className="flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2
                            id="digital-analytics-records-heading"
                            className="text-base font-semibold"
                        >
                            Activity Records
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            {activities.total.toLocaleString()}{' '}
                            {activities.total === 1 ? 'record' : 'records'}{' '}
                            matching current filters
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div
                            role="group"
                            aria-label="Filter by activity type"
                            className="inline-flex rounded-md bg-muted p-0.5"
                        >
                            {TYPE_OPTIONS.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    disabled={loading}
                                    aria-pressed={filters.type === option.value}
                                    onClick={() =>
                                        onFilterChange({ type: option.value })
                                    }
                                    className="min-h-8 rounded-sm px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs"
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>

                        <form
                            onSubmit={handleSearchSubmit}
                            className="flex items-center gap-1.5"
                        >
                            <div className="relative">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <Input
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) =>
                                        setSearchInput(e.target.value)
                                    }
                                    placeholder="Search book or user..."
                                    aria-label="Search by book title or user"
                                    className="h-9 w-52 pr-8 pl-8 text-xs sm:w-64"
                                />
                                {searchInput && (
                                    <button
                                        type="button"
                                        onClick={handleClearSearch}
                                        aria-label="Clear search"
                                        className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                )}
                            </div>
                            <Button
                                type="submit"
                                variant="outline"
                                size="sm"
                                disabled={loading}
                                className="h-9"
                            >
                                Search
                            </Button>
                        </form>
                    </div>
                </CardHeader>

                <CardContent className="space-y-4 px-4">
                    {loading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton key={index} className="h-11 w-full" />
                            ))}
                        </div>
                    ) : activities.data.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 py-12 text-center">
                            <FileSearch
                                className="size-8 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <p className="text-sm font-medium text-foreground">
                                No digital activity records found
                            </p>
                            <p className="max-w-sm text-xs text-muted-foreground">
                                Try expanding the date range or clearing your
                                search and activity type filters.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto rounded-lg border border-border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>
                                                <SortButton
                                                    column="book_title"
                                                    label="Book Title"
                                                    currentSort={filters.sort}
                                                    currentDirection={
                                                        filters.direction
                                                    }
                                                    onSort={handleSort}
                                                />
                                            </TableHead>
                                            <TableHead>
                                                <SortButton
                                                    column="user_name"
                                                    label="User"
                                                    currentSort={filters.sort}
                                                    currentDirection={
                                                        filters.direction
                                                    }
                                                    onSort={handleSort}
                                                />
                                            </TableHead>
                                            <TableHead>
                                                <SortButton
                                                    column="activity_type"
                                                    label="Activity Type"
                                                    currentSort={filters.sort}
                                                    currentDirection={
                                                        filters.direction
                                                    }
                                                    onSort={handleSort}
                                                />
                                            </TableHead>
                                            <TableHead className="text-right">
                                                <SortButton
                                                    column="occurred_at"
                                                    label="Date and Time"
                                                    currentSort={filters.sort}
                                                    currentDirection={
                                                        filters.direction
                                                    }
                                                    onSort={handleSort}
                                                />
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {activities.data.map((record) => (
                                            <TableRow key={record.id}>
                                                <TableCell className="max-w-xs">
                                                    <Link
                                                        href={record.book.href}
                                                        className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                                                        title={
                                                            record.book.title
                                                        }
                                                    >
                                                        {record.book.title}
                                                    </Link>
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {record.book.author}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="font-medium text-foreground">
                                                        {record.user.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground capitalize">
                                                        {record.user.student_id
                                                            ? `ID: ${record.user.student_id}`
                                                            : (record.user
                                                                  .role ??
                                                              'User')}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {record.activity_type ===
                                                    'download' ? (
                                                        <Badge
                                                            variant="secondary"
                                                            className="gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                                        >
                                                            <Download
                                                                className="size-3"
                                                                aria-hidden="true"
                                                            />
                                                            Download
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="secondary"
                                                            className="gap-1 bg-primary/10 text-primary"
                                                        >
                                                            <Eye
                                                                className="size-3"
                                                                aria-hidden="true"
                                                            />
                                                            View
                                                        </Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                                                    {
                                                        record.occurred_at_formatted
                                                    }
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-xs text-muted-foreground tabular-nums">
                                    Showing{' '}
                                    <span className="font-medium text-foreground">
                                        {(
                                            activities.from ?? 1
                                        ).toLocaleString()}
                                    </span>
                                    &ndash;
                                    <span className="font-medium text-foreground">
                                        {(
                                            activities.to ??
                                            activities.data.length
                                        ).toLocaleString()}
                                    </span>{' '}
                                    of{' '}
                                    <span className="font-medium text-foreground">
                                        {activities.total.toLocaleString()}
                                    </span>{' '}
                                    records
                                </p>

                                <ResultsPagination
                                    page={activities}
                                    label="Digital activity records pagination"
                                />
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </section>
    );
}
