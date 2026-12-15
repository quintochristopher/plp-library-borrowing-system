import { Head } from '@inertiajs/react';
import { StaffDashboard } from '@/components/dashboard/staff-dashboard';
import type { StaffDashboardData } from '@/types/dashboard';

type StaffDashboardPageProps = { dashboardData: StaffDashboardData };

export default function StaffDashboardPage({
    dashboardData,
}: StaffDashboardPageProps) {
    return (
        <>
            <Head title="Staff Dashboard" />
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
                <StaffDashboard {...dashboardData} />
            </div>
        </>
    );
}

StaffDashboardPage.layout = ({ dashboardData }: StaffDashboardPageProps) => ({
    headerHeading: {
        title: dashboardData.admin
            ? 'Administrator Dashboard'
            : 'Library Operations Dashboard',
        description: dashboardData.admin
            ? 'Review borrowing activity, trends, and inventory health.'
            : 'Review borrowing activity and current physical inventory.',
    },
});
