import { Head } from '@inertiajs/react';
import { StaffDashboard } from '@/components/dashboard/staff-dashboard';
import type { StaffDashboardData } from '@/types/dashboard';

export default function StaffDashboardPage({
    dashboardData,
}: {
    dashboardData: StaffDashboardData;
}) {
    return (
        <>
            <Head title="Staff Dashboard" />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <StaffDashboard {...dashboardData} />
            </div>
        </>
    );
}

StaffDashboardPage.layout = {
    breadcrumbs: [
        {
            title: 'Staff Dashboard',
            href: '/staff',
        },
    ],
};
