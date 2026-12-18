import { Link } from '@inertiajs/react';
import {
    Archive,
    ArchiveRestore,
    BookCopy,
    Eye,
    Pencil,
    Trash2,
} from 'lucide-react';
import { BookAvailabilityBadge } from '@/components/books/book-availability-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { Book } from '@/types/book';

type BookTableProps = {
    books: Book[];
    getViewHref: (book: Book) => string;
    getEditHref: (book: Book) => string;
    getCopiesHref?: (book: Book) => string | undefined;
    onArchiveClick: (book: Book) => void;
    onRestoreClick?: (book: Book) => void;
    onDeleteClick?: (book: Book) => void;
    deletableBookIds?: number[];
    archivableBookIds?: number[];
    showArchived?: boolean;
    showDeleted?: boolean;
    canEdit?: boolean;
    canArchive?: boolean;
};

// PLBS Phase 3.2 (F10): Librarian book table using the existing Table primitive on desktop
// and stacked cards on narrow screens to prevent horizontal page scrolling.
export function BookTable({
    books,
    getViewHref,
    getEditHref,
    getCopiesHref,
    onArchiveClick,
    onRestoreClick,
    onDeleteClick,
    deletableBookIds = [],
    archivableBookIds,
    showArchived = false,
    showDeleted = false,
    canEdit = false,
    canArchive = false,
}: BookTableProps) {
    return (
        <>
            <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title &amp; Author</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Year</TableHead>
                            <TableHead>Availability</TableHead>
                            <TableHead>
                                {showArchived ? 'Archived on' : 'Catalog state'}
                            </TableHead>
                            {!showDeleted && (
                                <TableHead className="text-center">
                                    Actions
                                </TableHead>
                            )}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {books.map((book) => (
                            <TableRow key={book.id}>
                                <TableCell>
                                    <div className="font-medium">
                                        {book.title}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {book.author}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {book.category?.name ?? 'Uncategorized'}
                                </TableCell>
                                <TableCell>
                                    {book.publication_year ?? '—'}
                                </TableCell>
                                <TableCell>
                                    <BookAvailabilityBadge
                                        status={book.availability_status}
                                        availableCopies={book.available_copies}
                                        totalCopies={book.total_copies}
                                    />
                                </TableCell>
                                <TableCell>
                                    {showArchived && book.archived_at ? (
                                        <time dateTime={book.archived_at}>
                                            {archivedDate.format(
                                                new Date(book.archived_at),
                                            )}
                                        </time>
                                    ) : showDeleted ? (
                                        <Badge
                                            variant="outline"
                                            className="text-destructive"
                                        >
                                            Deleted
                                        </Badge>
                                    ) : (
                                        <Badge
                                            variant={
                                                book.is_archived
                                                    ? 'outline'
                                                    : 'secondary'
                                            }
                                        >
                                            {book.is_archived
                                                ? 'Archived'
                                                : 'Active'}
                                        </Badge>
                                    )}
                                </TableCell>
                                {!showDeleted && (
                                <TableCell className="text-right">
                                    <div className="inline-flex flex-nowrap items-center justify-end gap-1 whitespace-nowrap">
                                        <Button
                                            asChild
                                            variant="ghost"
                                            size="sm"
                                            className="min-h-11"
                                        >
                                            <Link href={getViewHref(book)}>
                                                <Eye
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                View
                                            </Link>
                                        </Button>
                                        {canEdit && (
                                            <Button
                                                asChild
                                                variant="ghost"
                                                size="sm"
                                                className="min-h-11"
                                            >
                                                <Link href={getEditHref(book)}>
                                                    <Pencil
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    Edit
                                                </Link>
                                            </Button>
                                        )}
                                        <ManageCopiesLink
                                            book={book}
                                            href={getCopiesHref?.(book)}
                                        />
                                        {canArchive && !book.is_archived && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="min-h-11 text-destructive hover:text-destructive"
                                                disabled={
                                                    archivableBookIds !==
                                                        undefined &&
                                                    !archivableBookIds.includes(
                                                        book.id,
                                                    )
                                                }
                                                title={
                                                    archivableBookIds !==
                                                        undefined &&
                                                    !archivableBookIds.includes(
                                                        book.id,
                                                    )
                                                        ? 'Cannot archive while borrowing requests or circulations are ongoing'
                                                        : undefined
                                                }
                                                onClick={() =>
                                                    onArchiveClick(book)
                                                }
                                            >
                                                <Archive
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Archive
                                            </Button>
                                        )}
                                        {book.is_archived && onRestoreClick && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="min-h-11"
                                                onClick={() =>
                                                    onRestoreClick(book)
                                                }
                                            >
                                                <ArchiveRestore
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Restore
                                            </Button>
                                        )}
                                        {book.is_archived && onDeleteClick && (
                                            <PermanentDeleteAction
                                                book={book}
                                                eligible={deletableBookIds.includes(
                                                    book.id,
                                                )}
                                                onDeleteClick={onDeleteClick}
                                            />
                                        )}
                                    </div>
                                </TableCell>
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <div className="grid gap-3 md:hidden">
                {books.map((book) => (
                    <Card key={book.id} className="py-4">
                        <CardContent className="space-y-3 px-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h2 className="font-semibold">
                                        {book.title}
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        {book.author}
                                    </p>
                                </div>
                                {showDeleted ? (
                                    <Badge
                                        variant="outline"
                                        className="text-destructive"
                                    >
                                        Deleted
                                    </Badge>
                                ) : (
                                    <Badge
                                        variant={
                                            book.is_archived
                                                ? 'outline'
                                                : 'secondary'
                                        }
                                    >
                                        {book.is_archived ? 'Archived' : 'Active'}
                                    </Badge>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span>
                                    {book.category?.name ?? 'Uncategorized'}
                                </span>
                                <span>•</span>
                                <span>
                                    {book.publication_year ?? 'Year N/A'}
                                </span>
                                {showArchived && book.archived_at && (
                                    <time dateTime={book.archived_at}>
                                        Archived{' '}
                                        {archivedDate.format(
                                            new Date(book.archived_at),
                                        )}
                                    </time>
                                )}
                            </div>

                            <BookAvailabilityBadge
                                status={book.availability_status}
                                availableCopies={book.available_copies}
                                totalCopies={book.total_copies}
                            />

                            {!showDeleted && (
                            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                                <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                    className="h-11 flex-1"
                                >
                                    <Link href={getViewHref(book)}>
                                        <Eye
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        View
                                    </Link>
                                </Button>
                                {canEdit && (
                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="h-11 flex-1"
                                    >
                                        <Link href={getEditHref(book)}>
                                            <Pencil
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            Edit
                                        </Link>
                                    </Button>
                                )}
                                <ManageCopiesLink
                                    book={book}
                                    href={getCopiesHref?.(book)}
                                    mobile
                                />
                                {canArchive && !book.is_archived && (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="h-11 flex-1"
                                        disabled={
                                            archivableBookIds !== undefined &&
                                            !archivableBookIds.includes(book.id)
                                        }
                                        title={
                                            archivableBookIds !== undefined &&
                                            !archivableBookIds.includes(book.id)
                                                ? 'Cannot archive while borrowing requests or circulations are ongoing'
                                                : undefined
                                        }
                                        onClick={() => onArchiveClick(book)}
                                    >
                                        <Archive
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Archive
                                    </Button>
                                )}
                                {book.is_archived && onRestoreClick && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-11 flex-1"
                                        onClick={() => onRestoreClick(book)}
                                    >
                                        <ArchiveRestore
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Restore
                                    </Button>
                                )}
                                {book.is_archived && onDeleteClick && (
                                    <PermanentDeleteAction
                                        book={book}
                                        eligible={deletableBookIds.includes(
                                            book.id,
                                        )}
                                        onDeleteClick={onDeleteClick}
                                    />
                                )}
                            </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </>
    );
}

const archivedDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

function PermanentDeleteAction({
    book,
    eligible,
    onDeleteClick,
}: {
    book: Book;
    eligible: boolean;
    onDeleteClick: (book: Book) => void;
}) {
    if (!eligible) {
        return (
            <span className="px-2 text-xs text-muted-foreground">
                Borrowing or usage history
            </span>
        );
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11 text-destructive hover:text-destructive"
            aria-label={`Delete: ${book.title}`}
            onClick={() => onDeleteClick(book)}
        >
            <Trash2 aria-hidden="true" />
            Delete
        </Button>
    );
}

// F24: Reuse the same action in both layouts. The caller omits the URL when
// the server has not enabled copy management for this title.
function ManageCopiesLink({
    book,
    href,
    mobile = false,
}: {
    book: Book;
    href?: string;
    mobile?: boolean;
}) {
    if (!href) return null;

    return (
        <Button
            asChild
            variant={mobile ? 'outline' : 'ghost'}
            size="sm"
            className={mobile ? 'h-11 flex-1' : 'min-h-11'}
        >
            <Link href={href} aria-label={`Manage copies of ${book.title}`}>
                <BookCopy aria-hidden="true" />
                Manage copies
            </Link>
        </Button>
    );
}
