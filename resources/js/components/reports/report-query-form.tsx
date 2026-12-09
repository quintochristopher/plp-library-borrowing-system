import { router } from '@inertiajs/react';
import { useId, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';

// F30–F32: Send rendered filter fields as a GET query. The server validates
// values, scopes records, and returns the applied filters with the result.
export function ReportQueryForm({
    label,
    url,
    disabled,
    children,
}: {
    label: string;
    url?: string;
    disabled?: boolean;
    children: ReactNode;
}) {
    const form = useRef<HTMLFormElement>(null);
    const errorId = useId();
    const [visiting, setVisiting] = useState(false);
    const [error, setError] = useState('');

    function visit(query: Record<string, string>) {
        if (!url || disabled || visiting) return;
        router.get(url, query, {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setVisiting(true),
            onFinish: () => setVisiting(false),
        });
    }

    function apply(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const query: Record<string, string> = {};
        for (const [key, value] of new FormData(event.currentTarget)) {
            if (typeof value === 'string' && value.trim())
                query[key] = value.trim();
        }
        if (
            query.start_date &&
            query.end_date &&
            query.end_date < query.start_date
        ) {
            setError('End date must be on or after the start date.');
            return;
        }
        setError('');
        visit(query);
    }

    return (
        <form
            ref={form}
            aria-label={label}
            aria-describedby={error ? errorId : undefined}
            onSubmit={apply}
            onChange={() => setError('')}
            className="space-y-3"
        >
            <fieldset
                disabled={!url || disabled || visiting}
                className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
                <legend className="sr-only">{label}</legend>
                {children}
                <div className="flex flex-wrap items-end gap-2 sm:col-span-full">
                    <Button type="submit" className="h-11">
                        Apply filters
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        onClick={() => {
                            form.current?.reset();
                            setError('');
                            visit({});
                        }}
                    >
                        Clear filters
                    </Button>
                </div>
            </fieldset>
            <InputError id={errorId} message={error} />
            {visiting && (
                <p role="status" className="text-sm text-muted-foreground">
                    Updating results…
                </p>
            )}
        </form>
    );
}
