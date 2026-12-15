import { Link } from '@inertiajs/react';
import { ArrowRight, BookMarked, Search, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { login, register } from '@/routes';

type LandingHowItWorksProps = {
    isAuthenticated: boolean;
};

function subProgress(progress: number, start: number, end: number): number {
    const raw = (progress - start) / (end - start);
    const clamped = Math.min(1, Math.max(0, raw));

    return 1 - Math.pow(1 - clamped, 3);
}

function popScale(t: number): number {
    if (t <= 0) {
        return 0.45;
    }
    if (t >= 1) {
        return 1;
    }

    const c1 = 1.70158;
    const c3 = c1 + 1;
    const eased = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);

    return 0.45 + eased * 0.55;
}

const STEPS = [
    {
        number: '1',
        title: 'Create Your Account',
        description:
            'Register for a borrower account or sign in using your existing PLBS account.',
        icon: UserPlus,
        showLinks: true,
    },
    {
        number: '2',
        title: 'Discover Resources',
        description:
            'Search and explore the library catalog to find the resources you need.',
        icon: Search,
        showLinks: false,
    },
    {
        number: '3',
        title: 'Request and Manage',
        description:
            'Submit print book requests and keep track of your borrowing activities.',
        icon: BookMarked,
        showLinks: false,
    },
] as const;

