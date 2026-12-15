import { router } from '@inertiajs/react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const SEARCH_DEBOUNCE_MS = 300;

// F30–F32: Send rendered filter fields as a GET query. The server validates
// values, scopes records, and returns the applied filters with the result.
export function ReportQueryForm({
    label,
    url,
    disabled,
    compact,
    action,
    children,
}: {
    label: string;
    url?: string;
    disabled?: boolean;
    compact?: boolean;
    action?: ReactNode;
    children: ReactNode;
}) {
    const errorId = useId();
    const [visiting, setVisiting] = useState(false);
    const [error, setError] = useState('');

    const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
        undefined,
    );
    const activeVisit = useRef<(() => void) | undefined>(undefined);
    const visitVersion = useRef(0);

    useEffect(() => {
        function cancelSearch() {
            clearTimeout(searchTimer.current);
            searchTimer.current = undefined;
        }

        const stopListening = router.on('before', ({ detail: { visit } }) => {
            if (!visit.prefetch) cancelSearch();
        });
        window.addEventListener('popstate', cancelSearch);

        return () => {
            stopListening();
            window.removeEventListener('popstate', cancelSearch);
            cancelSearch();
            ++visitVersion.current;
            activeVisit.current?.();
        };
    }, []);

    function apply(form: HTMLFormElement, delay = 0) {
        clearTimeout(searchTimer.current);
        searchTimer.current = undefined;
        const version = ++visitVersion.current;
        activeVisit.current?.();
        activeVisit.current = undefined;
        setVisiting(false);
        if (!url || disabled) return;

        const query: Record<string, string> = {};
        for (const [key, value] of new FormData(form)) {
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
        if (form.querySelector('input[type="date"]:invalid')) return;

        const visit = () => {
            searchTimer.current = undefined;
            router.get(url, query, {
                preserveScroll: true,
                preserveState: true,
                replace: true,
                onCancelToken: (token) => {
                    activeVisit.current = () => token.cancel();
                },
                onStart: () => setVisiting(true),
                onFinish: () => {
                    if (visitVersion.current === version) {
                        activeVisit.current = undefined;
                        setVisiting(false);
                    }
                },
            });
        };

        if (delay) {
            searchTimer.current = setTimeout(visit, delay);
        } else {
            visit();
        }
    }

    return (
        <form
            aria-label={label}
            aria-busy={visiting}
            aria-describedby={error ? errorId : undefined}
            onSubmit={(event) => event.preventDefault()}
            onChange={(event) => {
                const isSearch =
                    event.target instanceof HTMLInputElement &&
                    event.target.type === 'search';
                apply(event.currentTarget, isSearch ? SEARCH_DEBOUNCE_MS : 0);
            }}
            className={cn('space-y-3', action && '@container')}
        >
            <fieldset
                disabled={!url || disabled}
                className={cn(
                    'min-w-0 gap-3',
                    compact
                        ? 'flex flex-wrap items-end'
                        : 'grid sm:grid-cols-2',
                    !compact &&
                        (action
                            ? 'items-end @3xl:grid-cols-[minmax(0,2fr)_minmax(7rem,1fr)_minmax(9rem,1fr)_auto_auto]'
                            : 'lg:grid-cols-4'),
                )}
            >
                <legend className="sr-only">{label}</legend>
                {children}
                <div
                    className={cn(
                        !compact &&
                            (action ? '@3xl:col-start-4' : 'sm:col-span-full'),
                    )}
                >
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        onClick={(event) => {
                            const form = event.currentTarget.form;
                            if (!form) return;
                            for (const field of form.querySelectorAll(
                                'input, select',
                            )) {
                                if (
                                    field instanceof HTMLInputElement ||
                                    field instanceof HTMLSelectElement
                                ) {
                                    field.value = '';
                                }
                            }
                            apply(form);
                        }}
                    >
                        Clear filters
                    </Button>
                </div>
                {action && (
                    <div
                        className={
                            compact ? '@3xl:ml-auto' : '@3xl:col-start-5'
                        }
                    >
                        {action}
                    </div>
                )}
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
