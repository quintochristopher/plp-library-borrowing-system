import { Head, Link, router, usePage } from '@inertiajs/react';
import { BookOpen, Plus } from 'lucide-react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { ArchiveBookDialog } from '@/components/books/archive-book-dialog';
import { BookTable } from '@/components/books/book-table';
import { ResultsPagination } from '@/components/reports/results-pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useDebouncedPageSearch } from '@/hooks/use-debounced-page-search';
import { Skeleton } from '@/components/ui/skeleton';
import type { Book, BookPermissions, PaginatedBooks } from '@/types/book';

type LibrarianBooksIndexProps = {
    books?: PaginatedBooks;
    search?: string;
    showArchived?: boolean;
    permissions?: BookPermissions;
    // F24: The controller supplies authorized copy-management URLs by book ID.
    copyManagementUrls?: Record<number, string>;
    error?: string | null;
};

// PLBS Phase 3.2 (F10): Librarian book management list with add, view, edit, and archive actions.
export default function LibrarianBooksIndex({
    books,
    search: appliedSearch = '',
    showArchived = false,
    permissions = {},
    copyManagementUrls,
    error = null,
}: LibrarianBooksIndexProps) {
    const [selectedBook, setSelectedBook] = useState<Book | null>(null);
    const [savingArchiveState, setSavingArchiveState] = useState(false);
    const [loading, setLoading] = useState(false);
    const { capabilities } = usePage().props;

    const canSearch = capabilities.canManageCategories;
    const { search, changeSearch } = useDebouncedPageSearch(
        '/librarian/books',
        appliedSearch,
        showArchived ? { archived: '1' } : {},
    );

    const items = books?.data ?? [];

    const toggleArchivedView = (nextArchived: boolean) => {
        router.get(
            '/librarian/books',
            {
                ...(nextArchived ? { archived: '1' } : {}),
                ...(canSearch && search.trim()
                    ? { search: search.trim() }
                    : {}),
            },
            {
                preserveState: true,
                replace: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
            },
        );
    };

    const handleConfirmArchiveState = () => {
        if (!selectedBook) return;

        const url = `/librarian/books/${selectedBook.id}`;
        router.visit(selectedBook.is_archived ? `${url}/restore` : url, {
            method: selectedBook.is_archived ? 'patch' : 'delete',
            preserveState: true,
            onStart: () => setSavingArchiveState(true),
            onSuccess: () => setSelectedBook(null),
            onFinish: () => setSavingArchiveState(false),
        });
    };

    return (
        <>
            <Head title="Manage Books" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    {canSearch && (
                        <Input
                            type="search"
                            aria-label="Search books"
                            placeholder="Search books"
                            className="h-11 w-full sm:w-72"
                            maxLength={255}
                            value={search}
                            onChange={(event) =>
                                changeSearch(event.target.value)
                            }
                        />
                    )}
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant={showArchived ? 'secondary' : 'outline'}
                            className="h-11"
                            onClick={() => toggleArchivedView(!showArchived)}
                            disabled={loading}
                        >
                            {showArchived
                                ? 'Showing archived'
                                : 'Show archived'}
                        </Button>
                        {permissions.canCreate && (
                            <Button asChild className="h-11">
                                <Link href="/librarian/books/create">
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Add book
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {error && (
                    <AlertError title="Unable to load books" errors={[error]} />
                )}

                {loading ? (
                    <Card className="p-4">
                        <div className="space-y-3">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton key={index} className="h-12 w-full" />
                            ))}
                        </div>
                    </Card>
                ) : items.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                            <BookOpen
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <h2 className="text-lg font-semibold">
                                    {appliedSearch
                                        ? 'No books match your search'
                                        : showArchived
                                          ? 'No archived books'
                                          : 'No books found'}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {appliedSearch
                                        ? 'Try a different search or clear the search field.'
                                        : showArchived
                                          ? 'Archived titles will appear here when removed from the active catalog.'
                                          : permissions.canCreate
                                            ? 'Add your first book to populate the library catalog.'
                                            : 'Catalog titles will appear here when available.'}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <BookTable
                        books={items}
                        getViewHref={(book) => `/books/${book.id}`}
                        getEditHref={(book) =>
                            `/librarian/books/${book.id}/edit`
                        }
                        getCopiesHref={
                            capabilities?.canManageInventory &&
                            copyManagementUrls
                                ? (book) => copyManagementUrls[book.id]
                                : undefined
                        }
                        onArchiveClick={setSelectedBook}
                        onRestoreClick={
                            permissions.canRestore ? setSelectedBook : undefined
                        }
                        canEdit={permissions.canEdit}
                        canArchive={permissions.canArchive}
                    />
                )}

                {books && !loading && (
                    <ResultsPagination
                        page={books}
                        label="Manage books pages"
                    />
                )}

                <ArchiveBookDialog
                    book={selectedBook}
                    open={Boolean(selectedBook)}
                    restoring={selectedBook?.is_archived}
                    processing={savingArchiveState}
                    onOpenChange={(open) => {
                        if (!open && !savingArchiveState) setSelectedBook(null);
                    }}
                    onConfirm={handleConfirmArchiveState}
                />
            </div>
        </>
    );
}

LibrarianBooksIndex.layout = ({ permissions }: LibrarianBooksIndexProps) => ({
    headerHeading: {
        title: 'Manage Books',
        description: permissions?.canEdit
            ? 'Add, view, update, and archive library catalog titles.'
            : 'View and archive library catalog titles.',
    },
});
