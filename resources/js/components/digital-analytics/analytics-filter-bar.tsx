import { Calendar, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type {
    DigitalAnalyticsFilters,
    DigitalDateRangePreset,
} from '@/types/digital-analytics';

const RANGE_OPTIONS: { value: DigitalDateRangePreset; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: 'year', label: 'This year' },
    { value: 'custom', label: 'Custom' },
];

type AnalyticsFilterBarProps = {
    filters: DigitalAnalyticsFilters;
    period: {
        label: string;
        start: string;
        end: string;
        asOf: string;
    };
    loading: boolean;
    onApply: (patch: Partial<DigitalAnalyticsFilters>) => void;
    onReset: () => void;
};

export function AnalyticsFilterBar({
    filters,
    period,
    loading,
    onApply,
    onReset,
}: AnalyticsFilterBarProps) {
    const [showCustom, setShowCustom] = useState(filters.range === 'custom');
    const [startDate, setStartDate] = useState(filters.start_date);
    const [endDate, setEndDate] = useState(filters.end_date);
    const [validationError, setValidationError] = useState<string | null>(null);

    const handlePresetClick = (preset: DigitalDateRangePreset) => {
        setValidationError(null);

        if (preset === 'custom') {
            setShowCustom(true);
            setStartDate(filters.start_date);
            setEndDate(filters.end_date);
            return;
        }

        setShowCustom(false);
        onApply({
            range: preset,
            start_date: '',
            end_date: '',
        });
    };

    const handleCustomSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!startDate || !endDate) {
            setValidationError('Please select both a start and end date.');
            return;
        }
        if (startDate > endDate) {
            setValidationError('End date must be on or after the start date.');
            return;
        }

        setValidationError(null);
        onApply({
            range: 'custom',
            start_date: startDate,
            end_date: endDate,
        });
    };

    const hasCustomFilters =
        filters.range !== '30d' ||
        filters.type !== 'all' ||
        filters.search !== '';

    return (
        <Card className="py-4 shadow-none">
            <CardContent className="space-y-4 px-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <Calendar className="size-3.5" aria-hidden="true" />
                            Period
                        </span>
                        <div
                            role="group"
                            aria-label="Date range presets"
                            className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1"
                        >
                            {RANGE_OPTIONS.map((option) => {
                                const isActive =
                                    option.value === 'custom'
                                        ? showCustom ||
                                          filters.range === 'custom'
                                        : !showCustom &&
                                          filters.range === option.value;

                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        disabled={loading}
                                        aria-pressed={isActive}
                                        onClick={() =>
                                            handlePresetClick(option.value)
                                        }
                                        className="min-h-8 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs"
                                    >
                                        {option.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span>
                            Showing{' '}
                            <strong className="font-medium text-foreground">
                                {period.label}
                            </strong>{' '}
                            ({period.start} to {period.end})
                        </span>
                        <span aria-hidden="true" className="hidden sm:inline">
                            &middot;
                        </span>
                        <span>As of {period.asOf}</span>
                        {hasCustomFilters && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={loading}
                                onClick={() => {
                                    setShowCustom(false);
                                    setValidationError(null);
                                    onReset();
                                }}
                                className="h-7 px-2 text-xs"
                            >
                                <RotateCcw
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                Reset
                            </Button>
                        )}
                    </div>
                </div>

                {showCustom && (
                    <form
                        onSubmit={handleCustomSubmit}
                        className="flex flex-wrap items-end gap-3 border-t border-border pt-3"
                    >
                        <div className="space-y-1">
                            <Label
                                htmlFor="analytics-start-date"
                                className="text-xs"
                            >
                                Start date
                            </Label>
                            <Input
                                id="analytics-start-date"
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="h-9 w-40 text-xs"
                                required
                            />
                        </div>
                        <div className="space-y-1">
                            <Label
                                htmlFor="analytics-end-date"
                                className="text-xs"
                            >
                                End date
                            </Label>
                            <Input
                                id="analytics-end-date"
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="h-9 w-40 text-xs"
                                required
                            />
                        </div>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={loading}
                            className="h-9"
                        >
                            Apply range
                        </Button>
                        {validationError && (
                            <p
                                role="alert"
                                className="text-xs font-medium text-destructive"
                            >
                                {validationError}
                            </p>
                        )}
                    </form>
                )}
            </CardContent>
        </Card>
    );
}
