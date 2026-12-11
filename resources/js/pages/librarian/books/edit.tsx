import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, BookOpen } from 'lucide-react';
import type { FormEvent } from 'react';
import { BookForm } from '@/components/books/book-form';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Book, BookCategory, BookFormData } from '@/types/book';

type LibrarianBookEditProps = {
    book?: Book | null;
    categories?: BookCategory[];
    canManageMedia?: boolean;
    hasUploadedCover?: boolean;
    currentPdf?: Pick<
        NonNullable<Book['digital_file']>,
        'original_name' | 'file_size'
    > | null;
};

// PLBS Phase 3.2 (F10): Librarian edit-book page reusing BookForm and server validation errors.
export default function LibrarianBooksEdit({
    book = null,
    categories = [],
    canManageMedia = false,
    hasUploadedCover,
    currentPdf,
}: LibrarianBookEditProps) {
    const {
        data,
        setData,
        post,
        put,
        transform,
        processing,
        progress,
        errors,
    } = useForm<BookFormData>({
        title: book?.title ?? '',
        author: book?.author ?? '',
        isbn: book?.isbn ?? '',
        category_id: book?.category_id ? String(book.category_id) : '',
        publication_year:
            book?.publication_year !== null &&
            book?.publication_year !== undefined
                ? String(book.publication_year)
                : '',
        description: book?.description ?? '',
        ...(canManageMedia && {
            cover_image: null,
            digital_pdf: null,
            remove_cover: false,
            remove_pdf: false,
        }),
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!book) return;
        const url = `/librarian/books/${book.id}`;

        if (data.cover_image || data.digital_pdf) {
            transform((fields) => ({ ...fields, _method: 'put' }));
            post(url, { forceFormData: true });
        } else {
            transform((fields) => fields);
            put(url);
        }
    };

    return (
        <>
            <Head title={book ? `Edit ${book.title}` : 'Edit Book'} />

            <div
                className={cn(
                    'mx-auto flex w-full flex-col gap-6 p-4 sm:p-6',
                    canManageMedia && book ? 'max-w-6xl' : 'max-w-3xl',
                )}
            >
                <div>
                    <Button asChild variant="ghost" className="min-h-11">
                        <Link href="/librarian/books">
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Back to manage books
                        </Link>
                    </Button>
                </div>

                {!book ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                            <BookOpen
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <h1 className="text-lg font-semibold">
                                    Book not found
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    This title could not be loaded for editing.
                                </p>
                            </div>
                            <Button asChild variant="outline" className="h-11">
                                <Link href="/librarian/books">
                                    Return to manage books
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <Heading
                            title="Edit Book"
                            description={`Update catalog details for ${book.title}.`}
                        />

                        <BookForm
                            data={data}
                            categories={categories}
                            errors={errors}
                            processing={processing}
                            uploadProgress={progress?.percentage}
                            canManageMedia={canManageMedia}
                            coverUrl={book.cover_url}
                            hasUploadedCover={hasUploadedCover}
                            currentPdf={currentPdf}
                            submitLabel="Save changes"
                            cancelHref="/librarian/books"
                            onChange={(field, value) =>
                                setData((prev) => ({
                                    ...prev,
                                    [field]: value,
                                }))
                            }
                            onSubmit={handleSubmit}
                        />
                    </>
                )}
            </div>
        </>
    );
}
