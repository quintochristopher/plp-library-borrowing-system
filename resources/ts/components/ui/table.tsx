import type { HTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

// Keep native table semantics while applying shared project styling.
export function Table({
    className,
    ...props
}: HTMLAttributes<HTMLTableElement>) {
    return (
        <table
            className={cn('w-full caption-bottom text-sm', className)}
            {...props}
        />
    );
}

export function TableHeader({
    className,
    ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
    return (
        <thead
            className={cn('[&_tr]:border-b', className)}
            {...props}
        />
    );
}

export function TableBody({
    className,
    ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
    return (
        <tbody
            className={cn('[&_tr:last-child]:border-0', className)}
            {...props}
        />
    );
}

export function TableRow({
    className,
    ...props
}: HTMLAttributes<HTMLTableRowElement>) {
    return (
        <tr
            className={cn(
                'border-b transition-colors hover:bg-muted/50',
                className,
            )}
            {...props}
        />
    );
}

export function TableHead({
    className,
    ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
    return (
        <th
            scope="col"
            className={cn(
                'h-12 px-4 text-left align-middle font-medium text-muted-foreground',
                className,
            )}
            {...props}
        />
    );
}

export function TableCell({
    className,
    ...props
}: HTMLAttributes<HTMLTableCellElement>) {
    return (
        <td
            className={cn('p-4 align-middle', className)}
            {...props}
        />
    );
}
