import { Loader2, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { BookCategory, BookFilters } from '@/types/book';

type BookCatalogToolbarProps = {
    filters: BookFilters;
    categories: BookCategory[];
    years: number[];
    onSearchChange: (search: string) => void;
    onFilterChange: (next: BookFilters) => void;
    onClearFilters: () => void;
    loading?: boolean;
};

// Sentinel value because Radix SelectItem rejects empty string values.
const ALL_VALUE = 'all';

function FilterChip({
    label,
    onRemove,
}: {
    label: string;
    onRemove: () => void;
}) {
    return (
        <span className="inline-flex items-center gap-1 rounded-full border bg-background py-0.5 pr-1 pl-2.5 text-xs font-medium">
            {label}
            <button
                type="button"
                onClick={onRemove}
                aria-label={`Remove ${label}`}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
                <X className="size-3" aria-hidden="true" />
            </button>
        </span>
    );
}

// PLBS Phase 3.2 (F7–F8): Live search, category pills, and year/availability
// filters synced with URL query parameters via the parent page.
export function BookCatalogToolbar({
    filters,
    categories,
    years,
    onSearchChange,
    onFilterChange,
    onClearFilters,
    loading = false,
}: BookCatalogToolbarProps) {
    const hasActiveFilters = Boolean(
        filters.search ||
        filters.category ||
        filters.year ||
        filters.availability,
    );
    const selectedCategoryLabel = categories.find(
        (cat) => String(cat.id) === filters.category,
    )?.name;

    return (
        <section
            aria-label="Catalog search and filters"
            className="space-y-4 rounded-xl border border-border/80 bg-card p-4 shadow-xs"
        >
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
                <div className="flex-1 space-y-1.5">
                    <Label
                        htmlFor="catalog-search"
                        className="text-xs text-muted-foreground"
                    >
                        Search catalog
                    </Label>
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            id="catalog-search"
                            type="search"
                            value={filters.search ?? ''}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search by title or author…"
                            className="h-11 rounded-lg pr-10 pl-10 text-sm"
                        />
                        {loading && (
                            <Loader2
                                className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
                                aria-hidden="true"
                            />
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 md:w-80">
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="catalog-year"
                            className="text-xs text-muted-foreground"
                        >
                            Publication year
                        </Label>
                        <Select
                            value={filters.year || ALL_VALUE}
                            onValueChange={(value) =>
                                onFilterChange({
                                    ...filters,
                                    year: value === ALL_VALUE ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger
                                id="catalog-year"
                                className="h-11 w-full"
                            >
                                <SelectValue placeholder="All years" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL_VALUE}>
                                    All years
                                </SelectItem>
                                {years.map((year) => (
                                    <SelectItem key={year} value={String(year)}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="catalog-availability"
                            className="text-xs text-muted-foreground"
                        >
                            Availability
                        </Label>
                        <Select
                            value={filters.availability || ALL_VALUE}
                            onValueChange={(value) =>
                                onFilterChange({
                                    ...filters,
                                    availability:
                                        value === ALL_VALUE ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger
                                id="catalog-availability"
                                className="h-11 w-full"
                            >
                                <SelectValue placeholder="All statuses" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL_VALUE}>
                                    All statuses
                                </SelectItem>
                                <SelectItem value="available">
                                    Available
                                </SelectItem>
                                <SelectItem value="unavailable">
                                    Unavailable
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {categories.length > 0 && (
                <div
                    role="group"
                    aria-label="Filter by category"
                    className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
                >
                    {[
                        { id: '', name: 'All categories' },
                        ...categories.map((c) => ({
                            id: String(c.id),
                            name: c.name,
                        })),
                    ].map((category) => {
                        const active = (filters.category ?? '') === category.id;

                        return (
                            <button
                                key={category.id || 'all'}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                    onFilterChange({
                                        ...filters,
                                        category: category.id,
                                    })
                                }
                                className={cn(
                                    'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
                                    active
                                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                                        : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground',
                                )}
                            >
                                {category.name}
                            </button>
                        );
                    })}
                </div>
            )}

            {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <span className="text-xs font-medium text-muted-foreground">
                        Active filters:
                    </span>
                    {filters.search && (
                        <FilterChip
                            label={`“${filters.search}”`}
                            onRemove={() =>
                                onFilterChange({ ...filters, search: '' })
                            }
                        />
                    )}
                    {selectedCategoryLabel && (
                        <FilterChip
                            label={selectedCategoryLabel}
                            onRemove={() =>
                                onFilterChange({ ...filters, category: '' })
                            }
                        />
                    )}
                    {filters.year && (
                        <FilterChip
                            label={filters.year}
                            onRemove={() =>
                                onFilterChange({ ...filters, year: '' })
                            }
                        />
                    )}
                    {filters.availability && (
                        <FilterChip
                            label={
                                filters.availability === 'available'
                                    ? 'Available'
                                    : 'Unavailable'
                            }
                            onRemove={() =>
                                onFilterChange({ ...filters, availability: '' })
                            }
                        />
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="ml-auto h-8 text-xs"
                        onClick={onClearFilters}
                    >
                        Clear all
                    </Button>
                </div>
            )}
        </section>
    );
}
