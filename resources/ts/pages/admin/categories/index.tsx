import { Head, useForm } from '@inertiajs/react';
import { FolderOpen, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CategoryFormDialog } from '@/components/admin/categories/category-form-dialog';
import { CategoryTable } from '@/components/admin/categories/category-table';
import AlertError from '@/components/alert-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
    const [search, setSearch] = useState('');
    const term = search.trim().toLowerCase();
    const matchingCategories = categories.filter(
        (category) =>
            category.name.toLowerCase().includes(term) ||
            category.description?.toLowerCase().includes(term),
    );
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

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Input
                        type="search"
                        aria-label="Search categories"
                        placeholder="Search categories"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="h-11 w-full sm:w-72"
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
                                    Create a category so librarians can classify
                                    catalog books.
                                </p>
                            </div>
                            {canManageCategories && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-11"
                                    onClick={openCreateDialog}
                                >
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Add first category
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : matchingCategories.length === 0 ? (
                    <p role="status" className="text-sm text-muted-foreground">
                        No categories match your search.
                    </p>
                ) : (
                    <CategoryTable
                        categories={matchingCategories}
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

AdminCategoriesIndex.layout = {
    headerHeading: {
        title: 'Book Categories',
        description:
            'Organize library catalog categories for browsing and filtering.',
    },
};
