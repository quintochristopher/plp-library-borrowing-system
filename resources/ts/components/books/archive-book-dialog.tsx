import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import type { Book } from '@/types/book';

type ArchiveBookDialogProps = {
    book: Book | null;
    open: boolean;
    processing?: boolean;
    restoring?: boolean;
    deleting?: boolean;
    error?: string;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
};

// PLBS Phase 3.2 (F10): Confirm reversible archiving by naming the book and
// explaining that it will be hidden from the active all-role catalog.
export function ArchiveBookDialog({
    book,
    open,
    processing = false,
    restoring = false,
    deleting = false,
    error,
    onOpenChange,
    onConfirm,
}: ArchiveBookDialogProps) {
    const action = deleting
        ? 'Delete permanently'
        : restoring
          ? 'Restore book'
          : 'Archive book';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {deleting ? 'Permanently delete this book?' : action}
                    </DialogTitle>
                    <DialogDescription>
                        {deleting
                            ? ''
                            : restoring
                              ? 'Restore '
                              : 'Are you sure you want to archive '}
                        <span className="font-semibold text-foreground">
                            {book?.title ?? 'this book'}
                        </span>
                        {deleting
                            ? ' and its attached files will be removed. This action cannot be undone.'
                            : restoring
                              ? ' to the active catalog? Its copies, files, and borrowing history will be kept.'
                              : '? It will be removed from the active catalog for borrowers, while remaining visible to librarians.'}
                    </DialogDescription>
                </DialogHeader>
                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}
                <DialogFooter>
                    <DialogClose asChild>
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11"
                            disabled={processing}
                        >
                            Cancel
                        </Button>
                    </DialogClose>
                    <Button
                        type="button"
                        variant={
                            restoring && !deleting ? 'default' : 'destructive'
                        }
                        className="h-11"
                        disabled={processing || !book}
                        onClick={onConfirm}
                    >
                        {processing && <Spinner />}
                        {action}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
