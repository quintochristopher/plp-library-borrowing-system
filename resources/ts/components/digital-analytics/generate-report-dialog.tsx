import { Download, ExternalLink, FileText } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import AlertError from '@/components/alert-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import type {
    DigitalActivityTypeFilter,
    DigitalAnalyticsFilters,
    DigitalDateRangePreset,
} from '@/types/digital-analytics';

type ReportSectionKey =
    | 'executive_summary'
    | 'overview_statistics'
    | 'activity_trends'
    | 'most_accessed_books'
    | 'most_downloaded_books'
    | 'detailed_records'
    | 'analytical_insights';

const REPORT_SECTIONS: {
    key: ReportSectionKey;
    label: string;
    description: string;
}[] = [
    {
        key: 'executive_summary',
        label: 'Executive Summary',
        description: 'Key metrics, highlights, and auto-generated narrative',
    },
    {
        key: 'overview_statistics',
        label: 'Overview Statistics',
        description: 'Structured table with period-over-period comparisons',
    },
    {
        key: 'activity_trends',
        label: 'Digital Activity Trends',
        description:
            'High-resolution time-series, comparison, and distribution charts',
    },
    {
        key: 'most_accessed_books',
        label: 'Most Accessed Books',
        description: 'Ranked table of top viewed digital titles',
    },
    {
        key: 'most_downloaded_books',
        label: 'Most Downloaded Books',
        description: 'Ranked table of top downloaded digital titles',
    },
    {
        key: 'detailed_records',
        label: 'Detailed Activity Records',
        description: 'Complete multi-page log of all matching activities',
    },
    {
        key: 'analytical_insights',
        label: 'Analytical Insights',
        description: 'Factual observations and actionable recommendations',
    },
];

const ALL_SECTION_KEYS: ReportSectionKey[] = REPORT_SECTIONS.map(
    (section) => section.key,
);

const RANGE_OPTIONS: { value: DigitalDateRangePreset; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: 'year', label: 'This year' },
    { value: 'custom', label: 'Custom date range' },
];

const TYPE_OPTIONS: { value: DigitalActivityTypeFilter; label: string }[] = [
    { value: 'all', label: 'All Activities' },
    { value: 'view', label: 'Digital Book Views' },
    { value: 'download', label: 'PDF Downloads' },
];

function extractFilename(header: string | null, fallback: string): string {
    if (!header) return fallback;
    const match = header.match(/filename="?([^";]+)"?/i);
    return match?.[1] ?? fallback;
}

