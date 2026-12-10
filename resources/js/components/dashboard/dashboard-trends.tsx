import { useState } from 'react';
import {
    Bar,
    BarChart,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { DashboardTrends as TrendData } from '@/types/dashboard';

const periods = {
    daily: 'Last 30 days',
    weekly: 'Last 12 weeks',
    monthly: 'Last 12 months',
} as const;
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const dayFormat = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
});
const hourFormat = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    timeZone: 'UTC',
});
const axisTick = { fontSize: 11, fill: 'var(--muted-foreground)' };
const tooltipStyle = {
    background: 'var(--popover)',
    color: 'var(--popover-foreground)',
    borderColor: 'var(--border)',
    borderRadius: '0.5rem',
    fontSize: '0.75rem',
};
const chartMargin = { top: 8, right: 12, bottom: 0, left: 0 };

function formatDay(date: string) {
    return dayFormat.format(new Date(date));
}

function formatMonth(date: string) {
    return monthFormat.format(new Date(date));
}

function formatHour(hour: number) {
    return hourFormat.format(new Date(Date.UTC(2000, 0, 1, hour)));
}

function TrendLine({
    data,
    label,
    formatDate = formatDay,
    showDots = false,
}: {
    data: { date: string; value: number | null }[];
    label: string;
    formatDate?: (date: string) => string;
    showDots?: boolean;
}) {
    return (
        <ResponsiveContainer width="100%" height={160} minWidth={0}>
            <LineChart
                data={data}
                margin={chartMargin}
                accessibilityLayer
                title={label}
            >
                <XAxis
                    dataKey="date"
                    tick={axisTick}
                    tickFormatter={formatDate}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={45}
                />
                <YAxis
                    tick={axisTick}
                    width={34}
                    tickLine={false}
                    axisLine={false}
                    tickCount={4}
                    allowDecimals={showDots}
                />
                <Tooltip
                    labelFormatter={(label) =>
                        typeof label === 'string' ? formatDate(label) : label
                    }
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: 'var(--popover-foreground)' }}
                />
                <Line
                    dataKey="value"
                    name={label}
                    stroke="var(--primary)"
                    strokeWidth={2}
                    dot={showDots ? { r: 2.5, fill: 'var(--primary)' } : false}
                    isAnimationActive={false}
                />
            </LineChart>
        </ResponsiveContainer>
    );
}

