import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { ArchiveBookDialog } from '@/components/books/archive-book-dialog';
import { BookDetails } from '@/components/books/book-details';
import { BorrowRequestAction } from '@/components/borrowing/borrow-request-action';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Book, BookPermissions } from '@/types/book';
import type { BookBorrowingState } from '@/types/borrowing';

type BookShowProps = {
    book?: Book | null;
    permissions?: BookPermissions;
    borrowing?: BookBorrowingState;
    error?: string | null;
};

// PLBS Phase 3.2 (F9–F10) & Phase 3.4 (F17): All-role book detail page.
// Displays a not-found state when no record is supplied, gates management controls
// behind server-provided permission props, and composes the F17 physical borrowing action.
export default function BooksShow({
    book = null,
    permissions = {},
    borrowing,
    error = null,
}: BookShowProps) {
    const [archiveOpen, setArchiveOpen] = useState(false);
    const [archiving, setArchiving] = useState(false);

    const handleConfirmArchive = () => {
        if (!book) return;

        router.delete(`/librarian/books/${book.id}`, {
            onStart: () => setArchiving(true),
            onFinish: () => {
                setArchiving(false);
                setArchiveOpen(false);
            },
        });
    };

    return (
        <>
            <Head title={book ? book.title : 'Book Details'} />

            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-6">
                <div>
                    <Button asChild variant="ghost" className="min-h-11">
                        <Link href="/books">
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Back to catalog
                        </Link>
                    </Button>
                </div>

                {error && <AlertError title="Unable to load book" errors={[error]} />}

                {!book ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                            <BookOpen
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <h1 className="text-lg font-semibold">
                                    Book not found
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    This title is unavailable or may have been archived.
                                </p>
                            </div>
                            <Button asChild variant="outline" className="h-11">
                                <Link href="/books">Return to catalog</Link>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <BookDetails
                            book={book}
                            editHref={`/librarian/books/${book.id}/edit`}
                            canEdit={permissions.canEdit}
                            canArchive={permissions.canArchive}
                            onArchiveClick={() => setArchiveOpen(true)}
                        />

                        {/* PLBS Phase 3.4 (F17): Physical borrowing request action kept separate from librarian edit/archive controls. */}
                        <BorrowRequestAction
                            book={book}
                            borrowingState={borrowing}
                        />

                        <ArchiveBookDialog
                            book={book}
                            open={archiveOpen}
                            processing={archiving}
                            onOpenChange={setArchiveOpen}
                            onConfirm={handleConfirmArchive}
                        />
                    </>
                )}
            </div>
        </>
    );
}