export function LandingHowItWorks({ isAuthenticated }: LandingHowItWorksProps) {
    const headerRef = useRef<HTMLDivElement>(null);
    const timelineRef = useRef<HTMLDivElement>(null);

    const [progress, setProgress] = useState(() => {
        if (typeof window === 'undefined') {
            return { header: 1, timeline: 1 };
        }

        const reduced = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;

        return reduced
            ? { header: 1, timeline: 1 }
            : { header: 0, timeline: 0 };
    });

    useEffect(() => {
        if (
            typeof window === 'undefined' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            setProgress({ header: 1, timeline: 1 });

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
                header: measure(headerRef.current, 0.96, 0.62),
                timeline: measure(timelineRef.current, 0.96, 0.52),
            };

            setProgress((prev) =>
                Math.abs(prev.header - next.header) < 0.002 &&
                Math.abs(prev.timeline - next.timeline) < 0.002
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
    const t = progress.timeline;

    // 1. Icon 1 pops up -> 2. Line 1 draws right -> 3. Icon 2 pops up
    // -> 4. Line 2 draws right -> 5. Icon 3 pops up -> 6. Descriptions appear
    const icon1Raw = Math.min(1, Math.max(0, (t - 0) / 0.16));
    const line1P = subProgress(t, 0.16, 0.36);
    const icon2Raw = Math.min(1, Math.max(0, (t - 0.36) / 0.16));
    const line2P = subProgress(t, 0.52, 0.7);
    const icon3Raw = Math.min(1, Math.max(0, (t - 0.7) / 0.14));

    const iconProgresses = [icon1Raw, icon2Raw, icon3Raw];
    const descProgresses = [
        subProgress(t, 0.82, 0.94),
        subProgress(t, 0.85, 0.97),
        subProgress(t, 0.88, 1),
    ];

    const mobileLineP = subProgress(t, 0.16, 0.7);

    return (
        <section
            id="how-it-works"
            className="border-y border-slate-200/80 bg-[#F7F9FC] py-20 sm:py-28 dark:border-slate-800/80 dark:bg-[#0E1526]"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div
                    ref={headerRef}
                    className="mx-auto max-w-2xl text-center will-change-transform"
                    style={{
                        opacity: headerP,
                        transform: `translate3d(0, ${(1 - headerP) * 26}px, 0)`,
                    }}
                >
                    <p className="text-sm font-medium text-[#117332] dark:text-emerald-400">
                        How it works
                    </p>
                    <h2 className="mt-3 text-3xl font-medium tracking-[-0.03em] text-[#0B1020] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12] dark:text-white">
                        Getting started is simple.
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
                        Accessing your library resources is only a few steps
                        away.
                    </p>
                </div>

                {/* Horizontal Step Rail on Desktop, Vertical Timeline on Mobile */}
                <div
                    ref={timelineRef}
                    className="relative mx-auto mt-14 max-w-5xl"
                >
                    {/* Desktop Segment 1: Icon 1 -> Icon 2 */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-7 left-[16.666%] hidden h-[2px] w-[33.334%] overflow-hidden bg-slate-200/80 lg:block dark:bg-slate-800"
                    >
                        <div
                            className="h-full w-full bg-gradient-to-r from-[#117332] to-emerald-500 will-change-transform dark:from-emerald-500 dark:to-emerald-400"
                            style={{
                                transform: `scaleX(${line1P})`,
                                transformOrigin: 'left center',
                            }}
                        />
                    </div>

                    {/* Desktop Segment 2: Icon 2 -> Icon 3 */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-7 left-[50%] hidden h-[2px] w-[33.334%] overflow-hidden bg-slate-200/80 lg:block dark:bg-slate-800"
                    >
                        <div
                            className="h-full w-full bg-gradient-to-r from-[#117332] to-emerald-500 will-change-transform dark:from-emerald-500 dark:to-emerald-400"
                            style={{
                                transform: `scaleX(${line2P})`,
                                transformOrigin: 'left center',
                            }}
                        />
                    </div>

                    {/* Mobile vertical line */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-7 bottom-7 left-6 w-[2px] overflow-hidden bg-slate-200/80 lg:hidden dark:bg-slate-800"
                    >
                        <div
                            className="h-full w-full bg-gradient-to-b from-[#117332] to-emerald-500 will-change-transform dark:from-emerald-500 dark:to-emerald-400"
                            style={{
                                transform: `scaleY(${mobileLineP})`,
                                transformOrigin: 'top center',
                            }}
                        />
                    </div>

                    <ol className="grid gap-8 lg:grid-cols-3 lg:gap-10">
                        {STEPS.map((step, index) => {
                            const iconRaw = iconProgresses[index];
                            const iconOpacity = Math.min(1, iconRaw * 1.4);
                            const scale = popScale(iconRaw);
                            const descP = descProgresses[index];

                            return (
                                <li
                                    key={step.number}
                                    className="relative flex gap-5 lg:flex-col lg:items-center lg:gap-0 lg:text-center"
                                >
                                    {/* Step Node */}
                                    <div
                                        style={{
                                            opacity: iconOpacity,
                                            transform: `scale(${scale})`,
                                        }}
                                        className="relative z-10 flex size-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[#117332] shadow-xs ring-4 ring-[#F7F9FC] will-change-transform lg:size-14 dark:border-slate-700 dark:bg-[#11192E] dark:text-emerald-400 dark:ring-[#0E1526]"
                                    >
                                        <step.icon
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>

                                    {/* Step Card Body */}
                                    <div
                                        style={{
                                            opacity: descP,
                                            transform: `translate3d(0, ${(1 - descP) * 18}px, 0)`,
                                        }}
                                        className="flex-1 pt-0.5 will-change-transform lg:mt-6 lg:w-full"
                                    >
                                        <span className="inline-flex items-center rounded-full bg-[#117332]/10 px-2.5 py-0.5 text-xs font-medium text-[#117332] dark:bg-emerald-500/15 dark:text-emerald-400">
                                            Step {step.number}
                                        </span>
                                        <h3 className="mt-3 text-lg font-semibold tracking-tight text-[#0B1020] dark:text-white">
                                            {step.title}
                                        </h3>
                                        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                            {step.description}
                                        </p>

                                        {step.showLinks && !isAuthenticated && (
                                            <div className="mt-4 flex flex-wrap items-center gap-4 lg:justify-center">
                                                <Link
                                                    href={register()}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#117332] hover:underline focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:outline-none dark:text-emerald-400"
                                                >
                                                    Register account
                                                    <ArrowRight
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                </Link>
                                                <Link
                                                    href={login()}
                                                    className="text-xs font-medium text-slate-500 hover:text-[#0B1020] hover:underline dark:text-slate-400 dark:hover:text-white"
                                                >
                                                    Sign in instead
                                                </Link>
                                            </div>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            </div>
        </section>
    );
}
