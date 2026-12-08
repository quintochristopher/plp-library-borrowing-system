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
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
