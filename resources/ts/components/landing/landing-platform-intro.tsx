import {
    BookMarked,
    CalendarRange,
    CheckCircle2,
    Clock,
    FileText,
    History,
    LayoutGrid,
    List,
    PackageCheck,
    Search,
    SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

type ShowcaseTab = 'catalog' | 'requests' | 'history';

function subProgress(progress: number, start: number, end: number): number {
    const raw = (progress - start) / (end - start);
    const clamped = Math.min(1, Math.max(0, raw));

    return 1 - Math.pow(1 - clamped, 3);
}

const TABS: {
    id: ShowcaseTab;
    label: string;
    route: string;
    summary: string;
    icon: typeof Search;
}[] = [
    {
        id: 'catalog',
        label: 'Book Catalog',
        route: '/books',
        summary:
            'Search by title or author, filter by category, publication year, or availability, and switch between grid and list views.',
        icon: Search,
    },
    {
        id: 'requests',
        label: 'Borrowing Requests',
        route: '/borrower/requests',
        summary:
            'Submit physical book requests, follow librarian approval and pickup windows, or cancel open requests anytime.',
        icon: BookMarked,
    },
    {
        id: 'history',
        label: 'Borrowing History',
        route: '/borrower/history',
        summary:
            'Review active loans, return conditions, and past transactions filtered by status or date range.',
        icon: History,
    },
];

const SAMPLE_CATALOG = [
    {
        title: 'Clean Code',
        author: 'Robert C. Martin',
        category: 'Computer Science',
        year: '2008',
        available: 2,
        total: 3,
        digital: false,
        cover: '/assets/clean_code.jpg',
    },
    {
        title: 'Data Structures & Algorithms',
        author: 'Thomas H. Cormen',
        category: 'Computer Science',
        year: '2009',
        available: 1,
        total: 3,
        digital: true,
        cover: '/assets/dsa.jpg',
    },
    {
        title: 'Philippine History',
        author: 'Teodoro A. Agoncillo',
        category: 'History',
        year: '1990',
        available: 3,
        total: 3,
        digital: false,
        cover: '/assets/history.jpg',
    },
    {
        title: 'Introduction to Psychology',
        author: 'James W. Kalat',
        category: 'Social Sciences',
        year: '2016',
        available: 0,
        total: 2,
        digital: true,
        cover: '/assets/psych.jpg',
    },
];

const SAMPLE_REQUESTS = [
    {
        title: 'Philippine History',
        author: 'Teodoro A. Agoncillo',
        status: 'Approved',
        meta: 'Copy PLP-0042 reserved · Ready for pickup at counter',
        cover: '/assets/history.jpg',
        badgeTone:
            'bg-emerald-500/10 text-emerald-700 border-emerald-200/80 dark:text-emerald-400 dark:border-emerald-900',
    },
    {
        title: 'Discrete Mathematics and Its Applications',
        author: 'Kenneth H. Rosen',
        status: 'Pending',
        meta: 'Awaiting librarian review · Cancelable while open',
        cover: '/assets/discrete.jfif',
        badgeTone:
            'bg-amber-500/10 text-amber-700 border-amber-200/80 dark:text-amber-400 dark:border-amber-900',
    },
    {
        title: 'Clean Code',
        author: 'Robert C. Martin',
        status: 'Released',
        meta: 'Copy PLP-0104 released · return date set by library',
        cover: '/assets/clean_code.jpg',
        badgeTone:
            'bg-sky-500/10 text-sky-700 border-sky-200/80 dark:text-sky-400 dark:border-sky-900',
    },
];

const SAMPLE_HISTORY = [
    {
        title: 'Clean Code',
        author: 'Robert C. Martin',
        accession: 'PLP-0104',
        borrowed: 'Active loan',
        status: 'Borrowed',
        condition: null,
        cover: '/assets/clean_code.jpg',
        badgeTone: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
    },
    {
        title: 'Data Structures & Algorithms',
        author: 'Thomas H. Cormen',
        accession: 'PLP-0089',
        borrowed: 'Returned on time',
        status: 'Returned',
        condition: 'Good',
        cover: '/assets/dsa.jpg',
        badgeTone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    },
    {
        title: 'Introduction to Psychology',
        author: 'James W. Kalat',
        accession: 'PLP-0061',
        borrowed: 'Returned on time',
        status: 'Returned',
        condition: 'Good',
        cover: '/assets/psych.jpg',
        badgeTone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    },
];

export function LandingPlatformIntro() {
    const [activeTab, setActiveTab] = useState<ShowcaseTab>('catalog');
    const [tabSwitchCount, setTabSwitchCount] = useState(0);
    const sectionRef = useRef<HTMLElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);

    const [headerProgress, setHeaderProgress] = useState(() => {
        if (typeof window === 'undefined') {
            return 1;
        }

        return window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 1
            : 0;
    });

    const [panelProgress, setPanelProgress] = useState(() => {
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
            setHeaderProgress(1);
            setPanelProgress(1);

            return;
        }

        let rafId = 0;

        const update = () => {
            rafId = 0;
            const vh = window.innerHeight || 800;

            if (sectionRef.current) {
                const sRect = sectionRef.current.getBoundingClientRect();
                const sStart = vh * 0.94;
                const sEnd = vh * 0.36;
                const nextHeader = Math.min(
                    1,
                    Math.max(0, (sStart - sRect.top) / (sStart - sEnd)),
                );
                setHeaderProgress((prev) =>
                    Math.abs(prev - nextHeader) < 0.002 ? prev : nextHeader,
                );
            }

            if (panelRef.current) {
                const pRect = panelRef.current.getBoundingClientRect();
                const pStart = vh * 0.96;
                const pEnd = vh * 0.22;
                const nextPanel = Math.min(
                    1,
                    Math.max(0, (pStart - pRect.top) / (pStart - pEnd)),
                );
                setPanelProgress((prev) =>
                    Math.abs(prev - nextPanel) < 0.002 ? prev : nextPanel,
                );
            }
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

    const handleTabChange = (tab: ShowcaseTab) => {
        if (tab === activeTab) {
            return;
        }
        setActiveTab(tab);
        setTabSwitchCount((count) => count + 1);
    };

    const current = TABS.find((tab) => tab.id === activeTab) ?? TABS[0];

    const eyebrowP = subProgress(headerProgress, 0, 0.45);
    const headingP = subProgress(headerProgress, 0.1, 0.65);
    const descP = subProgress(headerProgress, 0.22, 0.8);
    const tabsP = subProgress(headerProgress, 0.35, 0.95);

    const frameP = subProgress(panelProgress, 0, 0.55);
    const toolbarP = subProgress(panelProgress, 0.14, 0.52);

    const animateTabSwitch = tabSwitchCount > 0;

    return (
        <section
            ref={sectionRef}
            id="platform"
            className="border-y border-slate-200/80 bg-[#F7F9FC] py-20 sm:py-28 dark:border-slate-800/80 dark:bg-[#0E1526]"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-2xl text-center">
                    <p
                        className="text-sm font-medium text-[#117332] dark:text-emerald-400"
                        style={{
                            opacity: eyebrowP,
                            transform: `translate3d(0, ${(1 - eyebrowP) * 18}px, 0)`,
                        }}
                    >
                        Platform overview
                    </p>
                    <h2
                        className="mt-3 text-3xl font-medium tracking-[-0.03em] text-[#0B1020] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12] dark:text-white"
                        style={{
                            opacity: headingP,
                            transform: `translate3d(0, ${(1 - headingP) * 26}px, 0)`,
                        }}
                    >
                        Everything you need to access your library.
                    </h2>
                    <p
                        className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400"
                        style={{
                            opacity: descP,
                            transform: `translate3d(0, ${(1 - descP) * 22}px, 0)`,
                        }}
                    >
                        A digital platform designed to make discovering library
                        resources and managing your library experience simpler
                        and more convenient.
                    </p>
                </div>

                <div className="mx-auto mt-12 max-w-5xl">
                    {/* Interactive View Switcher */}
                    <div
                        className="flex flex-col items-center gap-4"
                        style={{
                            opacity: tabsP,
                            transform: `translate3d(0, ${(1 - tabsP) * 22}px, 0)`,
                        }}
                    >
                        <div
                            role="tablist"
                            aria-label="PLP Library interface views"
                            className="inline-flex w-full flex-wrap justify-center gap-1 rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-2xs sm:w-auto dark:border-slate-800 dark:bg-[#11192E]"
                        >
                            {TABS.map((tab) => {
                                const isActive = tab.id === activeTab;

                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        role="tab"
                                        id={`platform-tab-${tab.id}`}
                                        aria-selected={isActive}
                                        aria-controls={`platform-panel-${tab.id}`}
                                        onClick={() => handleTabChange(tab.id)}
                                        className={cn(
                                            'inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:outline-none sm:flex-none',
                                            isActive
                                                ? 'bg-[#117332] text-white shadow-xs dark:bg-[#16873d]'
                                                : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#0B1020] dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white',
                                        )}
                                    >
                                        <tab.icon
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        <span>{tab.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="max-w-2xl text-center text-sm text-slate-600 dark:text-slate-400">
                            {current.summary}
                        </p>
                    </div>

                    {/* Scroll-Driven Interactive Preview Viewport */}
                    <div
                        ref={panelRef}
                        role="tabpanel"
                        id={`platform-panel-${activeTab}`}
                        aria-labelledby={`platform-tab-${activeTab}`}
                        className="mt-8 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_20px_60px_-30px_rgba(11,16,32,0.16)] will-change-transform dark:border-slate-800 dark:bg-[#11192E] dark:shadow-[0_20px_60px_-25px_rgba(0,0,0,0.6)]"
                        style={{
                            opacity: 0.1 + frameP * 0.9,
                            transform: `translate3d(0, ${(1 - frameP) * 56}px, 0) scale(${0.94 + frameP * 0.06})`,
                        }}
                    >
                        {/* Top Frame Header */}
                        <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-5 py-3 dark:border-slate-800 dark:bg-[#0D1426]">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex size-6 items-center justify-center rounded-md bg-[#117332]/10 text-[#117332] dark:bg-emerald-500/15 dark:text-emerald-400">
                                    <current.icon
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <span className="text-xs font-semibold text-[#0B1020] dark:text-white">
                                    {current.label}
                                </span>
                            </div>
                            <span className="rounded-md border border-slate-200/80 bg-white px-2.5 py-0.5 font-mono text-[11px] text-slate-500 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-400">
                                {current.route}
                            </span>
                        </div>

                        {/* Tab 1: Book Catalog */}
                        {activeTab === 'catalog' && (
                            <div
                                key={`catalog-${tabSwitchCount}`}
                                className="space-y-5 p-5 sm:p-6"
                            >
                                {/* Toolbar */}
                                <div
                                    className={cn(
                                        'flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-[#F7F9FC] p-3 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#0D1426]',
                                        animateTabSwitch &&
                                            'animate-platform-item',
                                    )}
                                    style={
                                        animateTabSwitch
                                            ? { animationDelay: '0ms' }
                                            : {
                                                  opacity: toolbarP,
                                                  transform: `translate3d(0, ${(1 - toolbarP) * 20}px, 0)`,
                                              }
                                    }
                                >
                                    <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-400 dark:border-slate-700/80 dark:bg-[#11192E]">
                                        <Search
                                            className="size-3.5 shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span>
                                            Search by title, author, or ISBN...
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:border-slate-700/80 dark:bg-[#11192E] dark:text-slate-300">
                                            <SlidersHorizontal
                                                className="size-3"
                                                aria-hidden="true"
                                            />
                                            Category
                                        </span>
                                        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:border-slate-700/80 dark:bg-[#11192E] dark:text-slate-300">
                                            Availability
                                        </span>
                                        <div
                                            aria-hidden="true"
                                            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700/80 dark:bg-[#11192E]"
                                        >
                                            <span className="rounded-md bg-slate-100 p-1 text-slate-900 dark:bg-slate-800 dark:text-white">
                                                <LayoutGrid className="size-3.5" />
                                            </span>
                                            <span className="rounded-md p-1 text-slate-400">
                                                <List className="size-3.5" />
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Catalog Cards Grid */}
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    {SAMPLE_CATALOG.map((book, idx) => {
                                        const available = book.available > 0;
                                        const ratio = Math.round(
                                            (book.available / book.total) * 100,
                                        );
                                        const cardP = subProgress(
                                            panelProgress,
                                            0.18 + idx * 0.1,
                                            0.62 + idx * 0.1,
                                        );
                                        const meterP = subProgress(
                                            panelProgress,
                                            0.45 + idx * 0.08,
                                            0.96,
                                        );
                                        const targetWidth = Math.max(
                                            ratio,
                                            available ? 12 : 0,
                                        );

                                        return (
                                            <div
                                                key={book.title}
                                                style={
                                                    animateTabSwitch
                                                        ? {
                                                              animationDelay: `${60 + idx * 80}ms`,
                                                          }
                                                        : {
                                                              opacity: cardP,
                                                              transform: `translate3d(0, ${(1 - cardP) * 44}px, 0) scale(${0.92 + cardP * 0.08})`,
                                                          }
                                                }
                                                className={cn(
                                                    'group flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-colors duration-200 hover:border-[#117332]/35 hover:shadow-md dark:border-slate-800 dark:bg-[#0D1426] dark:hover:border-emerald-500/35',
                                                    animateTabSwitch &&
                                                        'animate-platform-item',
                                                )}
                                            >
                                                <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                                                    <img
                                                        src={book.cover}
                                                        alt={`${book.title} book cover`}
                                                        loading="lazy"
                                                        className="size-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
                                                    />
                                                    <div
                                                        aria-hidden="true"
                                                        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/55 to-transparent"
                                                    />
                                                    <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1">
                                                        {book.digital ? (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-600/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs backdrop-blur-xs">
                                                                <FileText
                                                                    className="size-2.5"
                                                                    aria-hidden="true"
                                                                />
                                                                Digital
                                                            </span>
                                                        ) : (
                                                            <span />
                                                        )}
                                                        <span
                                                            className={cn(
                                                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-xs backdrop-blur-xs',
                                                                available
                                                                    ? 'bg-emerald-600/90 text-white'
                                                                    : 'bg-slate-950/80 text-slate-100',
                                                            )}
                                                        >
                                                            <span
                                                                className={cn(
                                                                    'size-1.5 rounded-full',
                                                                    available
                                                                        ? 'bg-emerald-200'
                                                                        : 'bg-rose-400',
                                                                )}
                                                            />
                                                            {available
                                                                ? 'Available'
                                                                : 'Checked out'}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex flex-1 flex-col gap-2 p-3.5">
                                                    <div>
                                                        <p className="line-clamp-1 text-xs font-semibold text-[#0B1020] dark:text-white">
                                                            {book.title}
                                                        </p>
                                                        <p className="line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                                                            {book.author}
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-wrap gap-1">
                                                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                            {book.category}
                                                        </span>
                                                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                            {book.year}
                                                        </span>
                                                    </div>
                                                    <div className="mt-auto space-y-1 pt-1">
                                                        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                                                            <span>Copies</span>
                                                            <span className="font-semibold text-[#0B1020] tabular-nums dark:text-slate-200">
                                                                {book.available}
                                                                /{book.total}
                                                            </span>
                                                        </div>
                                                        <div className="h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                            <div
                                                                className={cn(
                                                                    'h-full rounded-full',
                                                                    available
                                                                        ? 'bg-emerald-500'
                                                                        : 'bg-rose-400',
                                                                )}
                                                                style={{
                                                                    width: `${animateTabSwitch ? targetWidth : targetWidth * meterP}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Tab 2: Borrowing Requests */}
                        {activeTab === 'requests' && (
                            <div
                                key={`requests-${tabSwitchCount}`}
                                className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_260px]"
                            >
                                <div className="space-y-3">
                                    {SAMPLE_REQUESTS.map((req, idx) => (
                                        <div
                                            key={req.title}
                                            style={{
                                                animationDelay: `${idx * 85}ms`,
                                            }}
                                            className="animate-platform-item flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F7F9FC] p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#0D1426]"
                                        >
                                            <div className="flex min-w-0 items-center gap-3.5">
                                                <img
                                                    src={req.cover}
                                                    alt={`${req.title} book cover`}
                                                    loading="lazy"
                                                    className="h-14 w-10 shrink-0 rounded-md object-cover shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                                                />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-[#0B1020] dark:text-white">
                                                        {req.title}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {req.author}
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                                        {req.meta}
                                                    </p>
                                                </div>
                                            </div>
                                            <span
                                                className={`inline-flex w-fit shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${req.badgeTone}`}
                                            >
                                                {req.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                {/* Lifecycle Sidebar (mirrors BorrowerRequestsIndex) */}
                                <div
                                    style={{ animationDelay: '220ms' }}
                                    className="animate-platform-item rounded-xl border border-slate-200/80 bg-[#F7F9FC] p-4 dark:border-slate-800 dark:bg-[#0D1426]"
                                >
                                    <p className="text-xs font-semibold text-[#0B1020] dark:text-white">
                                        Request Lifecycle
                                    </p>
                                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                        Follow your request from submission to
                                        counter pickup.
                                    </p>
                                    <ol className="mt-4 space-y-3.5">
                                        {[
                                            {
                                                icon: Clock,
                                                title: 'Pending',
                                                desc: 'A librarian reviews your request.',
                                            },
                                            {
                                                icon: CheckCircle2,
                                                title: 'Approved',
                                                desc: 'Copy reserved for pickup at the counter.',
                                            },
                                            {
                                                icon: PackageCheck,
                                                title: 'Released',
                                                desc: 'Book is checked out until its due date.',
                                            },
                                        ].map((step) => (
                                            <li
                                                key={step.title}
                                                className="flex items-start gap-2.5"
                                            >
                                                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[#117332] dark:border-slate-700 dark:bg-[#11192E] dark:text-emerald-400">
                                                    <step.icon
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                </span>
                                                <div>
                                                    <p className="text-xs font-semibold text-[#0B1020] dark:text-white">
                                                        {step.title}
                                                    </p>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                        {step.desc}
                                                    </p>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            </div>
                        )}

                        {/* Tab 3: Borrowing History */}
                        {activeTab === 'history' && (
                            <div
                                key={`history-${tabSwitchCount}`}
                                className="space-y-4 p-5 sm:p-6"
                            >
                                <div
                                    style={{ animationDelay: '0ms' }}
                                    className="animate-platform-item flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F7F9FC] p-3 dark:border-slate-800 dark:bg-[#0D1426]"
                                >
                                    <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs font-medium dark:bg-slate-800">
                                        {[
                                            'All',
                                            'Borrowed',
                                            'Overdue',
                                            'Returned',
                                        ].map((label, index) => (
                                            <span
                                                key={label}
                                                className={cn(
                                                    'rounded-md px-2.5 py-1',
                                                    index === 0
                                                        ? 'bg-white text-[#0B1020] shadow-2xs dark:bg-[#11192E] dark:text-white'
                                                        : 'text-slate-600 dark:text-slate-400',
                                                )}
                                            >
                                                {label}
                                            </span>
                                        ))}
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-[#11192E] dark:text-slate-300">
                                        <CalendarRange
                                            className="size-3.5 text-[#117332] dark:text-emerald-400"
                                            aria-hidden="true"
                                        />
                                        Filter by date range
                                    </span>
                                </div>

                                <div className="divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                                    {SAMPLE_HISTORY.map((item, idx) => (
                                        <div
                                            key={item.accession}
                                            style={{
                                                animationDelay: `${75 + idx * 85}ms`,
                                            }}
                                            className="animate-platform-item flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3.5 dark:bg-[#0D1426]"
                                        >
                                            <div className="flex min-w-0 items-center gap-3">
                                                <img
                                                    src={item.cover}
                                                    alt={`${item.title} book cover`}
                                                    loading="lazy"
                                                    className="h-12 w-9 shrink-0 rounded object-cover shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                                                />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-[#0B1020] dark:text-white">
                                                        {item.title}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {item.author} &middot;{' '}
                                                        <span className="font-mono text-[11px]">
                                                            {item.accession}
                                                        </span>
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <div className="text-right text-xs">
                                                    <p className="font-medium text-slate-700 dark:text-slate-200">
                                                        {item.borrowed}
                                                    </p>
                                                    {item.condition && (
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                            Condition:{' '}
                                                            {item.condition}
                                                        </p>
                                                    )}
                                                </div>
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.badgeTone}`}
                                                >
                                                    {item.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
