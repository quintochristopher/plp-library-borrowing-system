import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type {
    DigitalRankedChartPoint,
    DigitalRequestDistribution,
    DigitalTrendInterval,
    DigitalTrendPoint,
} from '@/types/digital-analytics';

const dayFormatter = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});

const monthFormatter = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    year: '2-digit',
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

const VIEW_COLOR = 'var(--primary)';
const APPROVED_COLOR = '#10b981';
const PENDING_COLOR = '#f59e0b';
const REJECTED_COLOR = '#ef4444';
const CANCELLED_COLOR = '#94a3b8';

function formatDateLabel(date: string, interval: DigitalTrendInterval): string {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
        return date;
    }

    return interval === 'monthly'
        ? monthFormatter.format(parsed)
        : dayFormatter.format(parsed);
}

function EmptyChart({ message }: { message: string }) {
    return (
        <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center text-sm text-muted-foreground">
            {message}
        </div>
    );
}

export function AnalyticsCharts({
    trends,
    interval,
    onIntervalChange,
    mostAccessedBooks,
    requestDistribution,
    loading,
}: {
    trends: DigitalTrendPoint[];
    interval: DigitalTrendInterval;
    onIntervalChange: (interval: DigitalTrendInterval) => void;
    mostAccessedBooks: DigitalRankedChartPoint[];
    requestDistribution: DigitalRequestDistribution;
    loading: boolean;
}) {
    const hasTrendData = trends.some((point) => point.views > 0);
    const pieData = [
        {
            name: 'Approved',
            value: requestDistribution.approved,
            color: APPROVED_COLOR,
        },
        {
            name: 'Pending',
            value: requestDistribution.pending,
            color: PENDING_COLOR,
        },
        {
            name: 'Rejected',
            value: requestDistribution.rejected,
            color: REJECTED_COLOR,
        },
        {
            name: 'Cancelled',
            value: requestDistribution.cancelled,
            color: CANCELLED_COLOR,
        },
    ].filter((entry) => entry.value > 0);

    return (
        <section
            aria-labelledby="digital-analytics-charts-heading"
            aria-busy={loading}
            className="min-w-0 space-y-3"
        >
            <h2
                id="digital-analytics-charts-heading"
                className="text-lg font-semibold"
            >
                Usage visualizations
            </h2>

            {/* Row 1: Digital Views Trend + Request Status Distribution */}
            <div className="grid gap-3 lg:grid-cols-3">
                <Card className="min-w-0 gap-3 py-4 shadow-none lg:col-span-2">
                    <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 px-4">
                        <div>
                            <h3 className="text-sm font-semibold">
                                Digital Views Over Time
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Digital book PDF views over the selected period
                            </p>
                        </div>

                        <div
                            role="group"
                            aria-label="Trend interval"
                            className="inline-flex rounded-md bg-muted p-0.5"
                        >
                            {(['daily', 'weekly', 'monthly'] as const).map(
                                (option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        disabled={loading}
                                        aria-pressed={interval === option}
                                        onClick={() => onIntervalChange(option)}
                                        className="min-h-7 rounded-sm px-2.5 text-xs font-medium text-muted-foreground capitalize transition-colors hover:text-foreground disabled:opacity-50 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs"
                                    >
                                        {option}
                                    </button>
                                ),
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="px-4">
                        {loading ? (
                            <Skeleton className="h-60 w-full" />
                        ) : !hasTrendData ? (
                            <EmptyChart message="No digital book views recorded in this date range." />
                        ) : (
                            <ResponsiveContainer
                                width="100%"
                                height={240}
                                minWidth={0}
                            >
                                <AreaChart
                                    data={trends}
                                    margin={{
                                        top: 8,
                                        right: 12,
                                        bottom: 0,
                                        left: 0,
                                    }}
                                    accessibilityLayer
                                    title="Digital Views Over Time"
                                >
                                    <defs>
                                        <linearGradient
                                            id="digitalViewsGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >
                                            <stop
                                                offset="5%"
                                                stopColor={VIEW_COLOR}
                                                stopOpacity={0.25}
                                            />
                                            <stop
                                                offset="95%"
                                                stopColor={VIEW_COLOR}
                                                stopOpacity={0}
                                            />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="var(--border)"
                                    />
                                    <XAxis
                                        dataKey="date"
                                        tick={axisTick}
                                        tickFormatter={(value) =>
                                            formatDateLabel(
                                                String(value),
                                                interval,
                                            )
                                        }
                                        tickLine={false}
                                        axisLine={false}
                                        minTickGap={32}
                                    />
                                    <YAxis
                                        tick={axisTick}
                                        width={36}
                                        tickLine={false}
                                        axisLine={false}
                                        allowDecimals={false}
                                    />
                                    <Tooltip
                                        labelFormatter={(label) =>
                                            typeof label === 'string'
                                                ? formatDateLabel(
                                                      label,
                                                      interval,
                                                  )
                                                : label
                                        }
                                        contentStyle={tooltipStyle}
                                        itemStyle={{
                                            color: 'var(--popover-foreground)',
                                        }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="views"
                                        name="Views"
                                        stroke={VIEW_COLOR}
                                        fill="url(#digitalViewsGradient)"
                                        strokeWidth={2}
                                        isAnimationActive={false}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </CardContent>
                </Card>

                {/* Digital Borrowing Requests Status Donut */}
                <Card className="min-w-0 gap-3 py-4 shadow-none">
                    <CardHeader className="px-4">
                        <h3 className="text-sm font-semibold">
                            Digital Request Status
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Breakdown of digital borrowing requests in period
                        </p>
                    </CardHeader>
                    <CardContent className="space-y-3 px-4">
                        {loading ? (
                            <Skeleton className="h-60 w-full" />
                        ) : requestDistribution.total === 0 ? (
                            <EmptyChart message="No digital borrowing requests in this period." />
                        ) : (
                            <>
                                <ResponsiveContainer
                                    width="100%"
                                    height={180}
                                    minWidth={0}
                                >
                                    <PieChart
                                        accessibilityLayer
                                        title="Digital Request Status"
                                    >
                                        <Pie
                                            data={pieData}
                                            dataKey="value"
                                            nameKey="name"
                                            innerRadius={52}
                                            outerRadius={78}
                                            paddingAngle={2}
                                            isAnimationActive={false}
                                        >
                                            {pieData.map((entry) => (
                                                <Cell
                                                    key={entry.name}
                                                    fill={entry.color}
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={tooltipStyle}
                                            itemStyle={{
                                                color: 'var(--popover-foreground)',
                                            }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>

                                <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
                                    {[
                                        {
                                            label: 'Approved',
                                            value: requestDistribution.approved,
                                            color: APPROVED_COLOR,
                                        },
                                        {
                                            label: 'Pending',
                                            value: requestDistribution.pending,
                                            color: PENDING_COLOR,
                                        },
                                        {
                                            label: 'Rejected',
                                            value: requestDistribution.rejected,
                                            color: REJECTED_COLOR,
                                        },
                                        {
                                            label: 'Cancelled',
                                            value: requestDistribution.cancelled,
                                            color: CANCELLED_COLOR,
                                        },
                                    ].map((item) => (
                                        <div
                                            key={item.label}
                                            className="flex items-center justify-between gap-1"
                                        >
                                            <span className="flex items-center gap-1.5 text-muted-foreground">
                                                <span
                                                    aria-hidden="true"
                                                    className="inline-block size-2.5 rounded-xs"
                                                    style={{
                                                        backgroundColor:
                                                            item.color,
                                                    }}
                                                />
                                                {item.label}
                                            </span>
                                            <span className="font-semibold tabular-nums">
                                                {item.value.toLocaleString()}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Row 2: Most Accessed Books */}
            <Card className="min-w-0 gap-3 py-4 shadow-none">
                <CardHeader className="px-4">
                    <h3 className="text-sm font-semibold">
                        Most Accessed Books
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        Ranked by total digital PDF views in the selected period
                    </p>
                </CardHeader>
                <CardContent className="px-4">
                    {loading ? (
                        <Skeleton className="h-56 w-full" />
                    ) : mostAccessedBooks.length === 0 ? (
                        <EmptyChart message="No digital book views recorded in this period." />
                    ) : (
                        <ResponsiveContainer
                            width="100%"
                            height={240}
                            minWidth={0}
                        >
                            <BarChart
                                data={mostAccessedBooks}
                                layout="vertical"
                                margin={{
                                    top: 4,
                                    right: 16,
                                    bottom: 4,
                                    left: 4,
                                }}
                                accessibilityLayer
                                title="Most Accessed Books"
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    horizontal={false}
                                    stroke="var(--border)"
                                />
                                <XAxis
                                    type="number"
                                    tick={axisTick}
                                    tickLine={false}
                                    axisLine={false}
                                    allowDecimals={false}
                                />
                                <YAxis
                                    type="category"
                                    dataKey="shortTitle"
                                    width={150}
                                    tick={axisTick}
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <Tooltip
                                    contentStyle={tooltipStyle}
                                    itemStyle={{
                                        color: 'var(--popover-foreground)',
                                    }}
                                    labelFormatter={(_, payload) => {
                                        const item = payload?.[0]?.payload as
                                            | DigitalRankedChartPoint
                                            | undefined;
                                        return item ? item.title : '';
                                    }}
                                    cursor={{
                                        fill: 'var(--muted)',
                                        opacity: 0.4,
                                    }}
                                />
                                <Bar
                                    dataKey="count"
                                    name="Views"
                                    fill={VIEW_COLOR}
                                    radius={[0, 4, 4, 0]}
                                    maxBarSize={22}
                                    isAnimationActive={false}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </CardContent>
            </Card>
        </section>
    );
}
