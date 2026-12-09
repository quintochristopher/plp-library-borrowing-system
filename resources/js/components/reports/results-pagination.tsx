import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import type { ReportPagination } from '@/types/reporting';

// F30–F32: Follow paginator URLs supplied by the server so the authorized
// result scope and applied filters survive paging and back navigation.
export function ResultsPagination({
    page,
    label,
}: {
    page: ReportPagination;
    label: string;
}) {
    if (page.last_page <= 1) return null;
    return (
        <nav aria-label={label} className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
                Page {page.current_page} of {page.last_page}
            </span>
            {(
                [
                    ['Previous', page.prev_page_url],
                    ['Next', page.next_page_url],
                ] as const
            ).map(([text, url]) =>
                url ? (
                    <Button
                        asChild
                        key={text}
                        variant="outline"
                        className="h-11"
                    >
                        <Link href={url} preserveScroll>
                            {text}
                        </Link>
                    </Button>
                ) : (
                    <Button
                        key={text}
                        variant="outline"
                        className="h-11"
                        disabled
                    >
                        {text}
                    </Button>
                ),
            )}
        </nav>
    );
}
