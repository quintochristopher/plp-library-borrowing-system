import { Head, useForm } from '@inertiajs/react';
import { useEffect, type FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type BorrowingSettingsProps = {
    borrowingPeriodDays: number;
};

export default function BorrowingSettings({
    borrowingPeriodDays,
}: BorrowingSettingsProps) {
    const { data, setData, patch, processing, errors } = useForm({
        borrowing_period_days: String(borrowingPeriodDays),
    });

    useEffect(() => {
        setData('borrowing_period_days', String(borrowingPeriodDays));
    }, [borrowingPeriodDays, setData]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        patch('/admin/settings/borrowing');
    };

    return (
        <>
            <Head title="Loan Settings" />
            <div className="mx-auto w-full max-w-3xl p-4 sm:p-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Physical book loan period</CardTitle>
                        <CardDescription>
                            Set the default return period for new physical
                            loans. Staff can adjust it at release, and existing
                            due dates will not change.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="grid gap-2">
                                <Label htmlFor="borrowing-period-days">
                                    Return period (days)
                                </Label>
                                <Input
                                    id="borrowing-period-days"
                                    name="borrowing_period_days"
                                    type="number"
                                    min={1}
                                    max={90}
                                    required
                                    value={data.borrowing_period_days}
                                    onChange={(event) =>
                                        setData(
                                            'borrowing_period_days',
                                            event.target.value,
                                        )
                                    }
                                    aria-invalid={Boolean(
                                        errors.borrowing_period_days,
                                    )}
                                    aria-describedby={
                                        errors.borrowing_period_days
                                            ? 'borrowing-period-error'
                                            : undefined
                                    }
                                />
                                <p className="text-sm text-muted-foreground">
                                    Choose between 1 and 90 days. The default is
                                    7 days.
                                </p>
                                <InputError
                                    id="borrowing-period-error"
                                    message={errors.borrowing_period_days}
                                />
                            </div>
                            <Button type="submit" disabled={processing}>
                                Save loan period
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

BorrowingSettings.layout = {
    headerHeading: {
        title: 'Loan Settings',
        description: 'Manage the physical book return period.',
    },
};