export function GenerateReportDialog({
    reportUrl,
    currentFilters,
}: {
    reportUrl: string;
    currentFilters: DigitalAnalyticsFilters;
}) {
    const [open, setOpen] = useState(false);
    const [title, setTitle] = useState('Digital Resource Usage Report');
    const [range, setRange] = useState<DigitalDateRangePreset>(
        currentFilters.range,
    );
    const [startDate, setStartDate] = useState(currentFilters.start_date);
    const [endDate, setEndDate] = useState(currentFilters.end_date);
    const [activityType, setActivityType] = useState<DigitalActivityTypeFilter>(
        currentFilters.type,
    );
    const [selectedSections, setSelectedSections] =
        useState<ReportSectionKey[]>(ALL_SECTION_KEYS);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleOpenChange = (nextOpen: boolean) => {
        if (generating) return;

        if (nextOpen) {
            setRange(currentFilters.range);
            setStartDate(currentFilters.start_date);
            setEndDate(currentFilters.end_date);
            setActivityType(currentFilters.type);
            setError(null);
        }

        setOpen(nextOpen);
    };

    const toggleSection = (key: ReportSectionKey, checked: boolean) => {
        setSelectedSections((prev) => {
            if (checked) {
                return prev.includes(key) ? prev : [...prev, key];
            }
            return prev.filter((item) => item !== key);
        });
    };

    const validateAndBuildUrl = (
        disposition: 'download' | 'inline',
    ): string | null => {
        if (selectedSections.length === 0) {
            setError(
                'Please select at least one section to include in the report.',
            );
            return null;
        }

        if (range === 'custom') {
            if (!startDate || !endDate) {
                setError('Please select both a start date and an end date.');
                return null;
            }
            if (startDate > endDate) {
                setError('End date must be on or after the start date.');
                return null;
            }
        }

        setError(null);

        const params = new URLSearchParams();
        const trimmedTitle = title.trim();
        if (trimmedTitle !== '') {
            params.set('title', trimmedTitle);
        }
        params.set('range', range);
        if (range === 'custom') {
            params.set('start_date', startDate);
            params.set('end_date', endDate);
        }
        params.set('type', activityType);
        params.set('disposition', disposition);
        selectedSections.forEach((section) => {
            params.append('sections[]', section);
        });

        return `${reportUrl}?${params.toString()}`;
    };

    const handlePreview = () => {
        const url = validateAndBuildUrl('inline');
        if (!url) return;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const handleDownload = async () => {
        const url = validateAndBuildUrl('download');
        if (!url) return;

        setGenerating(true);
        setError(null);

        try {
            const response = await fetch(url, {
                method: 'GET',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/pdf',
                },
            });

            if (!response.ok) {
                throw new Error(
                    response.status === 403
                        ? 'You are not authorized to generate this report.'
                        : 'Unable to generate the PDF report. Please check your filters and try again.',
                );
            }

            const contentType = response.headers.get('Content-Type') ?? '';
            if (!contentType.includes('application/pdf')) {
                throw new Error(
                    'The server returned an unexpected response instead of a PDF document.',
                );
            }

            const blob = await response.blob();
            const filename = extractFilename(
                response.headers.get('Content-Disposition'),
                'Digital_Resource_Usage_Report.pdf',
            );

            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = objectUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

            toast.success('Official PDF report downloaded.');
            setOpen(false);
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : 'Failed to generate the PDF report.';
            setError(message);
        } finally {
            setGenerating(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button type="button" size="sm" className="h-9 gap-1.5">
                    <FileText className="size-4" aria-hidden="true" />
                    Generate Report
                </Button>
            </DialogTrigger>

            <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
                <DialogHeader className="shrink-0 border-b border-border px-6 py-4 pr-12">
                    <DialogTitle>Generate Official PDF Report</DialogTitle>
                    <DialogDescription>
                        Configure the reporting period, scope, and sections to
                        download a formatted institutional PDF report.
                    </DialogDescription>
                </DialogHeader>

                <div className="min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent] space-y-4 overflow-y-auto px-6 py-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/40 [&::-webkit-scrollbar-track]:bg-transparent">
                    {error && (
                        <AlertError
                            title="Report generation error"
                            errors={[error]}
                        />
                    )}

                    {/* Report Title */}
                    <div className="space-y-1.5">
                        <Label htmlFor="report-title">Report title</Label>
                        <Input
                            id="report-title"
                            value={title}
                            maxLength={150}
                            disabled={generating}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Digital Resource Usage Report"
                        />
                    </div>

                    {/* Period & Activity Type */}
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="report-range">
                                Reporting period
                            </Label>
                            <Select
                                value={range}
                                disabled={generating}
                                onValueChange={(value) =>
                                    setRange(value as DigitalDateRangePreset)
                                }
                            >
                                <SelectTrigger id="report-range">
                                    <SelectValue placeholder="Select period" />
                                </SelectTrigger>
                                <SelectContent>
                                    {RANGE_OPTIONS.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="report-activity-type">
                                Activity type
                            </Label>
                            <Select
                                value={activityType}
                                disabled={generating}
                                onValueChange={(value) =>
                                    setActivityType(
                                        value as DigitalActivityTypeFilter,
                                    )
                                }
                            >
                                <SelectTrigger id="report-activity-type">
                                    <SelectValue placeholder="Select activity type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {TYPE_OPTIONS.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Custom Date Range */}
                    {range === 'custom' && (
                        <div className="grid gap-3 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label
                                    htmlFor="report-start-date"
                                    className="text-xs"
                                >
                                    Start date
                                </Label>
                                <Input
                                    id="report-start-date"
                                    type="date"
                                    value={startDate}
                                    disabled={generating}
                                    onChange={(e) =>
                                        setStartDate(e.target.value)
                                    }
                                    className="h-9 text-xs"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label
                                    htmlFor="report-end-date"
                                    className="text-xs"
                                >
                                    End date
                                </Label>
                                <Input
                                    id="report-end-date"
                                    type="date"
                                    value={endDate}
                                    disabled={generating}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="h-9 text-xs"
                                />
                            </div>
                        </div>
                    )}

                    {/* Report Sections */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>Report contents</Label>
                            <button
                                type="button"
                                disabled={generating}
                                onClick={() =>
                                    setSelectedSections(
                                        selectedSections.length ===
                                            ALL_SECTION_KEYS.length
                                            ? []
                                            : ALL_SECTION_KEYS,
                                    )
                                }
                                className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
                            >
                                {selectedSections.length ===
                                ALL_SECTION_KEYS.length
                                    ? 'Deselect all'
                                    : 'Select all'}
                            </button>
                        </div>

                        <div className="divide-y divide-border rounded-lg border border-border">
                            {REPORT_SECTIONS.map((section) => {
                                const checked = selectedSections.includes(
                                    section.key,
                                );
                                return (
                                    <label
                                        key={section.key}
                                        htmlFor={`report-section-${section.key}`}
                                        className="flex cursor-pointer items-start gap-3 px-3 py-2.5 transition-colors hover:bg-muted/40"
                                    >
                                        <Checkbox
                                            id={`report-section-${section.key}`}
                                            checked={checked}
                                            disabled={generating}
                                            onCheckedChange={(value) =>
                                                toggleSection(
                                                    section.key,
                                                    Boolean(value),
                                                )
                                            }
                                            className="mt-0.5"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-sm leading-tight font-medium text-foreground">
                                                {section.label}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                {section.description}
                                            </p>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <DialogFooter className="shrink-0 flex-col gap-2 border-t border-border bg-muted/20 px-6 py-3.5 sm:flex-row sm:justify-between">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={generating || selectedSections.length === 0}
                        onClick={handlePreview}
                        className="gap-1.5"
                    >
                        <ExternalLink className="size-4" aria-hidden="true" />
                        Preview PDF
                    </Button>

                    <div className="flex items-center justify-end gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            disabled={generating}
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={
                                generating || selectedSections.length === 0
                            }
                            onClick={handleDownload}
                            className="gap-1.5"
                        >
                            {generating ? (
                                <Spinner className="size-4" />
                            ) : (
                                <Download
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            )}
                            {generating ? 'Generating PDF...' : 'Download PDF'}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
