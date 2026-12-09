import { Link } from '@inertiajs/react';
import { BookAvailabilityBadge } from '@/components/books/book-availability-badge';
import { BookCover } from '@/components/books/book-cover';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { Book } from '@/types/book';

type BookCardProps = {
    book: Book;
    href: string;
};

// PLBS Phase 3.2 (F6, F9): Reusable catalog card linking to the shared book detail route.
export function BookCard({ book, href }: BookCardProps) {
    return (
        <Card className="flex h-full flex-col justify-between gap-4 py-4">
            <CardHeader className="gap-3 px-4">
                <Link
                    href={href}
                    className="block rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
                >
                    <BookCover title={book.title} coverUrl={book.cover_url} />
                </Link>
                <div className="space-y-1">
                    <CardTitle className="line-clamp-2 text-base leading-snug">
                        <Link
                            href={href}
                            className="hover:text-primary hover:underline focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
                        >
                            {book.title}
                        </Link>
                    </CardTitle>
                    <p className="line-clamp-1 text-sm text-muted-foreground">
                        {book.author}
                    </p>
                </div>
            </CardHeader>

            <CardContent className="flex flex-wrap items-center gap-2 px-4 text-xs text-muted-foreground">
                {book.category && (
                    <Badge variant="outline">{book.category.name}</Badge>
                )}
                {book.publication_year !== null && (
                    <span>{book.publication_year}</span>
                )}
            </CardContent>

            <CardFooter className="flex items-center justify-between gap-2 px-4 pt-0">
                <BookAvailabilityBadge
                    status={book.availability_status}
                    availableCopies={book.available_copies}
                    totalCopies={book.total_copies}
                />
                <Link
                    href={href}
                    className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-primary hover:underline focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
                >
                    View details
                </Link>
            </CardFooter>
        </Card>
    );
}
