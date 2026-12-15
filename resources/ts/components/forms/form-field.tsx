import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';

export type FormControlAttributes = {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
};

type FormFieldProps = {
    id: string;
    label: string;
    error?: string;
    helperText?: string;
    children: (attributes: FormControlAttributes) => ReactNode;
};

export default function FormField({
    id,
    label,
    error,
    helperText,
    children,
}: FormFieldProps) {
    const helperId = helperText ? `${id}-help` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    // Let assistive technology announce helper text and errors with the control.
    const describedBy =
        [helperId, errorId].filter(Boolean).join(' ') || undefined;

    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>{label}</Label>
            {children({
                id,
                'aria-invalid': Boolean(error),
                'aria-describedby': describedBy,
            })}
            {helperText && (
                <p id={helperId} className="text-sm text-muted-foreground">
                    {helperText}
                </p>
            )}
            <InputError id={errorId} message={error} />
        </div>
    );
}
