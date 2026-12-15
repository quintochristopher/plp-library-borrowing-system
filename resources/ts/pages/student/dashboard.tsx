import { Head } from '@inertiajs/react';
import { BorrowerDashboard } from '@/components/dashboard/borrower-dashboard';
import type { BorrowerDashboardData } from '@/types/dashboard';

type StudentDashboardProps = {
    dashboardData: BorrowerDashboardData;
};

export default function StudentDashboard({
    dashboardData,
}: StudentDashboardProps) {
    return (
        <>
            <Head title="Student Dashboard" />
            <BorrowerDashboard {...dashboardData} />
        </>
    );
}

StudentDashboard.layout = {
    breadcrumbs: [
        {
            title: 'Student Dashboard',
            href: '/student',
        },
    ],
};
