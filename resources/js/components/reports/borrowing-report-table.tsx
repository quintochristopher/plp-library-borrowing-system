import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { BorrowingReportRow } from '@/types/reporting';

// F31: Read-only aggregates of physical loan events by title. The summary
// above the table comes from the full dataset even when rows are paginated.
export function BorrowingReportTable({ rows }: { rows: BorrowingReportRow[] }) {
    if (!rows.length)
        return (
            <p className="text-sm text-muted-foreground">
                No borrowing activity matches this period.
            </p>
        );
    return (
        <>
            <div className="hidden overflow-x-auto rounded-xl border bg-card md:block">
                <Table className="staff-table">
                    <caption className="sr-only">
                        Physical borrowing activity by title
                    </caption>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Book title</TableHead>
                            <TableHead className="text-right">
                                Loans released
                            </TableHead>
                            <TableHead className="text-right">
                                Returns recorded
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map(({ book, released, returned }) => (
                            <TableRow key={book.id}>
                                <TableCell className="font-medium wrap-anywhere">
                                    {book.title}
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                    {released.toLocaleString()}
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                    {returned.toLocaleString()}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <ul className="grid gap-3 md:hidden">
                {rows.map(({ book, released, returned }) => (
                    <li key={book.id}>
                        <Card className="py-4">
                            <CardContent className="space-y-2 px-4">
                                <h3 className="font-medium wrap-anywhere">
                                    {book.title}
                                </h3>
                                <dl className="grid grid-cols-2 gap-2 text-sm">
                                    <div>
                                        <dt>Loans released</dt>
                                        <dd className="font-medium tabular-nums">
                                            {released.toLocaleString()}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Returns recorded</dt>
                                        <dd className="font-medium tabular-nums">
                                            {returned.toLocaleString()}
                                        </dd>
                                    </div>
                                </dl>
                            </CardContent>
                        </Card>
                    </li>
                ))}
            </ul>
        </>
    );
}
