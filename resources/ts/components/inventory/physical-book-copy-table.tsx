import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { InventoryCopy } from '@/types/inventory';
import { CopyConditionBadge } from './copy-condition-badge';
import { CopyStatusBadge } from './copy-status-badge';

type Props = {
    copies?: InventoryCopy[];
    showBook?: boolean;
    loading?: boolean;
    emptyMessage?: string;
    onEdit?: (copy: InventoryCopy, trigger: HTMLButtonElement) => void;
};

// F24/F27: Share copy details between the title page and monitoring page.
// Show an edit action only when the caller and server both enable it.
export function PhysicalBookCopyTable({
    copies,
    showBook = false,
    loading = false,
    emptyMessage = 'No physical copies have been registered.',
    onEdit,
}: Props) {
    if (loading) {
        return <Skeleton aria-hidden="true" className="h-28 w-full" />;
    }

    if (!copies?.length) {
        return (
            <Card>
                <CardContent className="py-4 text-center text-sm text-muted-foreground">
                    {copies ? emptyMessage : 'Copy records are unavailable.'}
                </CardContent>
            </Card>
        );
    }

    function editButton(copy: InventoryCopy) {
        if (!onEdit || !copy.update_url) return null;

        return (
            <Button
                type="button"
                variant="outline"
                className="min-h-11"
                aria-label={`Edit copy ${copy.accession_number}`}
                onClick={(event) => onEdit(copy, event.currentTarget)}
            >
                Edit copy
            </Button>
        );
    }

    const showActions = onEdit && copies.some((copy) => copy.update_url);

    return (
        <>
            <div className="hidden rounded-xl border bg-card md:block">
                <Table className="staff-table">
                    <caption className="sr-only">Physical book copies</caption>
                    <TableHeader>
                        <TableRow>
                            {showBook && (
                                <TableHead scope="col">Book title</TableHead>
                            )}
                            <TableHead scope="col">Accession number</TableHead>
                            <TableHead scope="col">Status</TableHead>
                            <TableHead scope="col">Condition</TableHead>
                            <TableHead scope="col">Registered</TableHead>
                            {showActions && (
                                <TableHead scope="col">Actions</TableHead>
                            )}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {copies.map((copy) => (
                            <TableRow key={copy.id}>
                                {showBook && (
                                    <TableCell className="min-w-32 wrap-anywhere whitespace-normal">
                                        {copy.book.title}
                                    </TableCell>
                                )}
                                <TableCell className="min-w-24 font-medium wrap-anywhere whitespace-normal">
                                    {copy.accession_number}
                                </TableCell>
                                <TableCell>
                                    <CopyStatusBadge
                                        status={copy.copy_status}
                                    />
                                </TableCell>
                                <TableCell>
                                    <CopyConditionBadge
                                        condition={copy.condition}
                                    />
                                    {copy.repair_flagged && (
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Flagged for repair
                                        </p>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <RegistrationDate value={copy.created_at} />
                                </TableCell>
                                {showActions && (
                                    <TableCell>{editButton(copy)}</TableCell>
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <ul
                aria-label="Physical book copies"
                className="grid gap-3 md:hidden"
            >
                {copies.map((copy) => (
                    <li key={copy.id}>
                        <Card className="py-4">
                            <CardContent className="space-y-3 px-4">
                                <dl className="grid grid-cols-2 gap-3 text-sm">
                                    {showBook && (
                                        <div className="col-span-2">
                                            <dt className="text-muted-foreground">
                                                Book title
                                            </dt>
                                            <dd className="font-semibold wrap-anywhere">
                                                {copy.book.title}
                                            </dd>
                                        </div>
                                    )}
                                    <div className="col-span-2">
                                        <dt className="text-muted-foreground">
                                            Accession number
                                        </dt>
                                        <dd className="font-medium wrap-anywhere">
                                            {copy.accession_number}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd>
                                            <CopyStatusBadge
                                                status={copy.copy_status}
                                            />
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-muted-foreground">
                                            Condition
                                        </dt>
                                        <dd>
                                            <CopyConditionBadge
                                                condition={copy.condition}
                                            />
                                            {copy.repair_flagged && (
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Flagged for repair
                                                </p>
                                            )}
                                        </dd>
                                    </div>
                                    <div className="col-span-2">
                                        <dt className="text-muted-foreground">
                                            Registered
                                        </dt>
                                        <dd>
                                            <RegistrationDate
                                                value={copy.created_at}
                                            />
                                        </dd>
                                    </div>
                                </dl>
                                {editButton(copy)}
                            </CardContent>
                        </Card>
                    </li>
                ))}
            </ul>
        </>
    );
}

function RegistrationDate({ value }: { value: string }) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return 'Date unavailable';

    return (
        <time dateTime={value}>
            {date.toLocaleDateString(undefined, { dateStyle: 'medium' })}
        </time>
    );
}
