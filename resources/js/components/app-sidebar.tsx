import { Link, usePage } from '@inertiajs/react';
import { BookCopy, BookOpen, Folder, LayoutGrid } from 'lucide-react';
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
    const { capabilities } = usePage<{
        capabilities: CatalogCapabilities;
    }>().props;
    // Keep management links hidden unless the server reports the matching capability.
    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
        },
        ...(capabilities.canViewCatalog
            ? [
                  {
                      title: 'Catalog',
                      href: '/books',
                      icon: BookOpen,
                  },
              ]
            : []),
        ...(capabilities.canManageBooks
            ? [
                  {
                      title: 'Manage Books',
                      href: '/admin/books',
                      icon: BookCopy,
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
