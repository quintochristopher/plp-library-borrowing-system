import { Head, Link, router } from '@inertiajs/react';
import { BookOpen, LayoutGrid, List } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AlertError from '@/components/alert-error';
import { BookCard } from '@/components/books/book-card';
import { BookCatalogToolbar } from '@/components/books/book-catalog-toolbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { BookCategory, BookFilters, PaginatedBooks } from '@/types/book';

type BooksIndexProps = {
    books?: PaginatedBooks;
    categories?: BookCategory[];
    years?: number[];
    filters?: BookFilters;
    error?: string | null;
};

const SEARCH_DEBOUNCE_MS = 300;

// PLBS Phase 3.2 (F6–F8): All-role book catalog page.
// Expects paginated catalog data and filter options from Inertia props;
// does not fake persistence with local demo records.
export default function BooksIndex({
    books,
    categories = [],
    years = [],
    filters: initialFilters = {},
    error = null,
}: BooksIndexProps) {
    const [filters, setFilters] = useState<BookFilters>(initialFilters);
    const [loading, setLoading] = useState(false);
    const [view, setView] = useState<'grid' | 'list'>(() =>
        typeof window !== 'undefined' &&
        window.localStorage.getItem('catalog-view') === 'list'
            ? 'list'
            : 'grid',
    );
    const changeView = (next: 'grid' | 'list') => {
        setView(next);
        window.localStorage.setItem('catalog-view', next);
    };
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, []);

    const hasActiveFilters = Boolean(
        filters.search ||
        filters.category ||
        filters.year ||
        filters.availability,
    );

    const requestCatalog = (next: BookFilters) => {
        const query: Record<string, string> = {};
        if (next.search) query.search = next.search;
        if (next.category) query.category = next.category;
        if (next.year) query.year = next.year;
        if (next.availability) query.availability = next.availability;

        // Reflect active search/filter state in the URL query string for reload and back/forward support.
        router.get('/books', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['books', 'filters'],
            onStart: () => setLoading(true),
            onFinish: () => setLoading(false),
        });
    };

    const handleSearchChange = (search: string) => {
        const next = { ...filters, search };
        setFilters(next);

        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        debounceRef.current = setTimeout(() => {
            requestCatalog(next);
        }, SEARCH_DEBOUNCE_MS);
    };

    const applyFilters = (next: BookFilters) => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }
        setFilters(next);
        requestCatalog(next);
    };

    const clearFilters = () => {
        applyFilters({});
    };

    const items = books?.data ?? [];

    return (
        <>
            <Head title="Book Catalog" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <BookCatalogToolbar
                    filters={filters}
                    categories={categories}
                    years={years}
                    onSearchChange={handleSearchChange}
                    onFilterChange={applyFilters}
                    onClearFilters={clearFilters}
                    loading={loading}
                />

                {error && (
                    <AlertError
                        title="Unable to load catalog"
                        errors={[error]}
                    />
                )}

                {!error && (
                    <div className="flex items-center justify-between gap-3">
                        <p
                            role="status"
                            className="text-sm text-muted-foreground"
                        >
                            {books ? (
                                <>
                                    <span className="font-semibold text-foreground">
                                        {books.total.toLocaleString()}
                                    </span>{' '}
                                    {books.total === 1 ? 'title' : 'titles'}
                                    {hasActiveFilters
                                        ? ' match your filters'
                                        : ' in the catalog'}
                                </>
                            ) : null}
                        </p>
                        <div
                            role="group"
                            aria-label="Layout"
                            className="inline-flex rounded-lg border bg-card p-0.5 shadow-xs"
                        >
                            {(
                                [
                                    ['grid', LayoutGrid, 'Grid view'],
                                    ['list', List, 'List view'],
                                ] as const
                            ).map(([value, Icon, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-label={label}
                                    aria-pressed={view === value}
                                    onClick={() => changeView(value)}
                                    className={cn(
                                        'rounded-md p-1.5 transition-colors',
                                        view === value
                                            ? 'bg-muted text-foreground'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    <Icon
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {loading && items.length === 0 ? (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {Array.from({ length: 10 }).map((_, index) => (
                            <Skeleton
                                key={index}
                                className="aspect-[3/5] w-full rounded-xl"
                            />
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                            <BookOpen
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <h2 className="text-lg font-semibold">
                                    {hasActiveFilters
                                        ? 'No matching books found'
                                        : 'No books in the catalog yet'}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {hasActiveFilters
                                        ? 'Try adjusting or clearing your search and filter criteria.'
                                        : 'Catalog titles will appear here once added by a librarian.'}
                                </p>
                            </div>
                            {hasActiveFilters && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-11"
                                    onClick={clearFilters}
                                >
                                    Clear all filters
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <div
                            aria-busy={loading}
                            className={cn(
                                'grid gap-4 transition-opacity duration-150',
                                view === 'grid'
                                    ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
                                    : 'grid-cols-1 lg:grid-cols-2',
                                loading ? 'opacity-60' : 'opacity-100',
                            )}
                        >
                            {items.map((book) => (
                                <BookCard
                                    key={book.id}
                                    book={book}
                                    layout={view}
                                    href={`/books/${book.id}`}
                                />
                            ))}
                        </div>

                        {books && books.last_page > 1 && books.links && (
                            <nav
                                aria-label="Catalog pagination"
                                className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4"
                            >
                                <p className="text-sm text-muted-foreground">
                                    Showing {books.from ?? 0}–{books.to ?? 0} of{' '}
                                    {books.total} titles
                                </p>
                                <div className="flex flex-wrap items-center gap-1">
                                    {books.links.map((link, index) => (
                                        <Button
                                            key={index}
                                            asChild={Boolean(link.url)}
                                            variant={
                                                link.active
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            size="sm"
                                            className="min-h-11"
                                            disabled={!link.url}
                                        >
                                            {link.url ? (
                                                <Link href={link.url}>
                                                    {link.label.replace(
                                                        /&laquo;|&raquo;/g,
                                                        '',
                                                    )}
                                                </Link>
                                            ) : (
                                                <span>
                                                    {link.label.replace(
                                                        /&laquo;|&raquo;/g,
                                                        '',
                                                    )}
                                                </span>
                                            )}
                                        </Button>
                                    ))}
                                </div>
                            </nav>
                        )}
                    </>
                )}
            </div>
        </>
    );
}

BooksIndex.layout = {
    headerHeading: {
        title: 'Book Catalog',
        description:
            'Browse available library titles, search by title or author, and filter by category, year, or availability.',
    },
};
