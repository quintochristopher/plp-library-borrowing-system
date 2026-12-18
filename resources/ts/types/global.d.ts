import type { Auth, CatalogCapabilities } from '@/types/auth';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            // These flags guide navigation; server routes remain authoritative.
            capabilities: CatalogCapabilities;
            // F27: The server supplies this only when the authorized route exists.
            inventoryUrl?: string | null;
            // F30–F32: Share only authorized destinations, never private rows.
            borrowerHistoryUrl?: string | null;
            libraryHistoryUrl?: string | null;
            borrowingReportUrl?: string | null;
            inventoryReportUrl?: string | null;
            digitalUsageAnalyticsUrl?: string | null;
            auditTrailUrl?: string | null;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
