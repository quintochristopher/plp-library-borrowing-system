import { useId } from 'react';
import { ReportQueryForm } from '@/components/reports/report-query-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ReportPeriod } from '@/types/reporting';

// F31: Both dates are calendar days. The server validates inclusive boundaries
// and applies them to each metric's own event date.
export function ReportPeriodFilter({
    period,
    url,
    loading,
}: {
    period: ReportPeriod;
    url?: string;
    loading?: boolean;
}) {
    const id = useId();
    return (
        <ReportQueryForm
            label="Borrowing report period"
            url={url}
            disabled={loading}
            key={JSON.stringify([period.start_date, period.end_date])}
        >
            <div className="space-y-2">
                <Label htmlFor={`${id}-start`}>Start date</Label>
                <Input
                    id={`${id}-start`}
                    name="start_date"
                    type="date"
                    defaultValue={period.start_date}
                    className="h-11"
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor={`${id}-end`}>End date (inclusive)</Label>
                <Input
                    id={`${id}-end`}
                    name="end_date"
                    type="date"
                    defaultValue={period.end_date}
                    className="h-11"
                />
            </div>
        </ReportQueryForm>
    );
}
