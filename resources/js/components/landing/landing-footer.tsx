import { Link } from '@inertiajs/react';
import { dashboard, login, register } from '@/routes';

type LandingFooterProps = {
    isAuthenticated: boolean;
};

const SECTION_LINKS = [
    { label: 'About', href: '#about' },
    { label: 'Features', href: '#features' },
    { label: 'Technology', href: '#technology' },
    { label: 'FAQ', href: '#faq' },
] as const;

export function LandingFooter({ isAuthenticated }: LandingFooterProps) {
    const year = new Date().getFullYear();

    return (
        <footer className="border-t border-slate-200/80 bg-[#F7F9FC] dark:border-slate-800/80 dark:bg-[#090E1C]">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
                <div className="grid gap-10 md:grid-cols-12">
                    {/* Brand & Platform Description */}
                    <div className="md:col-span-6">
                        <a
                            href="#top"
                            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:outline-none"
                        >
                            <img
                                src="/assets/plp-lrc-logo.png"
                                alt="Pamantasan ng Lungsod ng Pasig Learning Resource Center seal"
                                className="size-8 rounded-full object-contain"
                            />
                            <span className="text-sm font-semibold tracking-tight text-[#0B1020] dark:text-white">
                                PLP Library
                            </span>
                        </a>
                        <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                            The digital library platform of Pamantasan ng
                            Lungsod ng Pasig for discovering catalog resources,
                            requesting print materials, and tracking borrowing
                            activities.
                        </p>
                    </div>

                    {/* Explore Links */}
                    <div className="md:col-span-3">
                        <h3 className="text-sm font-semibold text-[#0B1020] dark:text-white">
                            Explore
                        </h3>
                        <ul className="mt-3.5 space-y-2.5">
                            {SECTION_LINKS.map((item) => (
                                <li key={item.href}>
                                    <a
                                        href={item.href}
                                        className="text-sm text-slate-600 transition-colors hover:text-[#117332] dark:text-slate-400 dark:hover:text-emerald-400"
                                    >
                                        {item.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Portal Access */}
                    <div className="md:col-span-3">
                        <h3 className="text-sm font-semibold text-[#0B1020] dark:text-white">
                            Portal access
                        </h3>
                        <ul className="mt-3.5 space-y-2.5">
                            {isAuthenticated ? (
                                <>
                                    <li>
                                        <Link
                                            href={dashboard()}
                                            className="text-sm text-slate-600 transition-colors hover:text-[#117332] dark:text-slate-400 dark:hover:text-emerald-400"
                                        >
                                            Dashboard
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href="/books"
                                            className="text-sm text-slate-600 transition-colors hover:text-[#117332] dark:text-slate-400 dark:hover:text-emerald-400"
                                        >
                                            Book Catalog
                                        </Link>
                                    </li>
                                </>
                            ) : (
                                <>
                                    <li>
                                        <Link
                                            href={login()}
                                            className="text-sm text-slate-600 transition-colors hover:text-[#117332] dark:text-slate-400 dark:hover:text-emerald-400"
                                        >
                                            Sign In
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={register()}
                                            className="text-sm text-slate-600 transition-colors hover:text-[#117332] dark:text-slate-400 dark:hover:text-emerald-400"
                                        >
                                            Create Borrower Account
                                        </Link>
                                    </li>
                                </>
                            )}
                        </ul>
                    </div>
                </div>

                {/* Bottom Copyright Strip */}
                <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800/80 dark:text-slate-500">
                    <p>
                        &copy; {year} PLP Library &middot; Pamantasan ng Lungsod
                        ng Pasig. All rights reserved.
                    </p>
                    <p>PLP Library Borrowing System (PLBS)</p>
                </div>
            </div>
        </footer>
    );
}
