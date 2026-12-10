import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export const DEFAULT_BOOK_COVER_URL = '/storage/clean_code.jpg';

type BookCoverProps = {
    title: string;
    coverUrl?: string | null;
    className?: string;
};

// PLBS Phase 3.2 (F6, F9, F10): Render the book's cover image or the default
// placeholder cover, falling back to a semantic placeholder if loading fails.
export function BookCover({ title, coverUrl, className }: BookCoverProps) {
    const resolvedSrc = coverUrl || DEFAULT_BOOK_COVER_URL;
    const [failedSrc, setFailedSrc] = useState<string | null>(null);

    if (failedSrc !== resolvedSrc) {
        return (
            <img
                src={resolvedSrc}
                alt={`Cover of ${title}`}
                loading="lazy"
                onError={() => setFailedSrc(resolvedSrc)}
                className={cn(
                    'aspect-[3/4] w-full rounded-lg border border-border bg-muted object-cover',
                    className,
                )}
            />
        );
    }

    return (
        <div
            aria-hidden="true"
            className={cn(
                'flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 rounded-lg border border-border bg-primary/10 p-4 text-center text-primary',
                className,
            )}
        >
            <BookOpen className="size-8 shrink-0" />
            <span className="line-clamp-2 text-xs font-medium text-foreground/80">
                {title}
            </span>
        </div>
    );
}
