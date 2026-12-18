import { Head, Link, router, usePage } from '@inertiajs/react';
import { Archive, BookOpen, Plus, Trash2 } from 'lucide-react';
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
    showDeleted?: boolean;
    permissions?: BookPermissions;
    deletableBookIds?: number[];
    archivableBookIds?: number[];
    // F24: The controller supplies authorized copy-management URLs by book ID.
    copyManagementUrls?: Record<number, string>;
    error?: string | null;
};

// PLBS Phase 3.2 (F10): Librarian book management list with add, view, edit, and archive actions.
export default function LibrarianBooksIndex({
    books,
    search: appliedSearch = '',
    showArchived = false,
    showDeleted = false,
    permissions = {},
    deletableBookIds = [],
    archivableBookIds = [],
    copyManagementUrls,
    error = null,
}: LibrarianBooksIndexProps) {
    const [selectedBook, setSelectedBook] = useState<Book | null>(null);
    const [bookToDelete, setBookToDelete] = useState<Book | null>(null);
    const [deleteError, setDeleteError] = useState<string>();
    const [savingArchiveState, setSavingArchiveState] = useState(false);
    const [loading, setLoading] = useState(false);
    const { capabilities } = usePage().props;

    const canSearch = capabilities.canManageCategories;
    const { search, changeSearch } = useDebouncedPageSearch(
        '/librarian/books',
        appliedSearch,
        showDeleted
            ? { deleted: '1' }
            : showArchived
              ? { archived: '1' }
              : {},
    );

    const items = books?.data ?? [];

    const switchView = (view: 'active' | 'archived' | 'deleted') => {
        router.get(
            '/librarian/books',
            {
                ...(view === 'archived' ? { archived: '1' } : {}),
                ...(view === 'deleted' ? { deleted: '1' } : {}),
                ...(canSearch && search.trim()
                    ? { search: search.trim() }
                    : {}),
            },
            {
                preserveState: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
            },
        );
    };

    const handleConfirmArchiveState = () => {
        if (bookToDelete) {
            setDeleteError(undefined);
            router.delete(`/librarian/books/${bookToDelete.id}/permanent`, {
                data: { confirmed: true, search: appliedSearch },
                preserveScroll: true,
                onStart: () => setSavingArchiveState(true),
                onSuccess: () => setBookToDelete(null),
                onError: (errors) =>
                    setDeleteError(
                        errors.book ?? errors.confirmed ?? errors.search,
                    ),
                onFinish: () => setSavingArchiveState(false),
            });

            return;
        }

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
                    {showArchived && (
                        <h2 className="text-xl font-semibold">
                            Archived Books
                        </h2>
                    )}
                    {showDeleted && (
                        <h2 className="text-xl font-semibold">
                            Permanently Deleted Books
                        </h2>
                    )}
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant={showArchived ? 'default' : 'outline'}
                            className="h-11"
                            aria-pressed={showArchived}
                            onClick={() =>
                                switchView(showArchived ? 'active' : 'archived')
                            }
                            disabled={loading}
                        >
                            <Archive aria-hidden="true" />
                            Archived Books
                        </Button>
                        {permissions.canViewDeleted && (
                            <Button
                                type="button"
                                variant={showDeleted ? 'default' : 'outline'}
                                className="h-11"
                                aria-pressed={showDeleted}
                                onClick={() =>
                                    switchView(
                                        showDeleted ? 'active' : 'deleted',
                                    )
                                }
                                disabled={loading}
                            >
                                <Trash2 aria-hidden="true" />
                                Deleted Books
                            </Button>
                        )}
                        {permissions.canCreate && (
                            <Button
                                asChild
                                variant={
                                    showArchived || showDeleted
                                        ? 'outline'
                                        : 'default'
                                }
                                className="h-11"
                            >
                                <Link href="/librarian/books/create">
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Add Book
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {canSearch && (
                    <Input
                        type="search"
                        aria-label={
                            showDeleted
                                ? 'Search permanently deleted books'
                                : showArchived
                                  ? 'Search archived books'
                                  : 'Search books'
                        }
                        placeholder={
                            showDeleted
                                ? 'Search permanently deleted books…'
                                : showArchived
                                  ? 'Search archived books…'
                                  : 'Search books'
                        }
                        className="h-11 w-full"
                        maxLength={255}
                        value={search}
                        onChange={(event) => changeSearch(event.target.value)}
                    />
                )}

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
                        onDeleteClick={
                            permissions.canDeletePermanently
                                ? setBookToDelete
                                : undefined
                        }
                        deletableBookIds={deletableBookIds}
                        archivableBookIds={archivableBookIds}
                        showArchived={showArchived}
                        showDeleted={showDeleted}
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
                    book={bookToDelete ?? selectedBook}
                    open={Boolean(bookToDelete ?? selectedBook)}
                    deleting={Boolean(bookToDelete)}
                    error={deleteError}
                    restoring={selectedBook?.is_archived}
                    processing={savingArchiveState}
                    onOpenChange={(open) => {
                        if (!open && !savingArchiveState) {
                            setSelectedBook(null);
                            setBookToDelete(null);
                            setDeleteError(undefined);
                        }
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
