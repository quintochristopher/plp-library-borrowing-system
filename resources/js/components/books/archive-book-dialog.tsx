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
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
};

// PLBS Phase 3.2 (F10): Confirm reversible archiving by naming the book and
// explaining that it will be hidden from the active all-role catalog.
export function ArchiveBookDialog({
    book,
    open,
    processing = false,
    onOpenChange,
    onConfirm,
}: ArchiveBookDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Archive book</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to archive{' '}
                        <span className="font-semibold text-foreground">
                            {book?.title ?? 'this book'}
                        </span>
                        ? It will be removed from the active catalog for borrowers, while remaining visible to librarians.
                    </DialogDescription>
                </DialogHeader>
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
                        variant="destructive"
                        className="h-11"
                        disabled={processing || !book}
                        onClick={onConfirm}
                    >
                        {processing && <Spinner />}
                        Archive book
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
