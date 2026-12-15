import { Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    BookMarked,
    BookOpen,
    ChevronRight,
    Clock,
    History,
    LayoutDashboard,
    PackageCheck,
    Search,
    Settings,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { dashboard, login } from '@/routes';

function subProgress(progress: number, start: number, end: number): number {
    const raw = (progress - start) / (end - start);
    const clamped = Math.min(1, Math.max(0, raw));

    return 1 - Math.pow(1 - clamped, 3);
}

type LandingHeroProps = {
    isAuthenticated: boolean;
};

const SIDEBAR_ITEMS = [
    { label: 'Dashboard', icon: LayoutDashboard, active: true },
    { label: 'Book Catalog', icon: BookOpen, active: false },
    { label: 'My Requests', icon: BookMarked, active: false },
    { label: 'Borrowing History', icon: History, active: false },
    { label: 'Settings', icon: Settings, active: false },
] as const;

const PREVIEW_TILES = [
    {
        label: 'Currently borrowed',
        value: '2',
        icon: BookOpen,
        tone: 'bg-[#117332]/10 text-[#117332] dark:bg-emerald-500/15 dark:text-emerald-400',
    },
    {
        label: 'Pending requests',
        value: '1',
        icon: Clock,
        tone: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    },
    {
        label: 'Ready for pickup',
        value: '1',
        icon: PackageCheck,
        tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
        label: 'Overdue',
        value: '0',
        icon: AlertTriangle,
        tone: 'bg-slate-500/10 text-slate-500 dark:text-slate-400',
    },
] as const;

const PREVIEW_LOANS = [
    {
        title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
        author: 'Robert C. Martin',
        accession: 'PLP-0104',
        badge: '5d left',
        dueLabel: 'Due in 5 days',
        progress: 32,
        tone: 'emerald' as const,
        cover: '/assets/clean_code.jpg',
    },
    {
        title: 'Introduction to Algorithms',
        author: 'Thomas H. Cormen',
        accession: 'PLP-0218',
        badge: '2d left',
        dueLabel: 'Due in 2 days',
        progress: 72,
        tone: 'amber' as const,
        cover: '/assets/dsa.jpg',
    },
];

export function LandingHero({ isAuthenticated }: LandingHeroProps) {
    const previewRef = useRef<HTMLDivElement>(null);
    const [scrollProgress, setScrollProgress] = useState(() => {
        if (typeof window === 'undefined') {
            return 1;
        }

        return window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 1
            : 0;
    });

    useEffect(() => {
        if (
            typeof window === 'undefined' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            setScrollProgress(1);

            return;
        }

        let rafId = 0;

        const update = () => {
            rafId = 0;
            const node = previewRef.current;
            if (!node) {
                return;
            }

            const rect = node.getBoundingClientRect();
            const vh = window.innerHeight || 800;
            const startY = vh * 0.96;
            const endY = vh * 0.22;
            const next = Math.min(
                1,
                Math.max(0, (startY - rect.top) / (startY - endY)),
            );

            setScrollProgress((prev) =>
                Math.abs(prev - next) < 0.002 ? prev : next,
            );
        };

        const schedule = () => {
            if (!rafId) {
                rafId = window.requestAnimationFrame(update);
            }
        };

        update();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule, { passive: true });

        return () => {
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            if (rafId) {
                window.cancelAnimationFrame(rafId);
            }
        };
    }, []);

    const slideP = subProgress(scrollProgress, 0, 0.44);
    const tiltP = subProgress(scrollProgress, 0.24, 0.78);
    const chromeP = subProgress(scrollProgress, 0.14, 0.5);
    const sidebarBrandP = subProgress(scrollProgress, 0.22, 0.56);
    const bannerP = subProgress(scrollProgress, 0.26, 0.64);
    const duePanelP = subProgress(scrollProgress, 0.52, 0.88);
    const pickupPanelP = subProgress(scrollProgress, 0.62, 0.96);

    return (
        <section
            id="top"
            className="relative overflow-hidden bg-white pb-20 sm:pb-28 lg:pb-32 dark:bg-[#0B1020]"
        >
            {/* Subtle radial green accent & slow GPU-smoothed drifting grid */}
            <div
                aria-hidden="true"
                className="animate-hero-glow pointer-events-none absolute inset-x-0 top-0 h-[min(100svh,780px)] bg-[radial-gradient(ellipse_65%_55%_at_50%_-5%,rgba(17,115,50,0.12),transparent_72%)] dark:bg-[radial-gradient(ellipse_65%_55%_at_50%_-5%,rgba(34,197,94,0.16),transparent_72%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[min(100svh,760px)] overflow-hidden [mask-image:radial-gradient(ellipse_75%_65%_at_50%_38%,#000_25%,transparent_82%)] opacity-[0.65] dark:opacity-[0.26]"
            >
                <div
                    className="animate-hero-grid absolute -inset-[48px]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgba(148,163,184,0.24) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.24) 1px, transparent 1px)',
                        backgroundSize: '48px 48px',
                    }}
                />
            </div>

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Editorial Hero Copy — centered in initial viewport */}
                <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-3xl flex-col items-center justify-center py-16 text-center">
                    <div
                        className="animate-hero-fade-up inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300"
                        style={{ animationDelay: '0ms' }}
                    >
                        <span
                            className="relative flex size-2"
                            aria-hidden="true"
                        >
                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#117332]/50 motion-reduce:animate-none dark:bg-emerald-400/50" />
                            <span className="relative inline-flex size-2 rounded-full bg-[#117332] dark:bg-emerald-400" />
                        </span>
                        <span>
                            Pamantasan ng Lungsod ng Pasig &middot; Digital
                            Library Platform
                        </span>
                    </div>

                    <h1
                        className="animate-hero-fade-up mt-7 text-4xl leading-[1.08] font-medium tracking-[-0.035em] text-[#0B1020] sm:text-6xl lg:text-[4.25rem] dark:text-white"
                        style={{ animationDelay: '90ms' }}
                    >
                        Your library, reimagined.
                    </h1>

                    <p
                        className="animate-hero-fade-up mt-4 text-lg font-medium tracking-tight text-[#117332] sm:text-xl dark:text-emerald-400"
                        style={{ animationDelay: '180ms' }}
                    >
                        Discover knowledge. Access resources. Stay connected.
                    </p>

                    <p
                        className="animate-hero-fade-up mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400"
                        style={{ animationDelay: '260ms' }}
                    >
                        Discover books, explore library resources, and manage
                        your borrowing activities &mdash; all through one
                        convenient digital platform.
                    </p>

                    {/* Primary & Secondary CTAs */}
                    <div
                        className="animate-hero-fade-up mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
                        style={{ animationDelay: '340ms' }}
                    >
                        {isAuthenticated ? (
                            <Link
                                href="/books"
                                className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#117332] px-6 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_8px_20px_-6px_rgba(17,115,50,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0d5d28] hover:shadow-[0_4px_12px_rgba(0,0,0,0.1),0_12px_24px_-6px_rgba(17,115,50,0.5)] focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transform-none sm:w-auto dark:bg-[#16873d] dark:hover:bg-[#117332]"
                            >
                                Explore the Library
                                <ArrowRight
                                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                />
                            </Link>
                        ) : (
                            <a
                                href="#platform"
                                className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#117332] px-6 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_8px_20px_-6px_rgba(17,115,50,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0d5d28] hover:shadow-[0_4px_12px_rgba(0,0,0,0.1),0_12px_24px_-6px_rgba(17,115,50,0.5)] focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transform-none sm:w-auto dark:bg-[#16873d] dark:hover:bg-[#117332]"
                            >
                                Explore the Library
                                <ArrowRight
                                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                />
                            </a>
                        )}

                        <Link
                            href={isAuthenticated ? dashboard() : login()}
                            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-[#0B1020] shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transform-none sm:w-auto dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-white dark:hover:border-slate-600 dark:hover:bg-slate-800/80"
                        >
                            {isAuthenticated
                                ? 'Open your Dashboard'
                                : 'Sign in to your Account'}
                        </Link>
                    </div>
                </div>

                {/* Product Interface Preview (Student Dashboard — Scroll-Driven) */}
                <div
                    ref={previewRef}
                    className="mx-auto mt-4 max-w-5xl sm:mt-8"
                >
                    <div
                        className="rounded-2xl border border-slate-200/90 bg-slate-100/70 p-1.5 shadow-[0_24px_80px_-28px_rgba(11,16,32,0.18)] ring-1 ring-slate-950/[0.03] will-change-transform sm:p-2 dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-[0_24px_80px_-24px_rgba(0,0,0,0.65)]"
                        style={{
                            opacity: 0.15 + slideP * 0.85,
                            transform: `perspective(1100px) translate3d(0, ${(1 - slideP) * 72}px, 0) scale(${0.93 + tiltP * 0.07}) rotateX(${(1 - tiltP) * 16}deg)`,
                            transformOrigin: '50% 85%',
                        }}
                    >
                        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-[#F7F9FC] dark:border-slate-800 dark:bg-[#0F1629]">
                            {/* Browser Window Bar */}
                            <div
                                className="flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-[#11192E]"
                                style={{
                                    opacity: chromeP,
                                    transform: `translate3d(0, ${(1 - chromeP) * 8}px, 0)`,
                                }}
                            >
                                <div
                                    className="flex w-11 items-center gap-1.5"
                                    aria-hidden="true"
                                >
                                    <span className="size-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                                    <span className="size-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                                    <span className="size-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                                </div>
                                <div className="flex items-center gap-2 rounded-md border border-slate-200/80 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:bg-[#0B1020] dark:text-slate-400">
                                    <span className="size-1.5 rounded-full bg-[#117332] dark:bg-emerald-400" />
                                    <span>
                                        PLP Library Portal &middot; /student
                                    </span>
                                </div>
                                <div className="w-11" aria-hidden="true" />
                            </div>

                            {/* Simulated App Shell */}
                            <div
                                aria-label="Preview of the PLP Library student dashboard interface"
                                className="grid md:grid-cols-[200px_minmax(0,1fr)]"
                            >
                                {/* Compact Sidebar */}
                                <aside className="hidden flex-col border-r border-slate-200/80 bg-white p-3.5 md:flex dark:border-slate-800 dark:bg-[#10182B]">
                                    <div
                                        className="flex items-center gap-2 px-2 py-1.5"
                                        style={{
                                            opacity: sidebarBrandP,
                                            transform: `translate3d(${(1 - sidebarBrandP) * -10}px, 0, 0)`,
                                        }}
                                    >
                                        <img
                                            src="/assets/plp-lrc-logo.png"
                                            alt=""
                                            aria-hidden="true"
                                            className="size-6 rounded-full object-contain"
                                        />
                                        <span className="truncate text-xs font-semibold text-[#0B1020] dark:text-white">
                                            PLP Library
                                        </span>
                                    </div>
                                    <div className="mt-4 space-y-1">
                                        {SIDEBAR_ITEMS.map((item, idx) => {
                                            const itemP = subProgress(
                                                scrollProgress,
                                                0.18 + idx * 0.06,
                                                0.52 + idx * 0.06,
                                            );

                                            return (
                                                <div
                                                    key={item.label}
                                                    style={{
                                                        opacity: itemP,
                                                        transform: `translate3d(${(1 - itemP) * -12}px, 0, 0)`,
                                                    }}
                                                    className={
                                                        item.active
                                                            ? 'flex items-center gap-2.5 rounded-lg bg-[#117332]/10 px-2.5 py-2 text-xs font-semibold text-[#117332] dark:bg-emerald-500/15 dark:text-emerald-400'
                                                            : 'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400'
                                                    }
                                                >
                                                    <item.icon
                                                        className="size-3.5 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="truncate">
                                                        {item.label}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </aside>

                                {/* Dashboard Canvas */}
                                <div className="space-y-4 p-4 sm:p-6">
                                    {/* Greeting Banner */}
                                    <div
                                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-gradient-to-br from-[#117332]/[0.08] via-white to-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:from-emerald-500/10 dark:via-[#121B31] dark:to-[#121B31]"
                                        style={{
                                            opacity: bannerP,
                                            transform: `translate3d(0, ${(1 - bannerP) * 18}px, 0)`,
                                        }}
                                    >
                                        <div>
                                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                Student workspace
                                            </p>
                                            <p className="mt-0.5 text-base font-bold tracking-tight text-[#0B1020] sm:text-lg dark:text-white">
                                                Welcome back to PLP Library
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                                Track active loans, pickup
                                                schedules, and catalog titles in
                                                one view.
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#117332] px-3 py-1.5 text-xs font-medium text-white dark:bg-[#16873d]">
                                                <Search
                                                    className="size-3.5"
                                                    aria-hidden="true"
                                                />
                                                Browse catalog
                                            </span>
                                            <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                                                My requests
                                            </span>
                                        </div>
                                    </div>

                                    {/* 4 Summary Tiles */}
                                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                                        {PREVIEW_TILES.map((tile, idx) => {
                                            const tileP = subProgress(
                                                scrollProgress,
                                                0.28 + idx * 0.07,
                                                0.64 + idx * 0.07,
                                            );

                                            return (
                                                <div
                                                    key={tile.label}
                                                    style={{
                                                        opacity: tileP,
                                                        transform: `translate3d(0, ${(1 - tileP) * 20}px, 0) scale(${0.96 + tileP * 0.04})`,
                                                    }}
                                                    className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-[#121B31]"
                                                >
                                                    <div
                                                        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${tile.tone}`}
                                                    >
                                                        <tile.icon
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-lg leading-none font-semibold text-[#0B1020] tabular-nums dark:text-white">
                                                            {tile.value}
                                                        </p>
                                                        <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                                                            {tile.label}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Lower Panels */}
                                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
                                        {/* Due Dates */}
                                        <div
                                            className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121B31]"
                                            style={{
                                                opacity: duePanelP,
                                                transform: `translate3d(0, ${(1 - duePanelP) * 22}px, 0)`,
                                            }}
                                        >
                                            <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-2.5 dark:border-slate-800">
                                                <span className="flex items-center gap-2 text-xs font-semibold text-[#0B1020] dark:text-white">
                                                    Due dates
                                                    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                        2
                                                    </span>
                                                </span>
                                                <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#117332] dark:text-emerald-400">
                                                    View all
                                                    <ChevronRight
                                                        className="size-3"
                                                        aria-hidden="true"
                                                    />
                                                </span>
                                            </div>
                                            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                                {PREVIEW_LOANS.map(
                                                    (loan, idx) => {
                                                        const rowP =
                                                            subProgress(
                                                                scrollProgress,
                                                                0.58 +
                                                                    idx * 0.1,
                                                                0.9 + idx * 0.1,
                                                            );
                                                        const barP =
                                                            subProgress(
                                                                scrollProgress,
                                                                0.66 +
                                                                    idx * 0.08,
                                                                0.98,
                                                            );

                                                        return (
                                                            <div
                                                                key={
                                                                    loan.accession
                                                                }
                                                                style={{
                                                                    opacity:
                                                                        rowP,
                                                                    transform: `translate3d(0, ${(1 - rowP) * 14}px, 0)`,
                                                                }}
                                                                className="flex items-center gap-3.5 px-4 py-3"
                                                            >
                                                                <img
                                                                    src={
                                                                        loan.cover
                                                                    }
                                                                    alt={`${loan.title} book cover`}
                                                                    loading="lazy"
                                                                    className="h-12 w-9 shrink-0 rounded object-cover shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                                                                />
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-start justify-between gap-2">
                                                                        <div className="min-w-0">
                                                                            <p className="truncate text-xs font-semibold text-[#0B1020] dark:text-white">
                                                                                {
                                                                                    loan.title
                                                                                }
                                                                            </p>
                                                                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                                                                {
                                                                                    loan.author
                                                                                }{' '}
                                                                                &middot;{' '}
                                                                                <span className="font-mono text-[10px]">
                                                                                    {
                                                                                        loan.accession
                                                                                    }
                                                                                </span>
                                                                            </p>
                                                                        </div>
                                                                        <span
                                                                            className={
                                                                                loan.tone ===
                                                                                'amber'
                                                                                    ? 'shrink-0 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400'
                                                                                    : 'shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400'
                                                                            }
                                                                        >
                                                                            {
                                                                                loan.badge
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                    <div className="mt-2 flex items-center gap-2.5">
                                                                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                                            <div
                                                                                className={
                                                                                    loan.tone ===
                                                                                    'amber'
                                                                                        ? 'h-full rounded-full bg-amber-500'
                                                                                        : 'h-full rounded-full bg-emerald-500'
                                                                                }
                                                                                style={{
                                                                                    width: `${loan.progress * barP}%`,
                                                                                }}
                                                                            />
                                                                        </div>
                                                                        <span className="shrink-0 text-[10px] text-slate-400">
                                                                            {
                                                                                loan.dueLabel
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        </div>

                                        {/* Ready for Pickup */}
                                        <div
                                            className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121B31]"
                                            style={{
                                                opacity: pickupPanelP,
                                                transform: `translate3d(0, ${(1 - pickupPanelP) * 22}px, 0)`,
                                            }}
                                        >
                                            <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-2.5 dark:border-slate-800">
                                                <span className="flex items-center gap-2 text-xs font-semibold text-[#0B1020] dark:text-white">
                                                    Ready for pickup
                                                    <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                        1
                                                    </span>
                                                </span>
                                            </div>
                                            <div className="p-4">
                                                <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                                                    <div className="flex items-start justify-between gap-2.5">
                                                        <div className="flex min-w-0 items-center gap-2.5">
                                                            <img
                                                                src="/assets/history.jpg"
                                                                alt="Philippine History book cover"
                                                                loading="lazy"
                                                                className="h-10 w-7 shrink-0 rounded-sm object-cover shadow-xs ring-1 ring-emerald-200/80 dark:ring-emerald-900"
                                                            />
                                                            <div className="min-w-0">
                                                                <p className="truncate text-xs font-semibold text-[#0B1020] dark:text-white">
                                                                    Philippine
                                                                    History
                                                                </p>
                                                                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                                                                    Copy
                                                                    reserved at
                                                                    counter
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <PackageCheck
                                                            className="size-4 shrink-0 text-[#117332] dark:text-emerald-400"
                                                            aria-hidden="true"
                                                        />
                                                    </div>
                                                    <div className="mt-2.5 flex items-center justify-between border-t border-emerald-200/70 pt-2 text-[10px] font-medium text-emerald-800 dark:border-emerald-900/60 dark:text-emerald-300">
                                                        <span>
                                                            Claim within 3 days
                                                        </span>
                                                        <span className="font-mono">
                                                            PLP-0042
                                                        </span>
                                                    </div>
                                                </div>
                                                <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                                                    Present your student ID at
                                                    the circulation desk to
                                                    release approved copies.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
