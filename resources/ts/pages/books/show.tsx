import { Head, Link, router, usePage } from '@inertiajs/react';
import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import AlertError from '@/components/alert-error';
import { ArchiveBookDialog } from '@/components/books/archive-book-dialog';
import { BookDetails } from '@/components/books/book-details';
import { BorrowRequestAction } from '@/components/borrowing/borrow-request-action';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { CatalogCapabilities } from '@/types';
import type { Book, BookPermissions } from '@/types/book';
import type {
    BookBorrowingState,
    BookDigitalBorrowingState,
} from '@/types/borrowing';

type BookShowProps = {
    book?: Book | null;
    permissions?: BookPermissions;
    borrowing?: BookBorrowingState;
    digitalBorrowing?: BookDigitalBorrowingState;
    error?: string | null;
};

// All-role book detail page: integrates physical & digital borrowing actions.
export default function BooksShow({
    book = null,
    permissions = {},
    borrowing,
    digitalBorrowing,
    error = null,
}: BookShowProps) {
    const { capabilities } = usePage().props;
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

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 sm:p-6 lg:p-8">
                {error && (
                    <AlertError title="Unable to load book" errors={[error]} />
                )}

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
                                    This title is unavailable or may have been
                                    archived.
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
                            showTitle={!capabilities.canManageBooks}
                            editHref={`/librarian/books/${book.id}/edit`}
                            canEdit={permissions.canEdit}
                            canArchive={permissions.canArchive}
                            onArchiveClick={() => setArchiveOpen(true)}
                            actions={
                                <BorrowRequestAction
                                    book={book}
                                    borrowingState={borrowing}
                                    digitalBorrowingState={digitalBorrowing}
                                />
                            }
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

BooksShow.layout = ({
    book,
    capabilities,
}: BookShowProps & { capabilities: CatalogCapabilities }) => ({
    backLink: {
        label: 'Back to catalog',
        href: '/books',
    },
    headerHeading:
        capabilities.canManageBooks && book
            ? { title: book.title, description: 'Book details' }
            : undefined,
});
