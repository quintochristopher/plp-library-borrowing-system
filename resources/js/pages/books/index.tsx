import { Head, Link, router } from '@inertiajs/react';
import { BookOpen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AlertError from '@/components/alert-error';
import { BookCard } from '@/components/books/book-card';
import { BookCatalogToolbar } from '@/components/books/book-catalog-toolbar';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
                <Heading
                    title="Book Catalog"
                    description="Browse available library titles, search by title or author, and filter by category, year, or availability."
                />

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

                {items.length === 0 ? (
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
                            className={`grid grid-cols-2 gap-4 transition-opacity duration-150 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 ${
                                loading ? 'opacity-60' : 'opacity-100'
                            }`}
                        >
                            {items.map((book) => (
                                <BookCard
                                    key={book.id}
                                    book={book}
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
