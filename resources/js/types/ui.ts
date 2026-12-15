import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '@/types/navigation';

export type HeaderBackLink = {
    label: string;
    href: string;
};

export type HeaderHeading = {
    title: string;
    description?: string;
};

export type AppLayoutProps = {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    backLink?: HeaderBackLink;
    headerHeading?: HeaderHeading;
};

export type AppVariant = 'header' | 'sidebar';

export type FlashToast = {
    type: 'success' | 'info' | 'warning' | 'error';
    message: string;
    action?: {
        label: string;
        href: string;
    };
};

export type AuthLayoutProps = {
    children?: ReactNode;
    name?: string;
    title?: string;
    description?: string;
    mediaPosition?: 'left' | 'right';
};
