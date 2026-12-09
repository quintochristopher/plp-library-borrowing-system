import { Link } from '@inertiajs/react';
import { Archive, Pencil } from 'lucide-react';
import { BookAvailabilityBadge } from '@/components/books/book-availability-badge';
import { BookCover } from '@/components/books/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Book } from '@/types/book';

type BookDetailsProps = {
    book: Book;
    editHref?: string;
    canEdit?: boolean;
    canArchive?: boolean;
    onArchiveClick?: () => void;
};

// PLBS Phase 3.2 (F9–F10): Shared bibliographic detail view.
// Management actions render only when explicit server-provided permission props allow them.
export function BookDetails({
    book,
    editHref,
    canEdit = false,
    canArchive = false,
    onArchiveClick,
}: BookDetailsProps) {
    const showManagementActions =
        (canEdit && Boolean(editHref)) || (canArchive && Boolean(onArchiveClick) && !book.is_archived);

    return (
        <Card>
            <CardContent className="grid gap-8 p-6 md:grid-cols-[220px_1fr]">
                <div className="mx-auto w-full max-w-[220px]">
                    <BookCover title={book.title} coverUrl={book.cover_url} />
                </div>

                <div className="space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <BookAvailabilityBadge
                                    status={book.availability_status}
                                    availableCopies={book.available_copies}
                                    totalCopies={book.total_copies}
                                />
                                {book.is_archived && (
                                    <Badge variant="outline">Archived</Badge>
                                )}
                            </div>
                            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                                {book.title}
                            </h1>
                            <p className="text-base text-muted-foreground">
                                by {book.author}
                            </p>
                        </div>

                        {showManagementActions && (
                            <div className="flex flex-wrap items-center gap-2">
                                {canEdit && editHref && (
                                    <Button asChild variant="outline" className="h-11">
                                        <Link href={editHref}>
                                            <Pencil className="size-4" aria-hidden="true" />
                                            Edit book
                                        </Link>
                                    </Button>
                                )}
                                {canArchive && onArchiveClick && !book.is_archived && (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        className="h-11"
                                        onClick={onArchiveClick}
                                    >
                                        <Archive className="size-4" aria-hidden="true" />
                                        Archive book
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>

                    <dl className="grid gap-4 border-y border-border py-4 sm:grid-cols-3">
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Category
                            </dt>
                            <dd className="mt-1 text-sm font-medium">
                                {book.category?.name ?? 'Uncategorized'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Publication year
                            </dt>
                            <dd className="mt-1 text-sm font-medium">
                                {book.publication_year ?? 'Not specified'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                ISBN
                            </dt>
                            <dd className="mt-1 text-sm font-medium">
                                {book.isbn || 'Not specified'}
                            </dd>
                        </div>
                    </dl>

                    <div className="space-y-2">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                            Description
                        </h2>
                        <p className="text-sm leading-relaxed text-foreground/90">
                            {book.description || 'No description provided for this title.'}
                        </p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
