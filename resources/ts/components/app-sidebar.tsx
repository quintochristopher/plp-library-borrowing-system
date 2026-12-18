import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    BookCopy,
    BookOpen,
    BookOpenCheck,
    Clock,
    FileText,
    Folder,
    History,
    Inbox,
    LayoutGrid,
    Package,
    ScrollText,
    Settings2,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { CatalogCapabilities, NavItem } from '@/types';

// PLBS Phase 3.1: Starter-kit repository/documentation links removed from navigation.
export function AppSidebar() {
    const {
        capabilities,
        inventoryUrl,
        borrowerHistoryUrl,
        libraryHistoryUrl,
        borrowingReportUrl,
        inventoryReportUrl,
        digitalUsageAnalyticsUrl,
        auditTrailUrl,
        loanSettingsUrl,
        accountsUrl,
        accountsLabel,
    } = usePage<{
        capabilities: CatalogCapabilities;
        accountsUrl: string | null;
        accountsLabel: string;
        loanSettingsUrl: string | null;
    }>().props;
    // Keep management links hidden unless the server reports the matching capability.
    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
        },
        ...(accountsUrl
            ? [{ title: accountsLabel, href: accountsUrl, icon: Users }]
            : []),
        ...(capabilities.canViewCatalog
            ? [
                  {
                      title: 'Catalog',
                      href: '/books',
                      icon: BookOpen,
                  },
              ]
            : []),
        ...(capabilities.canViewBorrowingRequests
            ? [
                  {
                      title: 'My Requests',
                      href: '/borrower/requests',
                      icon: Clock,
                  },
              ]
            : []),
        // F30: Personal history uses a separate destination from staff history.
        ...(capabilities.canViewOwnBorrowingHistory && borrowerHistoryUrl
            ? [{ title: 'My History', href: borrowerHistoryUrl, icon: History }]
            : []),
        ...(capabilities.canManageBooks
            ? [
                  {
                      title: 'Manage Books',
                      href: '/librarian/books',
                      icon: BookCopy,
                  },
              ]
            : []),
        // F27: Require both the server capability and a registered destination.
        ...(capabilities.canManageInventory && inventoryUrl
            ? [
                  {
                      title: 'Inventory',
                      href: inventoryUrl,
                      icon: Package,
                  },
              ]
            : []),
        ...(capabilities.canManageBorrowing
            ? [
                  {
                      title: 'Requests',
                      href: '/librarian/requests',
                      icon: Inbox,
                  },
              ]
            : []),
        ...(capabilities.canViewDigitalUsageAnalytics &&
        digitalUsageAnalyticsUrl
            ? [
                  {
                      title: 'Digital Borrowing',
                      href: digitalUsageAnalyticsUrl,
                      icon: BarChart3,
                  },
              ]
            : []),
        ...(capabilities.canManageBorrowing
            ? [
                  {
                      title: 'Circulation',
                      href: '/librarian/circulation',
                      icon: BookOpenCheck,
                  },
              ]
            : []),
        ...(capabilities.canManageCategories
            ? [
                  {
                      title: 'Categories',
                      href: '/admin/categories',
                      icon: Folder,
                  },
              ]
            : []),
        ...(loanSettingsUrl
            ? [
                  {
                      title: 'Loan Settings',
                      href: loanSettingsUrl,
                      icon: Settings2,
                  },
              ]
            : []),
        // F30–F32: These affordances require dedicated permissions and URLs.
        ...(capabilities.canViewLibraryBorrowingHistory && libraryHistoryUrl
            ? [
                  {
                      title: 'Borrowing History',
                      href: libraryHistoryUrl,
                      icon: History,
                  },
              ]
            : []),
        ...(capabilities.canViewLibraryReports && borrowingReportUrl
            ? [
                  {
                      title: 'Borrowing Reports',
                      href: borrowingReportUrl,
                      icon: FileText,
                  },
              ]
            : []),
        ...(capabilities.canViewLibraryReports && inventoryReportUrl
            ? [
                  {
                      title: 'Inventory Reports',
                      href: inventoryReportUrl,
                      icon: FileText,
                  },
              ]
            : []),
        ...(capabilities.canViewAuditLogs && auditTrailUrl
            ? [
                  {
                      title: 'Audit Trail',
                      href: auditTrailUrl,
                      icon: ScrollText,
                  },
              ]
            : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
