import { Link } from '@inertiajs/react';
import { BookCover } from '@/components/books/book-cover';
import type { Book } from '@/types/book';

type BookCardProps = {
    book: Book;
    href: string;
};

// PLBS Phase 3.2 (F6, F9): Clean catalog card displaying the book cover with
// a top-right physical availability chip, followed by the title and category.
export function BookCard({ book, href }: BookCardProps) {
    const isAvailable = book.availability_status === 'available';

    return (
        <Link
            href={href}
            className="group flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
        >
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
                <BookCover
                    title={book.title}
                    coverUrl={book.cover_url}
                    className="h-full w-full rounded-none border-0 transition-transform duration-300 group-hover:scale-[1.03]"
                />

                <span
                    className={`absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide shadow-sm backdrop-blur-md ${
                        isAvailable
                            ? 'bg-emerald-600/90 text-white'
                            : 'bg-zinc-900/80 text-zinc-100'
                    }`}
                >
                    <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${
                            isAvailable ? 'bg-emerald-200' : 'bg-rose-400'
                        }`}
                    />
                    {isAvailable ? 'Available' : 'Unavailable'}
                </span>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                <h2 className="line-clamp-2 text-sm leading-snug font-semibold text-foreground transition-colors group-hover:text-primary sm:text-[15px]">
                    {book.title}
                </h2>

                {book.category && (
                    <span className="inline-flex w-fit items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {book.category.name}
                    </span>
                )}
            </div>
        </Link>
    );
}
