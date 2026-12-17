import {
    BookMarked,
    BookOpen,
    CalendarClock,
    CheckCircle2,
    FileText,
    Fingerprint,
    KeyRound,
    PackageCheck,
    Search,
    ShieldCheck,
    UserCheck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function subProgress(progress: number, start: number, end: number): number {
    const raw = (progress - start) / (end - start);
    const clamped = Math.min(1, Math.max(0, raw));

    return 1 - Math.pow(1 - clamped, 3);
}

export function LandingFeatures() {
    const headerRef = useRef<HTMLDivElement>(null);
    const row1Ref = useRef<HTMLDivElement>(null);
    const row2Ref = useRef<HTMLDivElement>(null);

    const [progress, setProgress] = useState(() => {
        if (typeof window === 'undefined') {
            return { header: 1, row1: 1, row2: 1 };
        }

        const reduced = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;

        return reduced
            ? { header: 1, row1: 1, row2: 1 }
            : { header: 0, row1: 0, row2: 0 };
    });

    useEffect(() => {
        if (
            typeof window === 'undefined' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            setProgress({ header: 1, row1: 1, row2: 1 });

            return;
        }

        let rafId = 0;

        const measure = (
            node: HTMLDivElement | null,
            startRatio: number,
            endRatio: number,
        ): number => {
            if (!node) {
                return 1;
            }
            const rect = node.getBoundingClientRect();
            const vh = window.innerHeight || 800;
            const startY = vh * startRatio;
            const endY = vh * endRatio;

            return Math.min(
                1,
                Math.max(0, (startY - rect.top) / (startY - endY)),
            );
        };

        const update = () => {
            rafId = 0;
            const next = {
                header: measure(headerRef.current, 0.94, 0.42),
                row1: measure(row1Ref.current, 0.96, 0.34),
                row2: measure(row2Ref.current, 0.96, 0.34),
            };

            setProgress((prev) =>
                Math.abs(prev.header - next.header) < 0.002 &&
                Math.abs(prev.row1 - next.row1) < 0.002 &&
                Math.abs(prev.row2 - next.row2) < 0.002
                    ? prev
                    : next,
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

    const headerP = subProgress(progress.header, 0, 0.85);
    const card1P = subProgress(progress.row1, 0, 0.72);
    const card2P = subProgress(progress.row1, 0.16, 0.88);
    const card3P = subProgress(progress.row2, 0, 0.72);
    const card4P = subProgress(progress.row2, 0.16, 0.88);

    return (
        <section
            id="features"
            className="bg-white py-20 sm:py-28 dark:bg-[#0B1020]"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div
                    ref={headerRef}
                    className="max-w-2xl will-change-transform"
                    style={{
                        opacity: headerP,
                        transform: `translate3d(0, ${(1 - headerP) * 28}px, 0)`,
                    }}
                >
                    <p className="text-sm font-medium text-[#117332] dark:text-emerald-400">
                        Core capabilities
                    </p>
                    <h2 className="mt-3 text-3xl font-medium tracking-[-0.03em] text-[#0B1020] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12] dark:text-white">
                        Your library experience, simplified.
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
                        Every step of discovering books, submitting print
                        requests, and monitoring loans is designed for clarity.
                    </p>
                </div>

                {/* Asymmetric 12-col Bento Grid (7+5, 5+7) */}
                <div className="mt-14 space-y-6">
                    {/* Row 1 */}
                    <div ref={row1Ref} className="grid gap-6 lg:grid-cols-12">
                        {/* Discover the Catalog (7 cols) */}
                        <div
                            className="will-change-transform lg:col-span-7"
                            style={{
                                opacity: card1P,
                                transform: `translate3d(${(1 - card1P) * -18}px, ${(1 - card1P) * 52}px, 0) scale(${0.93 + card1P * 0.07})`,
                            }}
                        >
                            <article className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-[#F7F9FC] p-6 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:scale-[1.015] hover:border-[#117332]/40 hover:shadow-[0_20px_48px_-24px_rgba(17,115,50,0.24)] motion-reduce:transform-none sm:p-8 dark:border-slate-800 dark:bg-[#10182B] dark:hover:border-emerald-500/40">
                                <div>
                                    <div className="flex size-11 items-center justify-center rounded-xl bg-[#117332]/10 text-[#117332] ring-1 ring-[#117332]/15 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/25">
                                        <Search
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>

                                    <h3 className="mt-5 text-xl font-semibold tracking-tight text-[#0B1020] dark:text-white">
                                        Discover the Catalog
                                    </h3>
                                    <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-400">
                                        Explore the library&rsquo;s collection
                                        and find the books and resources you
                                        need through a convenient catalog
                                        experience.
                                    </p>
                                </div>

                                {/* Catalog Search & Filter Preview */}
                                <div className="mt-7 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-[#0B1020]">
                                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#11192E] dark:text-slate-400">
                                        <Search
                                            className="size-3.5 text-[#117332] dark:text-emerald-400"
                                            aria-hidden="true"
                                        />
                                        <span className="font-medium text-[#0B1020] dark:text-slate-200">
                                            Computer Science
                                        </span>
                                        <span className="ml-auto hidden rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 ring-1 ring-slate-200 sm:inline dark:bg-slate-900 dark:ring-slate-700">
                                            Filter: Available
                                        </span>
                                    </div>

                                    <div className="mt-3 space-y-2">
                                        {[
                                            {
                                                title: 'Clean Code',
                                                meta: 'Robert C. Martin · 2008',
                                                status: '2 of 3 copies',
                                                digital: false,
                                            },
                                            {
                                                title: 'Data Structures & Algorithms',
                                                meta: 'Thomas H. Cormen · 2009',
                                                status: '1 of 3 copies',
                                                digital: true,
                                            },
                                        ].map((item) => (
                                            <div
                                                key={item.title}
                                                className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800/80 dark:bg-[#11192E]/70"
                                            >
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#117332]/10 text-[#117332] dark:bg-emerald-500/15 dark:text-emerald-400">
                                                        <BookOpen
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-xs font-semibold text-[#0B1020] dark:text-white">
                                                            {item.title}
                                                        </p>
                                                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                                            {item.meta}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    {item.digital && (
                                                        <span className="hidden items-center gap-1 rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-700 sm:inline-flex dark:text-sky-400">
                                                            <FileText
                                                                className="size-2.5"
                                                                aria-hidden="true"
                                                            />
                                                            PDF
                                                        </span>
                                                    )}
                                                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                        {item.status}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </article>
                        </div>

                        {/* Request Print Books (5 cols) */}
                        <div
                            className="will-change-transform lg:col-span-5"
                            style={{
                                opacity: card2P,
                                transform: `translate3d(${(1 - card2P) * 18}px, ${(1 - card2P) * 52}px, 0) scale(${0.93 + card2P * 0.07})`,
                            }}
                        >
                            <article className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:scale-[1.015] hover:border-[#117332]/40 hover:shadow-[0_20px_48px_-24px_rgba(17,115,50,0.24)] motion-reduce:transform-none sm:p-8 dark:border-slate-800 dark:bg-[#0F1629] dark:hover:border-emerald-500/40">
                                <div>
                                    <div className="flex size-11 items-center justify-center rounded-xl bg-[#117332]/10 text-[#117332] ring-1 ring-[#117332]/15 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/25">
                                        <BookMarked
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>

                                    <h3 className="mt-5 text-xl font-semibold tracking-tight text-[#0B1020] dark:text-white">
                                        Request Print Books
                                    </h3>
                                    <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-400">
                                        Submit requests for physical library
                                        materials through the digital platform.
                                    </p>
                                </div>

                                {/* Request Flow Preview */}
                                <div className="mt-7 rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 dark:border-slate-800 dark:bg-[#0B1020]">
                                    <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-semibold text-[#0B1020] dark:text-white">
                                                Philippine History
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                Physical copy request
                                            </p>
                                        </div>
                                        <span className="shrink-0 rounded-md bg-[#117332] px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-[#16873d]">
                                            Requested
                                        </span>
                                    </div>

                                    <div className="mt-3 space-y-2.5">
                                        {[
                                            {
                                                icon: CheckCircle2,
                                                label: 'Availability verified',
                                                sub: 'Physical copy in stock',
                                                active: true,
                                            },
                                            {
                                                icon: PackageCheck,
                                                label: 'Reserved for pickup',
                                                sub: 'Claim at circulation desk within 3 days',
                                                active: true,
                                            },
                                        ].map((row) => (
                                            <div
                                                key={row.label}
                                                className="flex items-start gap-2.5"
                                            >
                                                <row.icon
                                                    className="mt-0.5 size-4 shrink-0 text-[#117332] dark:text-emerald-400"
                                                    aria-hidden="true"
                                                />
                                                <div>
                                                    <p className="text-xs font-medium text-[#0B1020] dark:text-white">
                                                        {row.label}
                                                    </p>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                        {row.sub}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </article>
                        </div>
                    </div>

                    {/* Row 2 */}
                    <div ref={row2Ref} className="grid gap-6 lg:grid-cols-12">
                        {/* Track Your Borrowing (5 cols) */}
                        <div
                            className="will-change-transform lg:col-span-5"
                            style={{
                                opacity: card3P,
                                transform: `translate3d(${(1 - card3P) * -18}px, ${(1 - card3P) * 52}px, 0) scale(${0.93 + card3P * 0.07})`,
                            }}
                        >
                            <article className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:scale-[1.015] hover:border-[#117332]/40 hover:shadow-[0_20px_48px_-24px_rgba(17,115,50,0.24)] motion-reduce:transform-none sm:p-8 dark:border-slate-800 dark:bg-[#0F1629] dark:hover:border-emerald-500/40">
                                <div>
                                    <div className="flex size-11 items-center justify-center rounded-xl bg-[#117332]/10 text-[#117332] ring-1 ring-[#117332]/15 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/25">
                                        <CalendarClock
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>

                                    <h3 className="mt-5 text-xl font-semibold tracking-tight text-[#0B1020] dark:text-white">
                                        Track Your Borrowing
                                    </h3>
                                    <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-400">
                                        Keep track of your borrowing activities
                                        and access your library transaction
                                        information.
                                    </p>
                                </div>

                                {/* Due Date & Return Preview */}
                                <div className="mt-7 space-y-2.5 rounded-xl border border-slate-200/90 bg-[#F7F9FC] p-4 dark:border-slate-800 dark:bg-[#0B1020]">
                                    <div className="rounded-lg border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-[#11192E]">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-[#0B1020] dark:text-white">
                                                Active Loan
                                            </span>
                                            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                4 days remaining
                                            </span>
                                        </div>
                                        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                            <div className="h-full w-[45%] rounded-full bg-[#117332] dark:bg-emerald-400" />
                                        </div>
                                        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                                            <span>Library-set loan period</span>
                                            <span className="font-mono">
                                                PLP-0104
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-[#11192E]">
                                        <span className="font-medium text-slate-700 dark:text-slate-300">
                                            Previous Return
                                        </span>
                                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                            Returned &middot; Good condition
                                        </span>
                                    </div>
                                </div>
                            </article>
                        </div>

                        {/* Manage Your Account (7 cols) */}
                        <div
                            className="will-change-transform lg:col-span-7"
                            style={{
                                opacity: card4P,
                                transform: `translate3d(${(1 - card4P) * 18}px, ${(1 - card4P) * 52}px, 0) scale(${0.93 + card4P * 0.07})`,
                            }}
                        >
                            <article className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-[#F7F9FC] p-6 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:scale-[1.015] hover:border-[#117332]/40 hover:shadow-[0_20px_48px_-24px_rgba(17,115,50,0.24)] motion-reduce:transform-none sm:p-8 dark:border-slate-800 dark:bg-[#10182B] dark:hover:border-emerald-500/40">
                                <div>
                                    <div className="flex size-11 items-center justify-center rounded-xl bg-[#117332]/10 text-[#117332] ring-1 ring-[#117332]/15 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/25">
                                        <ShieldCheck
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>

                                    <h3 className="mt-5 text-xl font-semibold tracking-tight text-[#0B1020] dark:text-white">
                                        Manage Your Account
                                    </h3>
                                    <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-400">
                                        Access your borrower account and
                                        conveniently manage your library
                                        activities.
                                    </p>
                                </div>

                                {/* Account Settings & Security Grid Preview */}
                                <div className="mt-7 grid gap-3 sm:grid-cols-3">
                                    {[
                                        {
                                            icon: UserCheck,
                                            title: 'Borrower Profile',
                                            detail: 'Update your name, email, and view verified Student ID status.',
                                        },
                                        {
                                            icon: KeyRound,
                                            title: 'Two-Factor Auth',
                                            detail: 'Protect your account with TOTP codes and recovery keys.',
                                        },
                                        {
                                            icon: Fingerprint,
                                            title: 'Passkey Sign-In',
                                            detail: 'Enroll WebAuthn passkeys for passwordless login.',
                                        },
                                    ].map((item) => (
                                        <div
                                            key={item.title}
                                            className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-[#0B1020]"
                                        >
                                            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#117332]/10 text-[#117332] dark:bg-emerald-500/15 dark:text-emerald-400">
                                                <item.icon
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </span>
                                            <p className="mt-3 text-xs font-semibold text-[#0B1020] dark:text-white">
                                                {item.title}
                                            </p>
                                            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                                                {item.detail}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </article>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
