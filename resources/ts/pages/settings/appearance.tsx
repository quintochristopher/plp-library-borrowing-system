import { Head, usePage } from '@inertiajs/react';
import { Check } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import AppearanceTabs from '@/components/appearance-tabs';
import { TransactionStatusBadge } from '@/components/borrowing/transaction-status-badge';
import { accentColors, useAppearancePreferences } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';

const textSizes = [
    { value: 'standard', label: 'Standard' },
    { value: 'large', label: 'Large' },
] as const;

const tableSpacings = [
    { value: 'comfortable', label: 'Comfortable' },
    { value: 'compact', label: 'Compact' },
] as const;

function PreferenceButton({
    selected,
    className,
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
    return (
        <button
            {...props}
            type="button"
            aria-pressed={selected}
            className={cn(
                'inline-flex min-h-9 items-center justify-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                selected
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'bg-card text-foreground hover:bg-muted',
                className,
            )}
        />
    );
}

export default function Appearance() {
    const { capabilities } = usePage().props;
    const { accentColor, textSize, tableSpacing, updatePreference } =
        useAppearancePreferences();

    return (
        <>
            <Head title="Appearance settings" />

            <div className="space-y-5">
                <header>
                    <h1 className="text-xl font-semibold">Appearance</h1>
                    <p className="text-sm text-muted-foreground">
                        Saved on this browser
                    </p>
                </header>

                <section className="flex flex-wrap items-start gap-x-6 gap-y-4 rounded-lg border bg-card p-4">
                    <div className="space-y-2">
                        <h2 className="font-semibold">Theme</h2>
                        <AppearanceTabs />
                    </div>

                    <fieldset className="min-w-0">
                        <legend className="mb-2 font-semibold">
                            Accent color
                        </legend>
                        <div className="flex flex-wrap gap-2">
                            {accentColors.map(({ value, label, swatch }) => (
                                <PreferenceButton
                                    key={value}
                                    selected={accentColor === value}
                                    onClick={() =>
                                        updatePreference('accentColor', value)
                                    }
                                >
                                    <span
                                        aria-hidden="true"
                                        className="grid size-5 shrink-0 place-items-center rounded-full border border-white/45 text-white"
                                        style={{ backgroundColor: swatch }}
                                    >
                                        {accentColor === value && (
                                            <Check className="size-3" />
                                        )}
                                    </span>
                                    {label}
                                </PreferenceButton>
                            ))}
                        </div>
                    </fieldset>
                </section>

                <fieldset className="min-w-0 rounded-lg border bg-card p-4">
                    <legend className="sr-only">Text size</legend>
                    <h2 className="mb-2 font-semibold">Text size</h2>
                    <div className="flex flex-wrap gap-2">
                        {textSizes.map(({ value, label }) => (
                            <PreferenceButton
                                key={value}
                                selected={textSize === value}
                                onClick={() =>
                                    updatePreference('textSize', value)
                                }
                            >
                                {label}
                            </PreferenceButton>
                        ))}
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {textSizes.map(({ value, label }) => (
                            <div
                                key={value}
                                className="flex min-w-0 flex-col gap-1"
                            >
                                <p className="text-sm text-muted-foreground">
                                    {label} preview
                                </p>
                                <div
                                    className={cn(
                                        'flex-1 space-y-1 rounded-md border p-3 wrap-anywhere',
                                        textSize === value && 'border-primary',
                                    )}
                                >
                                    <p
                                        className={cn(
                                            'font-semibold',
                                            value === 'large' && 'text-lg',
                                        )}
                                    >
                                        Introduction to Library Science
                                    </p>
                                    <p
                                        className={cn(
                                            'text-muted-foreground',
                                            value === 'standard' && 'text-sm',
                                        )}
                                    >
                                        Due Dec 21, 2026
                                    </p>
                                    <TransactionStatusBadge
                                        status="borrowed"
                                        className={
                                            value === 'large'
                                                ? 'text-sm'
                                                : undefined
                                        }
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </fieldset>

                {capabilities.canManageBorrowing && (
                    <fieldset className="min-w-0 rounded-lg border bg-card p-4">
                        <legend className="sr-only">Staff table spacing</legend>
                        <h2 className="mb-2 font-semibold">Staff tables</h2>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm">Table spacing</span>
                            <div className="flex flex-wrap gap-2">
                                {tableSpacings.map(({ value, label }) => (
                                    <PreferenceButton
                                        key={value}
                                        selected={tableSpacing === value}
                                        onClick={() =>
                                            updatePreference(
                                                'tableSpacing',
                                                value,
                                            )
                                        }
                                    >
                                        {label}
                                    </PreferenceButton>
                                ))}
                            </div>
                        </div>
                        <div
                            aria-hidden="true"
                            className="mt-3 grid grid-cols-2 items-start gap-3"
                        >
                            {tableSpacings.map(({ value }) => (
                                <div
                                    key={value}
                                    className={cn(
                                        'divide-y overflow-hidden rounded-md border',
                                        tableSpacing === value &&
                                            'border-primary',
                                    )}
                                >
                                    {[1, 2, 3].map((row) => (
                                        <div
                                            key={row}
                                            className={cn(
                                                'grid grid-cols-[2fr_1fr_1fr] gap-3 px-3',
                                                value === 'compact'
                                                    ? 'py-2'
                                                    : 'py-3',
                                            )}
                                        >
                                            <span className="h-2 rounded-sm bg-border" />
                                            <span className="h-2 rounded-sm bg-border" />
                                            <span className="h-2 rounded-sm bg-border" />
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </fieldset>
                )}
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Appearance settings',
            href: editAppearance(),
        },
    ],
};