function PeakHours({ counts }: { counts: TrendData['hours'] }) {
    const dayTotals = counts.map((row) =>
        row.reduce((sum, count) => sum + count, 0),
    );
    const hourTotals = hours.map((hour) =>
        counts.reduce((sum, row) => sum + row[hour], 0),
    );
    const busiestDay = dayTotals.indexOf(Math.max(...dayTotals));
    const peakHour = hourTotals.indexOf(Math.max(...hourTotals));
    const max = Math.max(...counts.flat());

    return (
        <Card className="min-w-0 gap-3 py-4 shadow-none">
            <CardHeader className="px-4">
                <h3 className="text-sm font-semibold">
                    Peak hours and busiest days
                </h3>
            </CardHeader>
            <CardContent className="space-y-2 px-4">
                {max === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        No checkouts in the last 30 days.
                    </p>
                ) : (
                    <>
                        <p className="text-xs text-muted-foreground">
                            Busiest day{' '}
                            <strong className="text-foreground">
                                {days[busiestDay]}
                            </strong>
                            <span aria-hidden="true"> · </span>
                            Peak hour{' '}
                            <strong className="text-foreground">
                                {formatHour(peakHour)}
                            </strong>
                        </p>
                        <div
                            className="overflow-x-auto"
                            tabIndex={0}
                            role="region"
                            aria-label="Hourly checkout heatmap"
                        >
                            <table className="w-full min-w-72 table-fixed border-separate border-spacing-[2px]">
                                <caption className="sr-only">
                                    Checkouts by weekday and hour in Philippine
                                    time
                                </caption>
                                <thead>
                                    <tr>
                                        <th className="w-8">
                                            <span className="sr-only">Day</span>
                                        </th>
                                        {hours.map((hour) => (
                                            <th
                                                key={hour}
                                                scope="col"
                                                className="relative h-4 font-normal"
                                            >
                                                <span className="sr-only">
                                                    {formatHour(hour)}
                                                </span>
                                                {hour % 6 === 0 && (
                                                    <span
                                                        aria-hidden="true"
                                                        className="absolute inset-s-0 top-0 text-left text-[10px] whitespace-nowrap text-muted-foreground"
                                                    >
                                                        {formatHour(hour)}
                                                    </span>
                                                )}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {counts.map((row, day) => (
                                        <tr key={days[day]}>
                                            <th
                                                scope="row"
                                                className="h-3.5 text-left text-[10px] font-normal text-muted-foreground"
                                            >
                                                {days[day]}
                                            </th>
                                            {row.map((count, hour) => (
                                                <td
                                                    key={hour}
                                                    title={`${days[day]} ${formatHour(hour)} · ${count} checkouts`}
                                                    className="rounded-[2px] bg-muted"
                                                    style={
                                                        count > 0
                                                            ? {
                                                                  backgroundColor: `color-mix(in oklch, var(--primary) ${25 + (75 * count) / max}%, var(--muted))`,
                                                              }
                                                            : undefined
                                                    }
                                                >
                                                    <span className="sr-only">
                                                        {count}
                                                    </span>
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Last 30 days · Philippine time · Darker cells mean
                            more checkouts
                        </p>
                    </>
                )}
            </CardContent>
        </Card>
    );
}

function ReturnTiming({ returns }: { returns: TrendData['returns'] }) {
    const onTime = returns.reduce((sum, week) => sum + week.onTime, 0);
    const late = returns.reduce((sum, week) => sum + week.late, 0);
    const total = onTime + late;
    const percent = (count: number) => `${Math.round((100 * count) / total)}%`;

    return (
        <Card className="min-w-0 gap-3 py-4 shadow-none">
            <CardHeader className="px-4">
                <h3 className="text-sm font-semibold">
                    On-time vs. late returns
                </h3>
            </CardHeader>
            <CardContent className="space-y-2 px-4">
                {total === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        No returns in the last 12 weeks.
                    </p>
                ) : (
                    <>
                        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span>
                                <span
                                    aria-hidden="true"
                                    className="me-1.5 inline-block size-2 rounded-sm bg-primary"
                                />
                                On time {onTime.toLocaleString()} (
                                {percent(onTime)})
                            </span>
                            <span>
                                <span
                                    aria-hidden="true"
                                    className="me-1.5 inline-block size-2 rounded-sm bg-amber-500"
                                />
                                Late {late.toLocaleString()} ({percent(late)})
                            </span>
                        </p>
                        <ResponsiveContainer
                            width="100%"
                            height={160}
                            minWidth={0}
                        >
                            <BarChart
                                data={returns}
                                margin={chartMargin}
                                accessibilityLayer
                                title="Weekly on-time and late return counts"
                            >
                                <XAxis
                                    dataKey="date"
                                    tick={axisTick}
                                    tickFormatter={formatDay}
                                    tickLine={false}
                                    axisLine={false}
                                    minTickGap={38}
                                />
                                <YAxis
                                    tick={axisTick}
                                    width={34}
                                    tickLine={false}
                                    axisLine={false}
                                    allowDecimals={false}
                                    tickCount={4}
                                />
                                <Tooltip
                                    labelFormatter={(label) =>
                                        typeof label === 'string'
                                            ? formatDay(label)
                                            : label
                                    }
                                    contentStyle={tooltipStyle}
                                    itemStyle={{
                                        color: 'var(--popover-foreground)',
                                    }}
                                    cursor={false}
                                />
                                <Bar
                                    dataKey="onTime"
                                    name="On time"
                                    stackId="returns"
                                    fill="var(--primary)"
                                    isAnimationActive={false}
                                />
                                <Bar
                                    dataKey="late"
                                    name="Late"
                                    stackId="returns"
                                    fill="var(--color-amber-500)"
                                    isAnimationActive={false}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </>
                )}
            </CardContent>
        </Card>
    );
}

export function DashboardTrends({ trends }: { trends: TrendData }) {
    const [period, setPeriod] = useState<keyof typeof periods>('daily');
    const points = trends.volume[period];
    const checkouts = points.reduce((sum, point) => sum + point.count, 0);

    return (
        <section
            aria-labelledby="dashboard-trends-heading"
            className="min-w-0 space-y-3"
        >
            <h2 id="dashboard-trends-heading" className="text-lg font-semibold">
                Trends over time
            </h2>
            <div className="grid gap-3 lg:grid-cols-2">
                <Card className="min-w-0 gap-3 py-4 shadow-none">
                    <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 px-4">
                        <h3 className="text-sm font-semibold">
                            Borrowing volume
                        </h3>
                        <div
                            role="group"
                            aria-label="Borrowing volume interval"
                            className="inline-flex rounded-md bg-muted p-0.5"
                        >
                            {(['daily', 'weekly', 'monthly'] as const).map(
                                (option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        aria-pressed={period === option}
                                        onClick={() => setPeriod(option)}
                                        className="min-h-7 rounded-sm px-2 text-xs font-medium text-muted-foreground capitalize hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs"
                                    >
                                        {option}
                                    </button>
                                ),
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-2 px-4">
                        <p className="text-xs text-muted-foreground">
                            {periods[period]} · {checkouts.toLocaleString()}{' '}
                            checkouts
                        </p>
                        <TrendLine
                            data={points.map(({ date, count }) => ({
                                date,
                                value: count,
                            }))}
                            label="Checkouts"
                            formatDate={
                                period === 'monthly' ? formatMonth : formatDay
                            }
                        />
                    </CardContent>
                </Card>
                <PeakHours counts={trends.hours} />
                <Card className="min-w-0 gap-3 py-4 shadow-none">
                    <CardHeader className="px-4">
                        <h3 className="text-sm font-semibold">
                            Average loan duration
                        </h3>
                    </CardHeader>
                    <CardContent className="space-y-2 px-4">
                        {trends.averageDays === null ? (
                            <p className="text-sm text-muted-foreground">
                                No returns in the last 12 weeks.
                            </p>
                        ) : (
                            <>
                                <p className="flex flex-wrap items-baseline gap-2 text-xs text-muted-foreground">
                                    <strong className="text-lg font-semibold text-foreground">
                                        {trends.averageDays.toLocaleString()}{' '}
                                        days
                                    </strong>
                                    Last 12 weeks
                                </p>
                                <TrendLine
                                    data={trends.returns.map(
                                        ({ date, averageDays }) => ({
                                            date,
                                            value: averageDays,
                                        }),
                                    )}
                                    label="Average days"
                                    showDots
                                />
                            </>
                        )}
                    </CardContent>
                </Card>
                <ReturnTiming returns={trends.returns} />
            </div>
        </section>
    );
}
