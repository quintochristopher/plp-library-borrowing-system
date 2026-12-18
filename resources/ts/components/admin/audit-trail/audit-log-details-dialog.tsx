import {
    AuditCategoryBadge,
    AuditStatusBadge,
} from '@/components/admin/audit-trail/audit-log-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { AuditLogEntry } from '@/types/audit-log';

type AuditLogDetailsDialogProps = {
    log: AuditLogEntry;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

function formatFieldValue(value: unknown): string {
    if (value === null || value === undefined) {
        return '—';
    }
    if (typeof value === 'boolean') {
        return value ? 'Yes' : 'No';
    }
    if (typeof value === 'string' || typeof value === 'number') {
        return String(value);
    }

    return JSON.stringify(value, null, 2);
}

export function AuditLogDetailsDialog({
    log,
    open,
    onOpenChange,
}: AuditLogDetailsDialogProps) {
    const oldEntries = log.old_values ?? {};
    const newEntries = log.new_values ?? {};
    const diffKeys = Array.from(
        new Set([...Object.keys(oldEntries), ...Object.keys(newEntries)]),
    );
    const metadataEntries = Object.entries(log.metadata ?? {});

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex flex-wrap items-center gap-2">
                        <span>Audit Entry #{log.id}</span>
                        <AuditCategoryBadge
                            category={log.action_category}
                            label={log.action_category_label}
                        />
                        <AuditStatusBadge
                            status={log.status}
                            label={log.status_label}
                        />
                    </DialogTitle>
                    <DialogDescription>{log.description}</DialogDescription>
                </DialogHeader>

                <div className="space-y-5 text-sm">
                    <dl className="grid gap-4 rounded-lg border bg-muted/30 p-4 sm:grid-cols-2">
                        <div>
                            <dt className="font-medium text-muted-foreground">
                                Actor
                            </dt>
                            <dd className="mt-1 font-medium">
                                {log.actor_name ?? 'System / Unauthenticated'}
                            </dd>
                            {log.actor_email && (
                                <dd className="text-xs break-all text-muted-foreground">
                                    {log.actor_email}
                                    {log.actor_role
                                        ? ` (${log.actor_role})`
                                        : ''}
                                </dd>
                            )}
                        </div>
                        <div>
                            <dt className="font-medium text-muted-foreground">
                                Timestamp (PHT)
                            </dt>
                            <dd className="mt-1 font-medium">
                                {log.occurred_at_formatted}
                            </dd>
                        </div>
                        <div>
                            <dt className="font-medium text-muted-foreground">
                                Action Event
                            </dt>
                            <dd className="mt-1">
                                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                                    {log.action}
                                </code>
                            </dd>
                        </div>
                        <div>
                            <dt className="font-medium text-muted-foreground">
                                Module
                            </dt>
                            <dd className="mt-1">
                                <Badge variant="secondary">
                                    {log.module_label}
                                </Badge>
                            </dd>
                        </div>
                        {(log.subject_type || log.subject_label) && (
                            <div className="sm:col-span-2">
                                <dt className="font-medium text-muted-foreground">
                                    Affected Resource
                                </dt>
                                <dd className="mt-1 font-medium">
                                    {log.subject_type ?? 'Resource'}
                                    {log.subject_id
                                        ? ` #${log.subject_id}`
                                        : ''}
                                    {log.subject_label
                                        ? ` — ${log.subject_label}`
                                        : ''}
                                </dd>
                            </div>
                        )}
                        {log.ip_address && (
                            <div>
                                <dt className="font-medium text-muted-foreground">
                                    IP Address
                                </dt>
                                <dd className="mt-1 font-mono text-xs">
                                    {log.ip_address}
                                </dd>
                            </div>
                        )}
                        {log.user_agent && (
                            <div className="sm:col-span-2">
                                <dt className="font-medium text-muted-foreground">
                                    User Agent
                                </dt>
                                <dd className="mt-1 font-mono text-xs break-all text-muted-foreground">
                                    {log.user_agent}
                                </dd>
                            </div>
                        )}
                    </dl>

                    {diffKeys.length > 0 && (
                        <section className="space-y-2">
                            <h3 className="text-sm font-semibold">
                                Recorded Value Changes
                            </h3>
                            <div className="overflow-x-auto rounded-lg border">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b bg-muted/40 text-muted-foreground">
                                        <tr>
                                            <th className="px-3 py-2 font-medium">
                                                Field
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                Previous Value
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                New Value
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {diffKeys.map((key) => (
                                            <tr key={key}>
                                                <td className="px-3 py-2 font-mono font-medium">
                                                    {key}
                                                </td>
                                                <td className="px-3 py-2 break-all whitespace-pre-wrap text-muted-foreground">
                                                    {formatFieldValue(
                                                        oldEntries[key],
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 font-medium break-all whitespace-pre-wrap">
                                                    {formatFieldValue(
                                                        newEntries[key],
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}

                    {metadataEntries.length > 0 && (
                        <section className="space-y-2">
                            <h3 className="text-sm font-semibold">
                                Contextual Metadata
                            </h3>
                            <dl className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-xs sm:grid-cols-2">
                                {metadataEntries.map(([key, value]) => (
                                    <div key={key} className="min-w-0">
                                        <dt className="font-mono text-muted-foreground">
                                            {key}
                                        </dt>
                                        <dd className="mt-0.5 font-medium break-all whitespace-pre-wrap">
                                            {formatFieldValue(value)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    )}
                </div>

                <DialogFooter>
                    <Button type="button" onClick={() => onOpenChange(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
