import { BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

type BookCoverProps = {
    title: string;
    coverUrl?: string | null;
    className?: string;
};

// PLBS Phase 3.2 (F6, F9, F10): Render an approved cover image when present;
// otherwise render a decorative semantic placeholder hidden from screen readers.
export function BookCover({ title, coverUrl, className }: BookCoverProps) {
    if (coverUrl) {
        return (
            <img
                src={coverUrl}
                alt={`Cover of ${title}`}
                className={cn(
                    'aspect-[3/4] w-full rounded-lg border border-border object-cover bg-muted',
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
