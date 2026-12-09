import { Link, usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;
    const displayName = name || 'PLBS';

    return (
        <div className="relative grid min-h-dvh flex-col items-center justify-center px-4 py-8 sm:px-6 lg:max-w-none lg:grid-cols-2 lg:px-0 lg:py-0">
            {/* PLBS Phase 3.1 (F1, F2): Library-branded split panel on desktop; collapses to compact header on mobile. */}
            <div className="relative hidden h-full flex-col justify-between bg-primary p-10 text-primary-foreground lg:flex dark:border-r">
                <Link
                    href={home()}
                    className="relative z-20 flex items-center gap-2 text-lg font-semibold"
                >
                    <AppLogoIcon className="size-8" />
                    <span>{displayName}</span>
                </Link>
                <div className="relative z-20 mt-auto max-w-md space-y-3">
                    <p className="text-sm font-medium tracking-wide uppercase opacity-90">
                        Pamantasan ng Lungsod ng Pasig
                    </p>
                    <h2 className="text-3xl font-semibold tracking-tight">
                        Library Borrowing &amp; Account Portal
                    </h2>
                    <p className="text-sm leading-relaxed opacity-90">
                        Sign in to manage your library account, browse available titles, and track borrowing activity.
                    </p>
                </div>
            </div>
            <div className="w-full lg:p-8">
                <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[380px]">
                    <Link
                        href={home()}
                        className="relative z-20 flex items-center justify-center gap-2 text-lg font-semibold text-primary lg:hidden"
                    >
                        <AppLogoIcon className="size-9" />
                        <span>{displayName}</span>
                    </Link>
                    <div className="flex flex-col items-start gap-2 text-left sm:items-center sm:text-center">
                        <h1 className="text-xl font-semibold">{title}</h1>
                        <p className="text-sm text-balance text-muted-foreground">
                            {description}
                        </p>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
