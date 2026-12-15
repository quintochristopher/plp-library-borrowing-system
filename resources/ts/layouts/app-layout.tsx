import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import type { BreadcrumbItem, HeaderBackLink, HeaderHeading } from '@/types';

export default function AppLayout({
    breadcrumbs = [],
    backLink,
    headerHeading,
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    backLink?: HeaderBackLink;
    headerHeading?: HeaderHeading;
    children: React.ReactNode;
}) {
    return (
        <AppLayoutTemplate
            breadcrumbs={breadcrumbs}
            backLink={backLink}
            headerHeading={headerHeading}
        >
            {children}
        </AppLayoutTemplate>
    );
}
