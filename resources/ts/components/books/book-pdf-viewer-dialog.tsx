import { Clock, FileText } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import type { Book } from '@/types/book';

type BookPdfViewerDialogProps = {
    book: Pick<Book, 'id' | 'title' | 'author' | 'digital_file'>;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    expiresAtFormatted?: string | null;
};

function formatFileSize(bytes?: number | null): string | null {
    if (!bytes || bytes <= 0) return null;

    const units = ['B', 'KB', 'MB', 'GB'];
    let value = bytes;
    let unitIndex = 0;

    while (value >= 1024 && unitIndex < units.length - 1) {
        value /= 1024;
        unitIndex++;
    }

    return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function BookPdfViewerDialog({
    book,
    open,
    onOpenChange,
    expiresAtFormatted = null,
}: BookPdfViewerDialogProps) {
    const [loading, setLoading] = useState(true);

    const previewUrl =
        book.digital_file?.preview_url ?? `/books/${book.id}/preview`;
    const viewerSrc = `${previewUrl}#toolbar=0&navpanes=0`;
    const fileSize = formatFileSize(book.digital_file?.file_size);

    const handleOpenChange = (nextOpen: boolean) => {
        if (nextOpen) {
            setLoading(true);
        }
        onOpenChange(nextOpen);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="flex h-[90vh] w-[95vw] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
                <DialogHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-3.5 pr-12 text-left">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <FileText className="size-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <DialogTitle className="truncate text-base font-semibold">
                                {book.title}
                            </DialogTitle>
                            <DialogDescription className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                                <span className="truncate">
                                    by {book.author}
                                </span>
                                {book.digital_file?.original_name && (
                                    <>
                                        <span aria-hidden="true">&middot;</span>
                                        <span className="truncate">
                                            {book.digital_file.original_name}
                                        </span>
                                    </>
                                )}
                                {fileSize && (
                                    <>
                                        <span aria-hidden="true">&middot;</span>
                                        <span>{fileSize}</span>
                                    </>
                                )}
                            </DialogDescription>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        {expiresAtFormatted ? (
                            <Badge
                                variant="secondary"
                                className="gap-1.5 text-xs font-normal"
                            >
                                <Clock
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                Access until {expiresAtFormatted}
                            </Badge>
                        ) : (
                            <Badge
                                variant="outline"
                                className="text-xs font-normal"
                            >
                                View only
                            </Badge>
                        )}
                    </div>
                </DialogHeader>

                <div
                    className="relative flex-1 bg-muted/40"
                    onContextMenu={(event) => event.preventDefault()}
                >
                    {loading && (
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                            <Spinner className="size-5" />
                            <span>Loading PDF...</span>
                        </div>
                    )}
                    {open && (
                        <iframe
                            src={viewerSrc}
                            title={`${book.title} PDF viewer`}
                            onLoad={() => setLoading(false)}
                            className="size-full border-0"
                        />
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
