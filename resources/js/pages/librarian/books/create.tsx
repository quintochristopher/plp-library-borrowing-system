import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { FormEvent } from 'react';
import { BookForm } from '@/components/books/book-form';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { BookCategory, BookFormData } from '@/types/book';

type LibrarianBookCreateProps = {
    categories?: BookCategory[];
    canManageMedia?: boolean;
};

// PLBS Phase 3.2 (F10): Librarian add-book page wired to Inertia useForm.
export default function LibrarianBooksCreate({
    categories = [],
    canManageMedia = false,
}: LibrarianBookCreateProps) {
    const { data, setData, post, processing, progress, errors } =
        useForm<BookFormData>({
            title: '',
            author: '',
            isbn: '',
            category_id: '',
            publication_year: '',
            description: '',
            ...(canManageMedia && { cover_image: null, digital_pdf: null }),
        });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/librarian/books');
    };

    return (
        <>
            <Head title="Add Book" />

            <div
                className={cn(
                    'mx-auto flex w-full flex-col gap-6 p-4 sm:p-6',
                    canManageMedia ? 'max-w-6xl' : 'max-w-3xl',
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

                <Heading
                    title="Add Book"
                    description="Create a new title in the library catalog."
                />

                <BookForm
                    data={data}
                    categories={categories}
                    errors={errors}
                    processing={processing}
                    uploadProgress={progress?.percentage}
                    canManageMedia={canManageMedia}
                    submitLabel="Add book"
                    cancelHref="/librarian/books"
                    onChange={(field, value) =>
                        setData((prev) => ({ ...prev, [field]: value }))
                    }
                    onSubmit={handleSubmit}
                />
            </div>
        </>
    );
}
