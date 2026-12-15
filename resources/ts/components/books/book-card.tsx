import { Link } from '@inertiajs/react';
import { ArrowRight, FileText } from 'lucide-react';
import { BookCover } from '@/components/books/book-cover';
import { cn } from '@/lib/utils';
import type { Book } from '@/types/book';

type BookCardProps = {
    book: Book;
    href: string;
    layout?: 'grid' | 'list';
};

function AvailabilityChip({
    book,
    className,
}: {
    book: Book;
    className?: string;
}) {
    const isAvailable = book.availability_status === 'available';

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-md',
                isAvailable
                    ? 'bg-emerald-600/90 text-white'
                    : 'bg-zinc-900/80 text-zinc-100',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'size-1.5 rounded-full',
                    isAvailable ? 'bg-emerald-200' : 'bg-rose-400',
                )}
            />
            {isAvailable ? 'Available' : 'Unavailable'}
        </span>
    );
}

function CopiesMeter({ book }: { book: Book }) {
    const total = book.total_copies ?? 0;
    const available = book.available_copies ?? 0;
    if (total <= 0) return null;

    const ratio = Math.round((available / total) * 100);

    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Copies</span>
                <span className="font-medium text-foreground tabular-nums">
                    {available}/{total}
                </span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div
                    className={cn(
                        'h-full rounded-full',
                        available > 0 ? 'bg-emerald-500' : 'bg-rose-400',
                    )}
                    style={{
                        width: `${Math.max(ratio, available > 0 ? 8 : 0)}%`,
                    }}
                />
            </div>
        </div>
    );
}

// PLBS Phase 3.2 (F6, F9): Catalog card with cover, availability, author,
// metadata and copy meter. Supports grid and list layouts.
export function BookCard({ book, href, layout = 'grid' }: BookCardProps) {
    const meta = [book.category?.name, book.publication_year].filter(Boolean);

    if (layout === 'list') {
        return (
            <Link
                href={href}
                className="group flex gap-4 rounded-xl border border-border/80 bg-card p-3 shadow-xs transition-all hover:border-primary/40 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
            >
                <div className="w-16 shrink-0 sm:w-20">
                    <BookCover
                        title={book.title}
                        coverUrl={book.cover_url}
                        className="rounded-md shadow-sm"
                    />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2 py-0.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <h2 className="line-clamp-1 font-semibold group-hover:text-primary">
                                {book.title}
                            </h2>
                            <p className="line-clamp-1 text-sm text-muted-foreground">
                                {book.author}
                            </p>
                        </div>
                        <AvailabilityChip book={book} />
                    </div>
                    {book.description && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {book.description}
                        </p>
                    )}
                    <div className="mt-auto flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        {meta.map((item) => (
                            <span
                                key={String(item)}
                                className="rounded-md bg-muted px-2 py-0.5 font-medium"
                            >
                                {item}
                            </span>
                        ))}
                        {book.has_digital_copy && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-2 py-0.5 font-medium text-sky-700 dark:text-sky-400">
                                <FileText
                                    className="size-3"
                                    aria-hidden="true"
                                />
                                Digital
                            </span>
                        )}
                        {(book.total_copies ?? 0) > 0 && (
                            <span className="ml-auto tabular-nums">
                                {book.available_copies ?? 0} of{' '}
                                {book.total_copies} copies available
                            </span>
                        )}
                    </div>
                </div>
            </Link>
        );
    }

    return (
        <Link
            href={href}
            className="group flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
        >
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
                <BookCover
                    title={book.title}
                    coverUrl={book.cover_url}
                    className="h-full w-full rounded-none border-0 transition-transform duration-300 group-hover:scale-[1.04]"
                />

                <AvailabilityChip
                    book={book}
                    className="absolute top-2.5 right-2.5 z-10"
                />

                {book.has_digital_copy && (
                    <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-sky-600/90 px-2 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-md">
                        <FileText className="size-3" aria-hidden="true" />
                        Digital
                    </span>
                )}

                <div className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-1.5 bg-gradient-to-t from-black/75 to-transparent pt-8 pb-3 text-xs font-semibold text-white transition-transform duration-200 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                    View details
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                </div>
            </div>

            <div className="flex flex-1 flex-col gap-2.5 p-3.5">
                <div className="space-y-0.5">
                    <h2 className="line-clamp-2 text-sm leading-snug font-semibold text-foreground transition-colors group-hover:text-primary sm:text-[15px]">
                        {book.title}
                    </h2>
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                        {book.author}
                    </p>
                </div>

                {meta.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {meta.map((item) => (
                            <span
                                key={String(item)}
                                className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                            >
                                {item}
                            </span>
                        ))}
                    </div>
                )}

                <div className="mt-auto pt-1">
                    <CopiesMeter book={book} />
                </div>
            </div>
        </Link>
    );
}
