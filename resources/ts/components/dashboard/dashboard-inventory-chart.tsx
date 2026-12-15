import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    ResponsiveContainer,
    XAxis,
    YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { CopyStatus, InventorySummary } from '@/types/inventory';

const statuses = [
    ['available', 'Available status', 'var(--primary)'],
    ['reserved', 'Reserved', '#2ab7acff'],
    ['borrowed', 'Borrowed', '#191970'],
    ['damaged', 'Damaged', 'var(--chart-4)'],
    ['lost', 'Lost', '#dc2626'],
] satisfies [CopyStatus, string, string][];

const axisTick = { fill: 'var(--muted-foreground)', fontSize: 12 };
const formatCount = (count: number) => count.toLocaleString();

export function DashboardInventoryChart({
    summary,
    loading = false,
}: {
    summary?: InventorySummary;
    loading?: boolean;
}) {
    const data = summary
        ? statuses.map(([key, label, color]) => ({
              key,
              label,
              color,
              count: summary[key],
          }))
        : [];

    return (
        <Card className="gap-3 py-4 shadow-none" aria-busy={loading}>
            <CardHeader className="px-4">
                <h3 className="text-sm font-semibold">
                    Physical copies by status
                </h3>
            </CardHeader>
            <CardContent className="space-y-3 px-4">
                {loading ? (
                    <Skeleton className="h-64 w-full" aria-hidden="true" />
                ) : !summary ? (
                    <p className="text-sm text-muted-foreground">
                        Inventory totals are unavailable.
                    </p>
                ) : (
                    <>
                        <dl>
                            <dt className="text-sm text-muted-foreground">
                                Total copies
                            </dt>
                            <dd className="text-xl font-semibold tabular-nums">
                                {formatCount(summary.total)}
                            </dd>
                        </dl>
                        <dl className="sr-only">
                            {data.map(({ key, label, count }) => (
                                <div key={key}>
                                    <dt>{label}</dt>
                                    <dd>{formatCount(count)}</dd>
                                </div>
                            ))}
                        </dl>
                        <div aria-hidden="true">
                            <ResponsiveContainer
                                width="100%"
                                height={224}
                                minWidth={0}
                            >
                                <BarChart
                                    data={data}
                                    layout="vertical"
                                    margin={{ right: 48 }}
                                    accessibilityLayer={false}
                                >
                                    <CartesianGrid
                                        horizontal={false}
                                        stroke="var(--border)"
                                    />
                                    <XAxis
                                        type="number"
                                        domain={[
                                            0,
                                            (max: number) => Math.max(1, max),
                                        ]}
                                        tick={axisTick}
                                        tickFormatter={formatCount}
                                        allowDecimals={false}
                                        tickLine={false}
                                        axisLine={false}
                                        tickCount={5}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="label"
                                        width={108}
                                        tick={axisTick}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Bar
                                        dataKey="count"
                                        barSize={16}
                                        isAnimationActive={false}
                                        radius={[0, 3, 3, 0]}
                                    >
                                        {data.map(({ key, color }) => (
                                            <Cell key={key} fill={color} />
                                        ))}
                                        <LabelList
                                            dataKey="count"
                                            position="right"
                                            className="fill-foreground text-xs tabular-nums"
                                            formatter={(value) =>
                                                typeof value === 'number'
                                                    ? formatCount(value)
                                                    : ''
                                            }
                                        />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
