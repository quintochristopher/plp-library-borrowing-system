import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export const DEFAULT_BOOK_COVER_URL = '/assets/covers/clean_code.jpg';

const PLACEHOLDER_COVERS_BY_TITLE: Record<string, string> = {
    'clean code': '/assets/covers/clean_code.jpg',
    'data structures and algorithms': '/assets/covers/dsa.jpg',
    'philippine history': '/assets/covers/history.jpg',
    'introduction to psychology': '/assets/covers/psych.jpg',
    'discrete mathematics and its applications':
        '/assets/covers/discrete.jfif',
};

function getPlaceholderCover(title: string): string {
    return (
        PLACEHOLDER_COVERS_BY_TITLE[title.trim().toLowerCase()] ??
        DEFAULT_BOOK_COVER_URL
    );
}

type BookCoverProps = {
    title: string;
    coverUrl?: string | null;
    className?: string;
};

// PLBS Phase 3.2 (F6, F9, F10): Render the book's cover image when present,
// otherwise resolve a bundled placeholder from /assets/covers.
export function BookCover({ title, coverUrl, className }: BookCoverProps) {
    const placeholderSrc = getPlaceholderCover(title);
    const primarySrc = coverUrl || placeholderSrc;
    const [failedSources, setFailedSources] = useState<string[]>([]);

    const resolvedSrc = !failedSources.includes(primarySrc)
        ? primarySrc
        : !failedSources.includes(placeholderSrc)
          ? placeholderSrc
          : null;

    if (resolvedSrc) {
        return (
            <img
                src={resolvedSrc}
                alt={`Cover of ${title}`}
                loading="lazy"
                onError={() =>
                    setFailedSources((prev) =>
                        prev.includes(resolvedSrc)
                            ? prev
                            : [...prev, resolvedSrc],
                    )
                }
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
