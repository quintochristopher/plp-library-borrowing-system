import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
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
    DigitalComparisonPoint,
    DigitalDistribution,
    DigitalRankedChartPoint,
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
const DOWNLOAD_COLOR = '#10b981';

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

function RankedHorizontalBarChart({
    title,
    subtitle,
    data,
    barColor,
    metricName,
    emptyMessage,
    loading,
}: {
    title: string;
    subtitle: string;
    data: DigitalRankedChartPoint[];
    barColor: string;
    metricName: string;
    emptyMessage: string;
    loading: boolean;
}) {
    return (
        <Card className="min-w-0 gap-3 py-4 shadow-none">
            <CardHeader className="px-4">
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="text-xs text-muted-foreground">{subtitle}</p>
            </CardHeader>
            <CardContent className="px-4">
                {loading ? (
                    <Skeleton className="h-56 w-full" />
                ) : data.length === 0 ? (
                    <EmptyChart message={emptyMessage} />
                ) : (
                    <ResponsiveContainer width="100%" height={240} minWidth={0}>
                        <BarChart
                            data={data}
                            layout="vertical"
                            margin={{ top: 4, right: 16, bottom: 4, left: 4 }}
                            accessibilityLayer
                            title={title}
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
                                width={135}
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
                                cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
                            />
                            <Bar
                                dataKey="count"
                                name={metricName}
                                fill={barColor}
                                radius={[0, 4, 4, 0]}
                                maxBarSize={22}
                                isAnimationActive={false}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    );
}

export function AnalyticsCharts({
    trends,
    interval,
    onIntervalChange,
    viewsVsDownloads,
    mostAccessedBooks,
    mostDownloadedBooks,
    distribution,
    loading,
}: {
    trends: DigitalTrendPoint[];
    interval: DigitalTrendInterval;
    onIntervalChange: (interval: DigitalTrendInterval) => void;
    viewsVsDownloads: DigitalComparisonPoint[];
    mostAccessedBooks: DigitalRankedChartPoint[];
    mostDownloadedBooks: DigitalRankedChartPoint[];
    distribution: DigitalDistribution;
    loading: boolean;
}) {
    const hasTrendData = trends.some((point) => point.total > 0);
    const pieData = [
        { name: 'Views', value: distribution.views, color: VIEW_COLOR },
        {
            name: 'Downloads',
            value: distribution.downloads,
            color: DOWNLOAD_COLOR,
        },
    ];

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

            {/* Row 1: Activity Trends + Distribution */}
            <div className="grid gap-3 lg:grid-cols-3">
                <Card className="min-w-0 gap-3 py-4 shadow-none lg:col-span-2">
                    <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 px-4">
                        <div>
                            <h3 className="text-sm font-semibold">
                                Digital Activity Trends
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                PDF views and downloads over the selected period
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
                            <EmptyChart message="No digital views or downloads recorded in this date range." />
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
                                    title="Digital Activity Trends"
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
                                        <linearGradient
                                            id="digitalDownloadsGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >
                                            <stop
                                                offset="5%"
                                                stopColor={DOWNLOAD_COLOR}
                                                stopOpacity={0.25}
                                            />
                                            <stop
                                                offset="95%"
                                                stopColor={DOWNLOAD_COLOR}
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
                                    <Legend
                                        wrapperStyle={{ fontSize: '0.75rem' }}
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
                                    <Area
                                        type="monotone"
                                        dataKey="downloads"
                                        name="Downloads"
                                        stroke={DOWNLOAD_COLOR}
                                        fill="url(#digitalDownloadsGradient)"
                                        strokeWidth={2}
                                        isAnimationActive={false}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </CardContent>
                </Card>

                {/* Activity Distribution Donut */}
                <Card className="min-w-0 gap-3 py-4 shadow-none">
                    <CardHeader className="px-4">
                        <h3 className="text-sm font-semibold">
                            Activity Distribution
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Proportion of views vs. downloads
                        </p>
                    </CardHeader>
                    <CardContent className="space-y-3 px-4">
                        {loading ? (
                            <Skeleton className="h-60 w-full" />
                        ) : distribution.total === 0 ? (
                            <EmptyChart message="No digital activity to distribute." />
                        ) : (
                            <>
                                <ResponsiveContainer
                                    width="100%"
                                    height={180}
                                    minWidth={0}
                                >
                                    <PieChart
                                        accessibilityLayer
                                        title="Activity Distribution"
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
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-1.5 text-muted-foreground">
                                            <span
                                                aria-hidden="true"
                                                className="inline-block size-2.5 rounded-xs"
                                                style={{
                                                    backgroundColor: VIEW_COLOR,
                                                }}
                                            />
                                            Views
                                        </div>
                                        <p className="font-semibold tabular-nums">
                                            {distribution.views.toLocaleString()}{' '}
                                            <span className="font-normal text-muted-foreground">
                                                (
                                                {distribution.viewPercentage.toFixed(
                                                    1,
                                                )}
                                                %)
                                            </span>
                                        </p>
                                    </div>
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-1.5 text-muted-foreground">
                                            <span
                                                aria-hidden="true"
                                                className="inline-block size-2.5 rounded-xs"
                                                style={{
                                                    backgroundColor:
                                                        DOWNLOAD_COLOR,
                                                }}
                                            />
                                            Downloads
                                        </div>
                                        <p className="font-semibold tabular-nums">
                                            {distribution.downloads.toLocaleString()}{' '}
                                            <span className="font-normal text-muted-foreground">
                                                (
                                                {distribution.downloadPercentage.toFixed(
                                                    1,
                                                )}
                                                %)
                                            </span>
                                        </p>
                                    </div>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Row 2: Views vs. Downloads by Book */}
            <Card className="min-w-0 gap-3 py-4 shadow-none">
                <CardHeader className="px-4">
                    <h3 className="text-sm font-semibold">
                        Views vs. Downloads by Book
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        Side-by-side comparison for the top digital books in the
                        selected period
                    </p>
                </CardHeader>
                <CardContent className="px-4">
                    {loading ? (
                        <Skeleton className="h-60 w-full" />
                    ) : viewsVsDownloads.length === 0 ? (
                        <EmptyChart message="No book-level view or download comparisons available for this period." />
                    ) : (
                        <ResponsiveContainer
                            width="100%"
                            height={250}
                            minWidth={0}
                        >
                            <BarChart
                                data={viewsVsDownloads}
                                margin={{
                                    top: 8,
                                    right: 12,
                                    bottom: 8,
                                    left: 0,
                                }}
                                accessibilityLayer
                                title="Views vs Downloads by Book"
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="var(--border)"
                                />
                                <XAxis
                                    dataKey="shortTitle"
                                    tick={axisTick}
                                    tickLine={false}
                                    axisLine={false}
                                    interval={0}
                                    angle={
                                        viewsVsDownloads.length > 4 ? -15 : 0
                                    }
                                    textAnchor={
                                        viewsVsDownloads.length > 4
                                            ? 'end'
                                            : 'middle'
                                    }
                                    height={
                                        viewsVsDownloads.length > 4 ? 54 : 30
                                    }
                                />
                                <YAxis
                                    tick={axisTick}
                                    width={36}
                                    tickLine={false}
                                    axisLine={false}
                                    allowDecimals={false}
                                />
                                <Tooltip
                                    contentStyle={tooltipStyle}
                                    itemStyle={{
                                        color: 'var(--popover-foreground)',
                                    }}
                                    labelFormatter={(_, payload) => {
                                        const item = payload?.[0]?.payload as
                                            | DigitalComparisonPoint
                                            | undefined;
                                        return item ? item.title : '';
                                    }}
                                    cursor={{
                                        fill: 'var(--muted)',
                                        opacity: 0.4,
                                    }}
                                />
                                <Legend
                                    wrapperStyle={{ fontSize: '0.75rem' }}
                                />
                                <Bar
                                    dataKey="views"
                                    name="Views"
                                    fill={VIEW_COLOR}
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={28}
                                    isAnimationActive={false}
                                />
                                <Bar
                                    dataKey="downloads"
                                    name="Downloads"
                                    fill={DOWNLOAD_COLOR}
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={28}
                                    isAnimationActive={false}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </CardContent>
            </Card>

            {/* Row 3: Most Accessed & Most Downloaded Ranked Charts */}
            <div className="grid gap-3 lg:grid-cols-2">
                <RankedHorizontalBarChart
                    title="Most Accessed Books"
                    subtitle="Ranked by total digital PDF views"
                    data={mostAccessedBooks}
                    barColor={VIEW_COLOR}
                    metricName="Views"
                    emptyMessage="No digital book views recorded in this period."
                    loading={loading}
                />
                <RankedHorizontalBarChart
                    title="Most Downloaded Books"
                    subtitle="Ranked by successful PDF downloads"
                    data={mostDownloadedBooks}
                    barColor={DOWNLOAD_COLOR}
                    metricName="Downloads"
                    emptyMessage="No digital book downloads recorded in this period."
                    loading={loading}
                />
            </div>
        </section>
    );
}
