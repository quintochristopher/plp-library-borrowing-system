import { Download, ExternalLink, FileText } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
    book: Book;
    open: boolean;
    onOpenChange: (open: boolean) => void;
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
}: BookPdfViewerDialogProps) {
    const [loading, setLoading] = useState(true);

    const previewUrl =
        book.digital_file?.preview_url ?? `/books/${book.id}/preview`;
    const downloadUrl =
        book.digital_file?.download_url ?? `/books/${book.id}/download`;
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
                        <Button asChild variant="outline" size="sm">
                            <a
                                href={previewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <ExternalLink
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                <span className="hidden sm:inline">
                                    Open in tab
                                </span>
                            </a>
                        </Button>
                        <Button asChild size="sm">
                            <a
                                href={downloadUrl}
                                download={book.digital_file?.original_name}
                            >
                                <Download
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Download PDF
                            </a>
                        </Button>
                    </div>
                </DialogHeader>

                <div className="relative flex-1 bg-muted/40">
                    {loading && (
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                            <Spinner className="size-5" />
                            <span>Loading PDF...</span>
                        </div>
                    )}
                    {open && (
                        <iframe
                            src={previewUrl}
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
