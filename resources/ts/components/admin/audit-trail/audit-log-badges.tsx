import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { AuditActionCategory, AuditStatus } from '@/types/audit-log';

const categoryStyles: Record<AuditActionCategory, string> = {
    create: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
    read: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-300',
    update: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300',
    delete: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300',
    auth: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/50 dark:text-violet-300',
    approval:
        'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-300',
    circulation:
        'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300',
    export: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300',
    upload: 'border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900/60 dark:bg-cyan-950/50 dark:text-cyan-300',
    archive:
        'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/50 dark:text-orange-300',
    security:
        'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700 dark:border-fuchsia-900/60 dark:bg-fuchsia-950/50 dark:text-fuchsia-300',
};

const statusStyles: Record<AuditStatus, string> = {
    success:
        'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
    failed: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300',
};

export function AuditCategoryBadge({
    category,
    label,
    className,
}: {
    category: AuditActionCategory;
    label: string;
    className?: string;
}) {
    return (
        <Badge
            variant="outline"
            className={cn(
                'font-medium whitespace-nowrap',
                categoryStyles[category],
                className,
            )}
        >
            {label}
        </Badge>
    );
}

export function AuditStatusBadge({
    status,
    label,
    className,
}: {
    status: AuditStatus;
    label: string;
    className?: string;
}) {
    return (
        <Badge
            variant="outline"
            className={cn(
                'font-medium whitespace-nowrap',
                statusStyles[status],
                className,
            )}
        >
            {label}
        </Badge>
    );
}
