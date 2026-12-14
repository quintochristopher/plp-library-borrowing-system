import { Link } from '@inertiajs/react';
import { Archive, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { BookAvailabilityBadge } from '@/components/books/book-availability-badge';
import { BookCover } from '@/components/books/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Book } from '@/types/book';

type BookDetailsProps = {
    book: Book;
    showTitle?: boolean;
    editHref?: string;
    canEdit?: boolean;
    canArchive?: boolean;
    onArchiveClick?: () => void;
    actions?: ReactNode;
};

// PLBS Phase 3.2 (F9–F10): Shared bibliographic detail view with a prominent
// book cover showcase and integrated borrowing/download actions.
export function BookDetails({
    book,
    showTitle = true,
    editHref,
    canEdit = false,
    canArchive = false,
    onArchiveClick,
    actions,
}: BookDetailsProps) {
    const showManagementActions =
        (canEdit && Boolean(editHref)) ||
        (canArchive && Boolean(onArchiveClick) && !book.is_archived);

    return (
        <Card className="overflow-hidden border-border/80 py-0 shadow-xs">
            <CardContent className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[320px_1fr] lg:items-start lg:gap-10 xl:grid-cols-[360px_1fr]">
                {/* Highlighted Book Cover Showcase */}
                <div className="mx-auto w-full max-w-[300px] lg:mx-0 lg:max-w-none">
                    <div className="rounded-2xl border border-border/70 bg-muted/40 p-4 sm:p-5">
                        <BookCover
                            title={book.title}
                            coverUrl={book.cover_url}
                            className="rounded-xl border-0 shadow-lg ring-1 ring-black/10 dark:ring-white/10"
                        />
                    </div>
                </div>

                {/* Bibliographic Details & Actions */}
                <div className="flex flex-col space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <BookAvailabilityBadge
                                    status={book.availability_status}
                                />
                                {book.is_archived && (
                                    <Badge variant="outline">Archived</Badge>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                {showTitle && (
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                                        {book.title}
                                    </h1>
                                )}
                                <p className="text-base text-muted-foreground sm:text-lg">
                                    by {book.author}
                                </p>
                            </div>
                        </div>

                        {showManagementActions && (
                            <div className="flex flex-wrap items-center gap-2">
                                {canEdit && editHref && (
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="h-10"
                                    >
                                        <Link href={editHref}>
                                            <Pencil
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            Edit book
                                        </Link>
                                    </Button>
                                )}
                                {canArchive &&
                                    onArchiveClick &&
                                    !book.is_archived && (
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="h-10"
                                            onClick={onArchiveClick}
                                        >
                                            <Archive
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            Archive book
                                        </Button>
                                    )}
                            </div>
                        )}
                    </div>

                    <dl className="grid gap-5 border-y border-border py-5 sm:grid-cols-3">
                        <div>
                            <dt className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                Category
                            </dt>
                            <dd className="mt-1.5 text-sm font-semibold text-foreground">
                                {book.category?.name ?? 'Uncategorized'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                Publication year
                            </dt>
                            <dd className="mt-1.5 text-sm font-semibold text-foreground">
                                {book.publication_year ?? 'Not specified'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                ISBN
                            </dt>
                            <dd className="mt-1.5 text-sm font-semibold text-foreground">
                                {book.isbn || 'Not specified'}
                            </dd>
                        </div>
                    </dl>

                    <div className="space-y-2">
                        <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Description
                        </h2>
                        <p className="text-sm leading-relaxed text-foreground/85 sm:text-base">
                            {book.description ||
                                'No description provided for this title.'}
                        </p>
                    </div>

                    {actions}
                </div>
            </CardContent>
        </Card>
    );
}
