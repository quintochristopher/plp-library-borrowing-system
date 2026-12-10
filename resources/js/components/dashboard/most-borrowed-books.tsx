import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { BookCover } from '@/components/books/book-cover';
import { cn } from '@/lib/utils';
import type { MostBorrowedBook } from '@/types/dashboard';

export function MostBorrowedBooks({ books }: { books: MostBorrowedBook[] }) {
    const [revealedBook, setRevealedBook] = useState<number | null>(null);

    return (
        <section aria-labelledby="most-borrowed-heading" className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2
                    id="most-borrowed-heading"
                    className="text-lg font-semibold"
                >
                    Most borrowed books
                </h2>
                <p className="text-sm text-muted-foreground">Last 30 days</p>
            </div>
            {books.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    No books were checked out in the past 30 days.
                </p>
            ) : (
                <ol
                    role="list"
                    className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
                >
                    {books.map((book) => {
                        const isRevealed = revealedBook === book.id;
                        const countText = `${book.checkoutCount.toLocaleString()} ${book.checkoutCount === 1 ? 'checkout' : 'checkouts'}`;

                        return (
                            <li
                                key={book.id}
                                className="group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card"
                            >
                                <button
                                    type="button"
                                    aria-label={`${book.title}, ${countText}`}
                                    aria-pressed={isRevealed}
                                    onClick={() =>
                                        setRevealedBook(
                                            isRevealed ? null : book.id,
                                        )
                                    }
                                    className="relative block aspect-[5/4] w-full cursor-pointer overflow-hidden bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                >
                                    <BookCover
                                        title={book.title}
                                        coverUrl={book.coverUrl}
                                        className={cn(
                                            'h-full rounded-none border-0 transition-[filter] group-hover:blur-sm group-has-[:focus-visible]:blur-sm motion-reduce:transition-none',
                                            isRevealed && 'blur-sm',
                                        )}
                                    />
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            'absolute inset-0 grid place-items-center bg-black/65 px-2 text-center text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 motion-reduce:transition-none',
                                            isRevealed && 'opacity-100',
                                        )}
                                    >
                                        {countText}
                                    </span>
                                </button>
                                <h3 className="flex flex-1 text-sm leading-snug font-semibold wrap-anywhere">
                                    <Link
                                        href={book.href}
                                        className="flex w-full items-center p-2.5 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                    >
                                        {book.title}
                                    </Link>
                                </h3>
                            </li>
                        );
                    })}
                </ol>
            )}
        </section>
    );
}
