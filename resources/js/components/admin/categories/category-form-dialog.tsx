import { useRef, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import InputError from '@/components/input-error';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { BookCategory, BookCategoryFormData } from '@/types/book';

type CategoryFormDialogProps = {
    open: boolean;
    category: BookCategory | null;
    data: BookCategoryFormData;
    errors: Partial<Record<keyof BookCategoryFormData, string>>;
    processing?: boolean;
    onOpenChange: (open: boolean) => void;
    onChange: <K extends keyof BookCategoryFormData>(
        field: K,
        value: BookCategoryFormData[K],
    ) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

// PLBS Phase 3.2 (F11): Shared create/edit category dialog for administrators.
export function CategoryFormDialog({
    open,
    category,
    data,
    errors,
    processing = false,
    onOpenChange,
    onChange,
    onSubmit,
}: CategoryFormDialogProps) {
    const errorSummaryRef = useRef<HTMLDivElement>(null);
    const errorMessages = Object.values(errors).filter(
        (msg): msg is string => Boolean(msg),
    );
    const isEditing = Boolean(category);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        onSubmit(event);
        if (errorMessages.length > 0) {
            errorSummaryRef.current?.focus();
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {isEditing ? 'Edit category' : 'Add category'}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? 'Update the category details below.'
                            : 'Create a new book category for the library catalog.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {errorMessages.length > 0 && (
                        <div
                            ref={errorSummaryRef}
                            tabIndex={-1}
                            className="outline-none"
                        >
                            <AlertError
                                title="Unable to save category."
                                errors={errorMessages}
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="category-name">Category name</Label>
                        <Input
                            id="category-name"
                            name="name"
                            value={data.name}
                            onChange={(e) => onChange('name', e.target.value)}
                            required
                            placeholder="e.g. Computer Science"
                            className="h-11"
                            aria-invalid={Boolean(errors.name)}
                            aria-describedby={
                                errors.name ? 'category-name-error' : undefined
                            }
                        />
                        <InputError
                            id="category-name-error"
                            message={errors.name}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="category-description">
                            Description (optional)
                        </Label>
                        <textarea
                            id="category-description"
                            name="description"
                            rows={3}
                            value={data.description}
                            onChange={(e) =>
                                onChange('description', e.target.value)
                            }
                            placeholder="Brief description of books in this category"
                            aria-invalid={Boolean(errors.description)}
                            aria-describedby={
                                errors.description
                                    ? 'category-description-error'
                                    : undefined
                            }
                            className="flex min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:ring-destructive/40"
                        />
                        <InputError
                            id="category-description-error"
                            message={errors.description}
                        />
                    </div>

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
                            type="submit"
                            className="h-11"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            {isEditing ? 'Save changes' : 'Create category'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
