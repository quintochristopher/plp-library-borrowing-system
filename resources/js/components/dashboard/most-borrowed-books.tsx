import { useState } from 'react';
import { BookCover } from '@/components/books/book-cover';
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
                <ol role="list" className="flex flex-wrap gap-3">
                    {books.map((book) => {
                        const countText = `${book.checkoutCount.toLocaleString()} ${book.checkoutCount === 1 ? 'checkout' : 'checkouts'}`;

                        return (
                            <li
                                key={book.id}
                                data-revealed={revealedBook === book.id}
                                className="group relative w-[8.5rem] max-w-full flex-none overflow-hidden rounded-xl border bg-card"
                            >
                                <div
                                    aria-hidden="true"
                                    className="relative aspect-[3/4] overflow-hidden bg-muted"
                                >
                                    <BookCover
                                        title={book.title}
                                        coverUrl={book.coverUrl}
                                        className="h-full rounded-none border-0 object-contain group-hover:blur-[1px] group-has-[:focus-visible]:blur-[1px] group-data-[revealed=true]:blur-[1px] motion-safe:transition-[filter]"
                                    />
                                    <span className="absolute inset-0 grid place-items-center bg-black/60 px-2 text-center text-sm font-semibold text-white opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 group-data-[revealed=true]:opacity-100 motion-safe:transition-opacity">
                                        {countText}
                                    </span>
                                </div>
                                <h3 className="p-2.5 text-sm leading-snug font-semibold wrap-anywhere">
                                    {book.title}
                                </h3>
                                <button
                                    type="button"
                                    aria-label={`${book.title}, ${countText}`}
                                    aria-pressed={revealedBook === book.id}
                                    onClick={() =>
                                        setRevealedBook((current) =>
                                            current === book.id
                                                ? null
                                                : book.id,
                                        )
                                    }
                                    className="absolute inset-0 size-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                />
                            </li>
                        );
                    })}
                </ol>
            )}
        </section>
    );
}
