import { Head, useForm } from '@inertiajs/react';
import { FolderOpen, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CategoryFormDialog } from '@/components/admin/categories/category-form-dialog';
import { CategoryTable } from '@/components/admin/categories/category-table';
import AlertError from '@/components/alert-error';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { BookCategory, BookCategoryFormData } from '@/types/book';

type AdminCategoriesIndexProps = {
    categories?: BookCategory[];
    canManageCategories?: boolean;
    error?: string | null;
};

// PLBS Phase 3.2 (F11): Administrator book category management page.
// Supports listing, creating, and editing categories; destructive deletion is omitted
// until category retirement rules are defined on the server.
export default function AdminCategoriesIndex({
    categories = [],
    canManageCategories = true,
    error = null,
}: AdminCategoriesIndexProps) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<BookCategory | null>(
        null,
    );

    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<BookCategoryFormData>({
            name: '',
            description: '',
        });

    const openCreateDialog = () => {
        setEditingCategory(null);
        reset();
        clearErrors();
        setDialogOpen(true);
    };

    const openEditDialog = (category: BookCategory) => {
        setEditingCategory(category);
        setData({
            name: category.name,
            description: category.description ?? '',
        });
        clearErrors();
        setDialogOpen(true);
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (editingCategory) {
            put(`/admin/categories/${editingCategory.id}`, {
                onSuccess: () => setDialogOpen(false),
            });
            return;
        }

        post('/admin/categories', {
            onSuccess: () => setDialogOpen(false),
        });
    };

    return (
        <>
            <Head title="Book Categories" />

            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Book Categories"
                        description="Organize library catalog categories for browsing and filtering."
                    />
                    {canManageCategories && (
                        <Button
                            type="button"
                            className="h-11"
                            onClick={openCreateDialog}
                        >
                            <Plus className="size-4" aria-hidden="true" />
                            Add category
                        </Button>
                    )}
                </div>

                {error && (
                    <AlertError
                        title="Unable to load categories"
                        errors={[error]}
                    />
                )}

                {categories.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                            <FolderOpen
                                className="size-10 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <div className="space-y-1">
                                <h2 className="text-lg font-semibold">
                                    No categories yet
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Create a category so librarians can classify catalog books.
                                </p>
                            </div>
                            {canManageCategories && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-11"
                                    onClick={openCreateDialog}
                                >
                                    <Plus className="size-4" aria-hidden="true" />
                                    Add first category
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <CategoryTable
                        categories={categories}
                        onEditClick={openEditDialog}
                        canEdit={canManageCategories}
                    />
                )}

                <CategoryFormDialog
                    open={dialogOpen}
                    category={editingCategory}
                    data={data}
                    errors={errors}
                    processing={processing}
                    onOpenChange={setDialogOpen}
                    onChange={(field, value) =>
                        setData((prev) => ({ ...prev, [field]: value }))
                    }
                    onSubmit={handleSubmit}
                />
            </div>
        </>
    );
}
