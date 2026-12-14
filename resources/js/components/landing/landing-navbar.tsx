import { Link } from '@inertiajs/react';
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';

type LandingNavbarProps = {
    isAuthenticated: boolean;
};

const NAV_LINKS = [
    { label: 'Features', href: '#features' },
    { label: 'About', href: '#about' },
    { label: 'Technology', href: '#technology' },
    { label: 'FAQ', href: '#faq' },
] as const;

export function LandingNavbar({ isAuthenticated }: LandingNavbarProps) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 12);
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        if (!mobileMenuOpen) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setMobileMenuOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mobileMenuOpen]);

    const toggleTheme = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    const isDark = resolvedAppearance === 'dark';

    return (
        <header
            className={cn(
                'sticky top-0 z-50 w-full border-b transition-colors duration-200',
                scrolled
                    ? 'border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1020]/85'
                    : 'border-transparent bg-white/70 backdrop-blur-sm dark:bg-[#0B1020]/70',
            )}
        >
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                {/* Brand */}
                <a
                    href="#top"
                    className="group flex items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:ring-offset-2 focus-visible:outline-none dark:focus-visible:ring-emerald-400"
                >
                    <img
                        src="/assets/plp-lrc-logo.png"
                        alt="Pamantasan ng Lungsod ng Pasig Learning Resource Center seal"
                        className="size-9 shrink-0 rounded-full object-contain ring-1 ring-slate-200/80 transition-transform duration-200 group-hover:scale-[1.03] dark:ring-slate-700/80"
                    />
                    <div className="flex flex-col">
                        <span className="text-[15px] leading-tight font-semibold tracking-tight text-[#0B1020] dark:text-white">
                            PLP Library
                        </span>
                        <span className="hidden text-[11px] leading-tight text-slate-500 sm:block dark:text-slate-400">
                            Pamantasan ng Lungsod ng Pasig
                        </span>
                    </div>
                </a>

                {/* Desktop Navigation */}
                <div className="hidden items-center gap-1 md:flex">
                    <nav
                        aria-label="Primary navigation"
                        className="flex items-center gap-1"
                    >
                        {NAV_LINKS.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-[#0B1020] focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:ring-offset-2 focus-visible:outline-none dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div
                        className="mx-2 h-5 w-px bg-slate-200 dark:bg-slate-800"
                        aria-hidden="true"
                    />

                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={
                            isDark
                                ? 'Switch to light mode'
                                : 'Switch to dark mode'
                        }
                        className="inline-flex size-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B1020] focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:ring-offset-2 focus-visible:outline-none dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        {isDark ? (
                            <Sun className="size-[18px]" aria-hidden="true" />
                        ) : (
                            <Moon className="size-[18px]" aria-hidden="true" />
                        )}
                    </button>

                    <Link
                        href={isAuthenticated ? dashboard() : login()}
                        className="ml-1.5 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#117332] px-4 text-sm font-medium text-white shadow-xs transition-all hover:bg-[#0d5d28] focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:ring-offset-2 focus-visible:outline-none dark:bg-[#16873d] dark:hover:bg-[#117332]"
                    >
                        {isAuthenticated ? 'Dashboard' : 'Sign In'}
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                </div>

                {/* Mobile Actions */}
                <div className="flex items-center gap-1.5 md:hidden">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={
                            isDark
                                ? 'Switch to light mode'
                                : 'Switch to dark mode'
                        }
                        className="inline-flex size-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B1020] focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:outline-none dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        {isDark ? (
                            <Sun className="size-[18px]" aria-hidden="true" />
                        ) : (
                            <Moon className="size-[18px]" aria-hidden="true" />
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((open) => !open)}
                        aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="mobile-navigation-menu"
                        className="inline-flex size-10 items-center justify-center rounded-lg border border-slate-200/80 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:outline-none dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        {mobileMenuOpen ? (
                            <X className="size-5" aria-hidden="true" />
                        ) : (
                            <Menu className="size-5" aria-hidden="true" />
                        )}
                    </button>
                </div>
            </div>

            {/* Mobile Drawer */}
            {mobileMenuOpen && (
                <div
                    id="mobile-navigation-menu"
                    className="border-t border-slate-200/80 bg-white px-4 pt-3 pb-5 shadow-lg md:hidden dark:border-slate-800/80 dark:bg-[#0B1020]"
                >
                    <nav
                        aria-label="Mobile navigation"
                        className="flex flex-col gap-1"
                    >
                        {NAV_LINKS.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0B1020] dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-white"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div className="mt-4 flex flex-col gap-2 border-t border-slate-200/80 pt-4 dark:border-slate-800/80">
                        <Link
                            href={isAuthenticated ? dashboard() : login()}
                            onClick={() => setMobileMenuOpen(false)}
                            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-[#117332] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0d5d28]"
                        >
                            {isAuthenticated ? 'Go to Dashboard' : 'Sign In'}
                            <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                        {!isAuthenticated && (
                            <Link
                                href={register()}
                                onClick={() => setMobileMenuOpen(false)}
                                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                            >
                                Create Borrower Account
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
