import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { InventoryReportRow } from '@/types/reporting';

const columns = [
    ['total', 'Total copies'],
    ['available', 'Available status'],
    ['borrowed', 'Borrowed'],
    ['damaged', 'Damaged'],
    ['lost', 'Lost'],
    ['borrowable', 'Borrowable'],
] as const;

function count(row: InventoryReportRow, key: (typeof columns)[number][0]) {
    const value =
        key === 'borrowable' ? row.borrowable_copies : row.counts[key];
    return value == null ? 'Unavailable' : value.toLocaleString();
}

function TitleDetails({ row }: { row: InventoryReportRow }) {
    return (
        <div className="space-y-1">
            <p className="font-medium wrap-anywhere">{row.book.title}</p>
            <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">
                    {row.book.is_archived ? 'Archived' : 'Active'}
                </Badge>
                {row.category && (
                    <span className="text-xs wrap-anywhere text-muted-foreground">
                        {row.category}
                    </span>
                )}
            </div>
        </div>
    );
}

// F32: Display server aggregates per title. Available status counts stored
// copy states, whereas borrowability also requires an active catalog title.
export function InventoryReportTable({ rows }: { rows: InventoryReportRow[] }) {
    if (!rows.length)
        return (
            <p className="text-sm text-muted-foreground">
                No titles match these filters.
            </p>
        );

    return (
        <>
            <div className="hidden overflow-x-auto rounded-xl border bg-card lg:block">
                <Table className="staff-table">
                    <caption className="sr-only">
                        Current physical inventory by title
                    </caption>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Book title</TableHead>
                            {columns.map(([key, label]) => (
                                <TableHead key={key} className="text-right">
                                    {label}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow key={row.book.id}>
                                <TableCell>
                                    <TitleDetails row={row} />
                                </TableCell>
                                {columns.map(([key]) => (
                                    <TableCell
                                        key={key}
                                        className="text-right tabular-nums"
                                    >
                                        {count(row, key)}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:hidden">
                {rows.map((row) => (
                    <li key={row.book.id}>
                        <Card className="py-4">
                            <CardContent className="space-y-3 px-4">
                                <TitleDetails row={row} />
                                <dl className="grid grid-cols-2 gap-3 text-sm">
                                    {columns.map(([key, label]) => (
                                        <div key={key}>
                                            <dt className="text-muted-foreground">
                                                {label}
                                            </dt>
                                            <dd className="font-medium tabular-nums">
                                                {count(row, key)}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </CardContent>
                        </Card>
                    </li>
                ))}
            </ul>
        </>
    );
}
