import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type {
    BreadcrumbItem as BreadcrumbItemType,
    HeaderBackLink,
    HeaderHeading,
} from '@/types';
import type { StaffDashboardData } from '@/types/dashboard';

export function AppSidebarHeader({
    breadcrumbs = [],
    backLink,
    headerHeading,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    backLink?: HeaderBackLink;
    headerHeading?: HeaderHeading;
}) {
    const { component, props } = usePage<{
        dashboardData?: StaffDashboardData;
    }>();
    const isAdminDashboard =
        component === 'staff/dashboard' && Boolean(props.dashboardData?.admin);

    return (
        <header
            className={`flex shrink-0 items-center gap-2 border-b border-sidebar-border/50 px-6 transition-[width,height] ease-linear md:px-4 ${
                headerHeading
                    ? 'min-h-16 py-2.5'
                    : 'h-16 group-has-data-[collapsible=icon]/sidebar-wrapper:h-12'
            } ${isAdminDashboard ? 'relative z-10 shadow-sm shadow-black/10 dark:shadow-black/30' : ''}`}
        >
            <div className="flex items-center gap-2.5">
                <SidebarTrigger className="-ml-1 shrink-0" />
                {backLink && (
                    <>
                        <Separator orientation="vertical" className="h-4" />
                        <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="h-8 gap-1.5 px-2.5 text-muted-foreground hover:text-foreground"
                        >
                            <Link href={backLink.href}>
                                <ArrowLeft
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {backLink.label}
                            </Link>
                        </Button>
                    </>
                )}
                {headerHeading && (
                    <>
                        <Separator orientation="vertical" className="h-6" />
                        <div className="min-w-0">
                            <h1 className="text-lg leading-tight font-semibold tracking-tight text-foreground">
                                {headerHeading.title}
                            </h1>
                            {headerHeading.description && (
                                <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
                                    {headerHeading.description}
                                </p>
                            )}
                        </div>
                    </>
                )}
                {!headerHeading && <Breadcrumbs breadcrumbs={breadcrumbs} />}
            </div>
        </header>
    );
}
