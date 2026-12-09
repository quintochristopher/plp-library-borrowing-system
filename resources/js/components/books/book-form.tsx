import { Link } from '@inertiajs/react';
import { useRef, type FormEvent } from 'react';
import AlertError from '@/components/alert-error';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import type { BookCategory, BookFormData } from '@/types/book';

type BookFormProps = {
    data: BookFormData;
    categories: BookCategory[];
    errors: Partial<Record<keyof BookFormData, string>>;
    processing?: boolean;
    submitLabel: string;
    cancelHref: string;
    onChange: <K extends keyof BookFormData>(field: K, value: BookFormData[K]) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

// PLBS Phase 3.2 (F10): Shared add/edit book form.
// Excludes derived copy counts so librarians cannot manually override server availability.
export function BookForm({
    data,
    categories,
    errors,
    processing = false,
    submitLabel,
    cancelHref,
    onChange,
    onSubmit,
}: BookFormProps) {
    const errorSummaryRef = useRef<HTMLDivElement>(null);
    const errorMessages = Object.values(errors).filter(
        (msg): msg is string => Boolean(msg),
    );

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        onSubmit(event);
        if (errorMessages.length > 0) {
            errorSummaryRef.current?.focus();
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {errorMessages.length > 0 && (
                <div ref={errorSummaryRef} tabIndex={-1} className="outline-none">
                    <AlertError
                        title="Unable to save book. Please check the errors below."
                        errors={errorMessages}
                    />
                </div>
            )}

            <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="book-title">Title</Label>
                    <Input
                        id="book-title"
                        name="title"
                        value={data.title}
                        onChange={(e) => onChange('title', e.target.value)}
                        required
                        placeholder="Enter book title"
                        className="h-11"
                        aria-invalid={Boolean(errors.title)}
                        aria-describedby={errors.title ? 'book-title-error' : undefined}
                    />
                    <InputError id="book-title-error" message={errors.title} />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="book-author">Author</Label>
                    <Input
                        id="book-author"
                        name="author"
                        value={data.author}
                        onChange={(e) => onChange('author', e.target.value)}
                        required
                        placeholder="Author name"
                        className="h-11"
                        aria-invalid={Boolean(errors.author)}
                        aria-describedby={errors.author ? 'book-author-error' : undefined}
                    />
                    <InputError id="book-author-error" message={errors.author} />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="book-isbn">ISBN (optional)</Label>
                    <Input
                        id="book-isbn"
                        name="isbn"
                        value={data.isbn}
                        onChange={(e) => onChange('isbn', e.target.value)}
                        placeholder="e.g. 978-0-13-468599-1"
                        className="h-11"
                        aria-invalid={Boolean(errors.isbn)}
                        aria-describedby={errors.isbn ? 'book-isbn-error' : undefined}
                    />
                    <InputError id="book-isbn-error" message={errors.isbn} />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="book-category">Category</Label>
                    <Select
                        value={data.category_id}
                        onValueChange={(value) => onChange('category_id', value)}
                    >
                        <SelectTrigger
                            id="book-category"
                            className="h-11 w-full"
                            aria-invalid={Boolean(errors.category_id)}
                            aria-describedby={
                                errors.category_id ? 'book-category-error' : undefined
                            }
                        >
                            <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map((category) => (
                                <SelectItem
                                    key={category.id}
                                    value={String(category.id)}
                                >
                                    {category.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <InputError
                        id="book-category-error"
                        message={errors.category_id}
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="book-year">Publication year</Label>
                    <Input
                        id="book-year"
                        name="publication_year"
                        type="number"
                        inputMode="numeric"
                        min={1000}
                        max={new Date().getFullYear() + 1}
                        value={data.publication_year}
                        onChange={(e) =>
                            onChange('publication_year', e.target.value)
                        }
                        required
                        placeholder="e.g. 2024"
                        className="h-11"
                        aria-invalid={Boolean(errors.publication_year)}
                        aria-describedby={
                            errors.publication_year ? 'book-year-error' : undefined
                        }
                    />
                    <InputError
                        id="book-year-error"
                        message={errors.publication_year}
                    />
                </div>

                <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="book-description">Description</Label>
                    <textarea
                        id="book-description"
                        name="description"
                        rows={4}
                        value={data.description}
                        onChange={(e) => onChange('description', e.target.value)}
                        placeholder="Brief summary of the book"
                        aria-invalid={Boolean(errors.description)}
                        aria-describedby={
                            errors.description ? 'book-description-error' : undefined
                        }
                        className="flex min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:ring-destructive/40"
                    />
                    <InputError
                        id="book-description-error"
                        message={errors.description}
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" className="h-11" disabled={processing}>
                    {processing && <Spinner />}
                    {submitLabel}
                </Button>
                <Button asChild variant="outline" className="h-11">
                    <Link href={cancelHref}>Cancel</Link>
                </Button>
            </div>
        </form>
    );
}
