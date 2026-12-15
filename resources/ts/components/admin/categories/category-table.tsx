import { Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { BookCategory } from '@/types/book';

type CategoryTableProps = {
    categories: BookCategory[];
    onEditClick: (category: BookCategory) => void;
    canEdit?: boolean;
};

// PLBS Phase 3.2 (F11): Administrator category list.
// Omits delete/archive actions until category retirement rules are approved by the server contract.
export function CategoryTable({
    categories,
    onEditClick,
    canEdit = true,
}: CategoryTableProps) {
    return (
        <>
            <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Category name</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead>Assigned books</TableHead>
                            <TableHead className="text-right">
                                Actions
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {categories.map((category) => (
                            <TableRow key={category.id}>
                                <TableCell className="font-medium">
                                    {category.name}
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                    {category.description || '—'}
                                </TableCell>
                                <TableCell>
                                    {typeof category.books_count ===
                                    'number' ? (
                                        <Badge variant="secondary">
                                            {category.books_count}{' '}
                                            {category.books_count === 1
                                                ? 'book'
                                                : 'books'}
                                        </Badge>
                                    ) : (
                                        '—'
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                    {canEdit && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="min-h-11"
                                            onClick={() =>
                                                onEditClick(category)
                                            }
                                        >
                                            <Pencil
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            Edit
                                        </Button>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <div className="grid gap-3 md:hidden">
                {categories.map((category) => (
                    <Card key={category.id} className="py-4">
                        <CardContent className="space-y-3 px-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h2 className="font-semibold">
                                        {category.name}
                                    </h2>
                                    {category.description && (
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {category.description}
                                        </p>
                                    )}
                                </div>
                                {typeof category.books_count === 'number' && (
                                    <Badge variant="secondary">
                                        {category.books_count}{' '}
                                        {category.books_count === 1
                                            ? 'book'
                                            : 'books'}
                                    </Badge>
                                )}
                            </div>
                            {canEdit && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-11 w-full"
                                    onClick={() => onEditClick(category)}
                                >
                                    <Pencil
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Edit category
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </>
    );
}
