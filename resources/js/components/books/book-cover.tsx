import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

type BookCoverProps = {
    title: string;
    coverUrl?: string | null;
    className?: string;
};

// PLBS Phase 3.2 (F6, F9, F10): Render the book's cover image from storage when present,
// otherwise display the title fallback.
export function BookCover({ title, coverUrl, className }: BookCoverProps) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const resolvedSrc = coverUrl && failedUrl !== coverUrl ? coverUrl : null;

    if (resolvedSrc) {
        return (
            <img
                src={resolvedSrc}
                alt={`Cover of ${title}`}
                loading="lazy"
                onError={() => setFailedUrl(resolvedSrc)}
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
