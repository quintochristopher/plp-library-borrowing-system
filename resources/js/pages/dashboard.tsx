import { Head } from '@inertiajs/react';
import { BorrowerDashboard } from '@/components/dashboard/borrower-dashboard';
import { StaffDashboard } from '@/components/dashboard/staff-dashboard';
import Heading from '@/components/heading';
import { dashboard } from '@/routes';
import type { DashboardData } from '@/types/dashboard';

export default function Dashboard({
    dashboardData,
}: {
    dashboardData?: DashboardData;
}) {
    return (
        <>
            <Head title="Dashboard" />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                {dashboardData?.variant === 'borrower' ? (
                    <BorrowerDashboard {...dashboardData} />
                ) : dashboardData?.variant === 'staff' ? (
                    <StaffDashboard {...dashboardData} />
                ) : (
                    <Heading
                        title="Dashboard"
                        description="Dashboard data is unavailable for this account."
                    />
                )}
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
