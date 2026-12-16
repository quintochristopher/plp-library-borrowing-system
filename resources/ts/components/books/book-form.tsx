import { Link } from '@inertiajs/react';
import { BookOpen, FileText } from 'lucide-react';
import {
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type ReactNode,
} from 'react';
import AlertError from '@/components/alert-error';
import { BookCover } from '@/components/books/book-cover';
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
import { cn } from '@/lib/utils';
import type { Book, BookCategory, BookFormData } from '@/types/book';

type BookFormProps = {
    data: BookFormData;
    categories: BookCategory[];
    errors: Partial<Record<keyof BookFormData, string>>;
    processing?: boolean;
    uploadProgress?: number;
    canManageMedia?: boolean;
    coverUrl?: string | null;
    hasUploadedCover?: boolean;
    currentPdf?: Pick<
        NonNullable<Book['digital_file']>,
        'original_name' | 'file_size'
    > | null;
    submitLabel: string;
    cancelHref: string;
    onChange: <K extends keyof BookFormData>(
        field: K,
        value: BookFormData[K],
    ) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

type BookAttachmentProps = {
    id: string;
    label: 'Cover' | 'PDF';
    accept: string;
    help: string;
    file?: File | null;
    currentName?: string;
    size?: number | null;
    canRemove: boolean;
    pendingRemoval?: boolean;
    error?: string;
    onSelect: (file: File | null) => void;
    onToggleRemoval: () => void;
    preview: ReactNode;
};

function BookAttachment({
    id,
    label,
    accept,
    help,
    file,
    currentName,
    size,
    canRemove,
    pendingRemoval,
    error,
    onSelect,
    onToggleRemoval,
    preview,
}: BookAttachmentProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const attachment = label === 'PDF' ? label : 'cover';
    const name = file?.name ?? currentName;
    const fileSize = file?.size ?? size;

    return (
        <div
            className="space-y-3 rounded-lg border p-4"
            role="group"
            aria-labelledby={id + '-label'}
        >
            <h3 id={id + '-label'} className="text-sm font-medium">
                {label}
            </h3>
            <div className="flex items-center gap-3">
                {preview}
                <div className="min-w-0 space-y-1 text-sm" aria-live="polite">
                    <p className="font-medium wrap-anywhere">
                        {name ?? `No ${attachment} selected`}
                    </p>
                    {!pendingRemoval && fileSize != null && (
                        <p className="text-xs text-muted-foreground">
                            {new Intl.NumberFormat(undefined, {
                                maximumFractionDigits: 1,
                            }).format(fileSize / 1024)}{' '}
                            KB
                        </p>
                    )}
                    {pendingRemoval && (
                        <p className="text-destructive">
                            Will be removed when saved.
                        </p>
                    )}
                </div>
            </div>
            <input
                ref={inputRef}
                id={id}
                type="file"
                accept={accept}
                hidden
                onChange={(event) => {
                    const selected = event.currentTarget.files?.[0];
                    if (selected) onSelect(selected);
                }}
            />
            <div className="flex flex-wrap gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    type="button"
                    aria-label={`${name ? 'Replace' : 'Choose'} ${attachment}`}
                    aria-describedby={
                        id + (error ? `-help ${id}-error` : '-help')
                    }
                    onClick={() => inputRef.current?.click()}
                >
                    {name ? 'Replace' : 'Choose file'}
                </Button>
                {file ? (
                    <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        aria-label={`Clear ${attachment} selection`}
                        onClick={() => {
                            if (inputRef.current) inputRef.current.value = '';
                            onSelect(null);
                        }}
                    >
                        Clear selection
                    </Button>
                ) : (
                    canRemove && (
                        <Button
                            variant="ghost"
                            size="sm"
                            type="button"
                            className={
                                pendingRemoval ? undefined : 'text-destructive'
                            }
                            aria-label={
                                pendingRemoval
                                    ? `Undo ${attachment} removal`
                                    : `Remove ${attachment}`
                            }
                            onClick={onToggleRemoval}
                        >
                            {pendingRemoval ? 'Undo' : 'Remove'}
                        </Button>
                    )
                )}
            </div>
            <p id={id + '-help'} className="text-xs text-muted-foreground">
                {help}
            </p>
            <InputError id={id + '-error'} message={error} />
        </div>
    );
}

// PLBS Phase 3.2 (F10): Shared add/edit book form.
// Excludes derived copy counts so librarians cannot manually override server availability.
export function BookForm({
    data,
    categories,
    errors,
    processing = false,
    uploadProgress,
    canManageMedia = false,
    coverUrl,
    hasUploadedCover = false,
    currentPdf,
    submitLabel,
    cancelHref,
    onChange,
    onSubmit,
}: BookFormProps) {
    const errorSummaryRef = useRef<HTMLDivElement>(null);
    const [previewUrl, setPreviewUrl] = useState<string>();
    const coverFile = data.cover_image;

    useEffect(() => {
        if (!coverFile) {
            setPreviewUrl(undefined);
            return;
        }

        const url = URL.createObjectURL(coverFile);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [coverFile]);

    const errorMessages = Object.values(errors).filter((msg): msg is string =>
        Boolean(msg),
    );

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        onSubmit(event);
        if (errorMessages.length > 0) {
            errorSummaryRef.current?.focus();
        }
    };

    const categoryField = (
        <div className={cn('space-y-2', canManageMedia && '@sm:col-span-2')}>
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
            <InputError id="book-category-error" message={errors.category_id} />
        </div>
    );

    return (
        <form
            onSubmit={handleSubmit}
            className={cn(
                'space-y-6',
                canManageMedia
                    ? '@container'
                    : 'rounded-xl border bg-card px-6 py-12 text-card-foreground shadow-sm',
            )}
        >
            {errorMessages.length > 0 && (
                <div
                    ref={errorSummaryRef}
                    tabIndex={-1}
                    className="outline-none"
                >
                    <AlertError
                        title="Unable to save book. Please check the errors below."
                        errors={errorMessages}
                    />
                </div>
            )}

            <div
                className={cn(
                    'grid gap-6',
                    canManageMedia &&
                        'items-start @3xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]',
                )}
            >
                <section
                    className={cn(
                        'min-w-0',
                        canManageMedia &&
                            'rounded-xl border bg-card p-4 text-card-foreground shadow-sm sm:p-6',
                    )}
                    aria-labelledby={
                        canManageMedia ? 'book-details-heading' : undefined
                    }
                >
                    {canManageMedia && (
                        <h2
                            id="book-details-heading"
                            className="mb-5 font-semibold"
                        >
                            Book details
                        </h2>
                    )}
                    <div
                        className={cn(
                            'grid gap-5',
                            canManageMedia
                                ? '@sm:grid-cols-2'
                                : 'gap-6 sm:grid-cols-2',
                        )}
                    >
                        <div
                            className={cn(
                                'space-y-2',
                                canManageMedia
                                    ? '@sm:col-span-2'
                                    : 'sm:col-span-2',
                            )}
                        >
                            <Label htmlFor="book-title">Title</Label>
                            <Input
                                id="book-title"
                                name="title"
                                value={data.title}
                                onChange={(e) =>
                                    onChange('title', e.target.value)
                                }
                                required
                                placeholder="Enter book title"
                                className="h-11"
                                aria-invalid={Boolean(errors.title)}
                                aria-describedby={
                                    errors.title
                                        ? 'book-title-error'
                                        : undefined
                                }
                            />
                            <InputError
                                id="book-title-error"
                                message={errors.title}
                            />
                        </div>

                        <div
                            className={cn(
                                'space-y-2',
                                canManageMedia && '@sm:col-span-2',
                            )}
                        >
                            <Label htmlFor="book-author">Author</Label>
                            <Input
                                id="book-author"
                                name="author"
                                value={data.author}
                                onChange={(e) =>
                                    onChange('author', e.target.value)
                                }
                                required
                                placeholder="Author name"
                                className="h-11"
                                aria-invalid={Boolean(errors.author)}
                                aria-describedby={
                                    errors.author
                                        ? 'book-author-error'
                                        : undefined
                                }
                            />
                            <InputError
                                id="book-author-error"
                                message={errors.author}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="book-isbn">ISBN (optional)</Label>
                            <Input
                                id="book-isbn"
                                name="isbn"
                                maxLength={20}
                                value={data.isbn}
                                onChange={(e) =>
                                    onChange(
                                        'isbn',
                                        e.target.value.replace(/[^0-9X-]/g, ''),
                                    )
                                }
                                placeholder="e.g. 978-0-13-468599-1"
                                className="h-11"
                                aria-invalid={Boolean(errors.isbn)}
                                aria-describedby={
                                    errors.isbn ? 'book-isbn-error' : undefined
                                }
                            />
                            <InputError
                                id="book-isbn-error"
                                message={errors.isbn}
                            />
                        </div>

                        {!canManageMedia && categoryField}

                        <div className="space-y-2">
                            <Label htmlFor="book-year">Publication year</Label>
                            <Input
                                id="book-year"
                                name="publication_year"
                                inputMode="numeric"
                                pattern="[1-9][0-9]{3}"
                                maxLength={4}
                                value={data.publication_year}
                                onChange={(e) => {
                                    const input = e.currentTarget;
                                    const year = input.value;
                                    if (/\D/.test(year)) return;

                                    const latestYear =
                                        new Date().getFullYear() + 1;
                                    input.setCustomValidity(
                                        Number(year) > latestYear
                                            ? `Enter a year no later than ${latestYear}.`
                                            : '',
                                    );
                                    onChange('publication_year', year);
                                }}
                                required
                                placeholder="e.g. 2024"
                                className="h-11"
                                aria-invalid={Boolean(errors.publication_year)}
                                aria-describedby={
                                    errors.publication_year
                                        ? 'book-year-error'
                                        : undefined
                                }
                            />
                            <InputError
                                id="book-year-error"
                                message={errors.publication_year}
                            />
                        </div>

                        {canManageMedia && categoryField}

                        <div
                            className={cn(
                                'space-y-2',
                                canManageMedia
                                    ? '@sm:col-span-2'
                                    : 'sm:col-span-2',
                            )}
                        >
                            <Label htmlFor="book-description">
                                Description
                            </Label>
                            <textarea
                                id="book-description"
                                name="description"
                                rows={4}
                                value={data.description}
                                onChange={(e) =>
                                    onChange('description', e.target.value)
                                }
                                placeholder="Brief summary of the book"
                                aria-invalid={Boolean(errors.description)}
                                aria-describedby={
                                    errors.description
                                        ? 'book-description-error'
                                        : undefined
                                }
                                className="flex min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:ring-destructive/40"
                            />
                            <InputError
                                id="book-description-error"
                                message={errors.description}
                            />
                        </div>
                    </div>
                </section>

                {canManageMedia && (
                    <fieldset
                        className="min-w-0 rounded-xl border bg-card p-4 text-card-foreground shadow-sm sm:p-6"
                        aria-labelledby="book-files-heading"
                        disabled={processing}
                    >
                        <h2
                            id="book-files-heading"
                            className="mb-5 font-semibold"
                        >
                            Book files
                        </h2>

                        <div className="space-y-5">
                            <BookAttachment
                                id="book-cover"
                                label="Cover"
                                accept="image/jpeg,image/png,image/webp"
                                help="JPEG, PNG, or WebP up to 5 MB."
                                file={coverFile}
                                currentName={
                                    coverUrl
                                        ? hasUploadedCover
                                            ? 'Current uploaded cover'
                                            : 'Starter cover'
                                        : undefined
                                }
                                canRemove={hasUploadedCover}
                                pendingRemoval={data.remove_cover}
                                error={
                                    errors.cover_image ?? errors.remove_cover
                                }
                                onSelect={(file) => {
                                    onChange('cover_image', file);
                                    if (file && data.remove_cover)
                                        onChange('remove_cover', false);
                                }}
                                onToggleRemoval={() =>
                                    onChange('remove_cover', !data.remove_cover)
                                }
                                preview={
                                    previewUrl ||
                                    (coverUrl && !data.remove_cover) ? (
                                        <BookCover
                                            title={data.title}
                                            coverUrl={previewUrl ?? coverUrl}
                                            className="w-16 shrink-0 object-contain"
                                        />
                                    ) : (
                                        <BookOpen
                                            className="size-5 shrink-0 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                    )
                                }
                            />

                            <BookAttachment
                                id="book-pdf"
                                label="PDF"
                                accept=".pdf,application/pdf"
                                help="One PDF up to 25 MB."
                                file={data.digital_pdf}
                                currentName={currentPdf?.original_name}
                                size={currentPdf?.file_size}
                                canRemove={Boolean(currentPdf)}
                                pendingRemoval={data.remove_pdf}
                                error={errors.digital_pdf ?? errors.remove_pdf}
                                onSelect={(file) => {
                                    onChange('digital_pdf', file);
                                    if (file && data.remove_pdf)
                                        onChange('remove_pdf', false);
                                }}
                                onToggleRemoval={() =>
                                    onChange('remove_pdf', !data.remove_pdf)
                                }
                                preview={
                                    <FileText
                                        className="size-5 shrink-0 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                }
                            />
                        </div>
                    </fieldset>
                )}
            </div>

            {uploadProgress !== undefined && (
                <div className="space-y-1">
                    <Label htmlFor="book-upload-progress">
                        Upload progress
                    </Label>
                    <progress
                        id="book-upload-progress"
                        value={uploadProgress}
                        max={100}
                        className="block h-2 w-full"
                    />
                </div>
            )}

            <div
                className={cn(
                    'flex flex-wrap items-center gap-3',
                    canManageMedia && 'justify-end border-t pt-4',
                )}
            >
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
