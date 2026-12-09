import { Search, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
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
import type { BookCategory, BookFilters } from '@/types/book';

type BookCatalogToolbarProps = {
    filters: BookFilters;
    categories: BookCategory[];
    years: number[];
    onFilterChange: (next: BookFilters) => void;
    onClearFilters: () => void;
    disabled?: boolean;
};

// Sentinel value because Radix SelectItem rejects empty string values.
const ALL_VALUE = 'all';

// PLBS Phase 3.2 (F7–F8): Labelled search and category/year/availability filter controls
// designed to sync with URL query parameters via the parent page.
export function BookCatalogToolbar({
    filters,
    categories,
    years,
    onFilterChange,
    onClearFilters,
    disabled = false,
}: BookCatalogToolbarProps) {
    const hasActiveFilters = Boolean(
        filters.search ||
            filters.category ||
            filters.year ||
            filters.availability,
    );

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onFilterChange(filters);
    };

    const selectedCategoryLabel = categories.find(
        (cat) => String(cat.id) === filters.category,
    )?.name;

    return (
        <section
            aria-label="Catalog search and filters"
            className="space-y-4 rounded-xl border border-border bg-card p-4"
        >
            <form
                onSubmit={handleSearchSubmit}
                className="grid gap-4 md:grid-cols-2 lg:grid-cols-5"
            >
                <div className="space-y-2 lg:col-span-2">
                    <Label htmlFor="catalog-search">Search catalog</Label>
                    <div className="relative flex gap-2">
                        <div className="relative flex-1">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                id="catalog-search"
                                type="search"
                                value={filters.search ?? ''}
                                onChange={(e) =>
                                    onFilterChange({
                                        ...filters,
                                        search: e.target.value,
                                    })
                                }
                                placeholder="Search by title or author"
                                className="h-11 pl-9"
                                disabled={disabled}
                            />
                        </div>
                        <Button
                            type="submit"
                            className="h-11"
                            disabled={disabled}
                        >
                            Search
                        </Button>
                    </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="catalog-category">Category</Label>
                    <Select
                        value={filters.category || ALL_VALUE}
                        onValueChange={(value) =>
                            onFilterChange({
                                ...filters,
                                category: value === ALL_VALUE ? '' : value,
                            })
                        }
                        disabled={disabled}
                    >
                        <SelectTrigger id="catalog-category" className="h-11 w-full">
                            <SelectValue placeholder="All categories" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL_VALUE}>
                                All categories
                            </SelectItem>
                            {categories.map((category) => (
                                <SelectItem
                                    key={category.id}
                                    value={String(category.id)}
                                >
                                    {category.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="catalog-year">Publication year</Label>
                    <Select
                        value={filters.year || ALL_VALUE}
                        onValueChange={(value) =>
                            onFilterChange({
                                ...filters,
                                year: value === ALL_VALUE ? '' : value,
                            })
                        }
                        disabled={disabled}
                    >
                        <SelectTrigger id="catalog-year" className="h-11 w-full">
                            <SelectValue placeholder="All years" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL_VALUE}>All years</SelectItem>
                            {years.map((year) => (
                                <SelectItem key={year} value={String(year)}>
                                    {year}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="catalog-availability">Availability</Label>
                    <Select
                        value={filters.availability || ALL_VALUE}
                        onValueChange={(value) =>
                            onFilterChange({
                                ...filters,
                                availability: value === ALL_VALUE ? '' : value,
                            })
                        }
                        disabled={disabled}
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
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="unavailable">
                                Unavailable
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </form>

            {hasActiveFilters && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-muted-foreground">
                            Active filters:
                        </span>
                        {filters.search && (
                            <Badge variant="secondary">
                                Search: {filters.search}
                            </Badge>
                        )}
                        {selectedCategoryLabel && (
                            <Badge variant="secondary">
                                Category: {selectedCategoryLabel}
                            </Badge>
                        )}
                        {filters.year && (
                            <Badge variant="secondary">
                                Year: {filters.year}
                            </Badge>
                        )}
                        {filters.availability && (
                            <Badge variant="secondary">
                                Availability: {filters.availability}
                            </Badge>
                        )}
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={onClearFilters}
                        disabled={disabled}
                    >
                        <X className="size-4" aria-hidden="true" />
                        Clear filters
                    </Button>
                </div>
            )}
        </section>
    );
}
