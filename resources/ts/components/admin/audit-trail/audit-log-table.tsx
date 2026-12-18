import { Eye } from 'lucide-react';
import {
    AuditCategoryBadge,
    AuditStatusBadge,
} from '@/components/admin/audit-trail/audit-log-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { AuditLogEntry } from '@/types/audit-log';

type AuditLogTableProps = {
    logs: AuditLogEntry[];
    onInspect: (log: AuditLogEntry) => void;
};

export function AuditLogTable({ logs, onInspect }: AuditLogTableProps) {
    return (
        <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[175px]">Timestamp</TableHead>
                        <TableHead className="min-w-[180px]">Actor</TableHead>
                        <TableHead className="min-w-[165px]">Action</TableHead>
                        <TableHead className="min-w-[160px]">
                            Module &amp; Resource
                        </TableHead>
                        <TableHead className="min-w-[260px]">
                            Description
                        </TableHead>
                        <TableHead className="w-[100px]">Outcome</TableHead>
                        <TableHead className="w-[90px] text-right">
                            Details
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {logs.map((log) => (
                        <TableRow key={log.id}>
                            <TableCell className="align-top text-xs whitespace-nowrap text-muted-foreground">
                                <time dateTime={log.occurred_at}>
                                    {log.occurred_at_formatted}
                                </time>
                            </TableCell>
                            <TableCell className="align-top">
                                <div className="font-medium">
                                    {log.actor_name ??
                                        'System / Unauthenticated'}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {log.actor_email ?? 'No email recorded'}
                                    {log.actor_role
                                        ? ` · ${log.actor_role}`
                                        : ''}
                                </div>
                            </TableCell>
                            <TableCell className="align-top">
                                <div className="flex flex-col items-start gap-1">
                                    <AuditCategoryBadge
                                        category={log.action_category}
                                        label={log.action_category_label}
                                    />
                                    <code className="text-xs text-muted-foreground">
                                        {log.action}
                                    </code>
                                </div>
                            </TableCell>
                            <TableCell className="align-top">
                                <div className="flex flex-col items-start gap-1">
                                    <Badge
                                        variant="secondary"
                                        className="font-normal"
                                    >
                                        {log.module_label}
                                    </Badge>
                                    {(log.subject_label ||
                                        log.subject_type) && (
                                        <span className="max-w-[200px] truncate text-xs text-muted-foreground">
                                            {log.subject_label ??
                                                `${log.subject_type}${log.subject_id ? ` #${log.subject_id}` : ''}`}
                                        </span>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell className="align-top text-sm whitespace-normal">
                                {log.description}
                            </TableCell>
                            <TableCell className="align-top">
                                <AuditStatusBadge
                                    status={log.status}
                                    label={log.status_label}
                                />
                            </TableCell>
                            <TableCell className="text-right align-top">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onInspect(log)}
                                    aria-label={`Inspect audit log #${log.id}`}
                                >
                                    <Eye className="size-4" />
                                    <span className="sr-only sm:not-sr-only">
                                        View
                                    </span>
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
