import { BookOpenCheck, Building2, Users } from 'lucide-react';
import { Reveal } from '@/components/landing/reveal';

const PILLARS = [
    {
        icon: BookOpenCheck,
        title: 'Unified Academic Access',
        description:
            'Search physical book holdings and downloadable digital titles from one centralized catalog.',
    },
    {
        icon: Building2,
        title: 'Coordinated Circulation',
        description:
            'Connects borrower requests with librarian review, reservation holds, counter release, and return tracking.',
    },
    {
        icon: Users,
        title: 'Built for the PLP Community',
        description:
            'Dedicated role-based workspaces supporting students, librarians, and library administrators.',
    },
] as const;

const COLLEGES = [
    {
        name: 'College of Business & Accountancy',
        src: '/assets/colleges/accountancy.png',
    },
    {
        name: 'College of Arts & Sciences',
        src: '/assets/colleges/artsandscience.png',
    },
    {
        name: 'College of International Hospitality Management',
        src: '/assets/colleges/cihm.png',
    },
    {
        name: 'College of Education',
        src: '/assets/colleges/coed.png',
    },
    {
        name: 'College of Computer Studies',
        src: '/assets/colleges/compsci.png',
    },
    {
        name: 'College of Engineering',
        src: '/assets/colleges/engineering.png',
    },
    {
        name: 'College of Nursing',
        src: '/assets/colleges/nursing.png',
    },
] as const;

export function LandingAbout() {
    return (
        <section
            id="about"
            className="bg-white py-20 sm:py-28 dark:bg-[#0B1020]"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
                    {/* Institutional Copy */}
                    <Reveal className="lg:col-span-6">
                        <div className="inline-flex items-center gap-2.5">
                            <img
                                src="/assets/plp-lrc-logo.png"
                                alt="Pamantasan ng Lungsod ng Pasig Learning Resource Center seal"
                                className="size-9 rounded-full object-contain ring-1 ring-slate-200 dark:ring-slate-700"
                            />
                            <span className="text-sm font-medium text-[#117332] dark:text-emerald-400">
                                About PLP Library
                            </span>
                        </div>

                        <h2 className="mt-5 text-3xl font-medium tracking-[-0.03em] text-[#0B1020] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12] dark:text-white">
                            Supporting a community of lifelong learners.
                        </h2>

                        <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
                            PLP Library provides students with access to
                            academic resources and library services. Through
                            this digital platform, we aim to make discovering
                            library materials and managing borrowing activities
                            more convenient and accessible.
                        </p>

                        <dl className="mt-8 space-y-5 border-t border-slate-200/80 pt-8 dark:border-slate-800">
                            {PILLARS.map((pillar) => (
                                <div
                                    key={pillar.title}
                                    className="flex items-start gap-3.5"
                                >
                                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#117332]/10 text-[#117332] dark:bg-emerald-500/15 dark:text-emerald-400">
                                        <pillar.icon
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <div>
                                        <dt className="text-sm font-semibold text-[#0B1020] dark:text-white">
                                            {pillar.title}
                                        </dt>
                                        <dd className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                            {pillar.description}
                                        </dd>
                                    </div>
                                </div>
                            ))}
                        </dl>
                    </Reveal>

                    {/* Actual PLP Campus Photograph */}
                    <Reveal delay={100} className="lg:col-span-6">
                        <figure className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 shadow-[0_24px_60px_-28px_rgba(11,16,32,0.2)] dark:border-slate-800 dark:bg-slate-900">
                            <div className="relative aspect-[4/3] w-full overflow-hidden">
                                <img
                                    src="/assets/plp-library.png"
                                    alt="Pamantasan ng Lungsod ng Pasig campus building and courtyard"
                                    loading="lazy"
                                    className="size-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.02] motion-reduce:transform-none"
                                />
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1020]/75 via-[#0B1020]/15 to-transparent"
                                />
                                <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white sm:p-6">
                                    <div>
                                        <p className="text-xs font-medium text-emerald-300">
                                            Learning Resource Center
                                        </p>
                                        <p className="mt-1 text-base font-semibold tracking-tight sm:text-lg">
                                            Pamantasan ng Lungsod ng Pasig
                                        </p>
                                    </div>
                                    <img
                                        src="/assets/plp-seal.png"
                                        alt=""
                                        aria-hidden="true"
                                        className="size-11 shrink-0 rounded-full object-contain drop-shadow-md"
                                    />
                                </figcaption>
                            </div>
                        </figure>
                    </Reveal>
                </div>

                {/* Auto-Scrolling PLP Colleges Marquee */}
                <Reveal
                    delay={140}
                    className="mt-14 border-t border-slate-200/80 pt-10 dark:border-slate-800/80"
                >
                    <div
                        aria-label="Pamantasan ng Lungsod ng Pasig colleges"
                        className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
                    >
                        <div className="animate-college-marquee flex w-max items-center motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-8">
                            {[0, 1].map((duplicateIndex) => (
                                <ul
                                    key={duplicateIndex}
                                    aria-hidden={duplicateIndex === 1}
                                    className={
                                        duplicateIndex === 1
                                            ? 'flex shrink-0 items-center gap-12 pr-12 motion-reduce:hidden sm:gap-16 sm:pr-16'
                                            : 'flex shrink-0 items-center gap-12 pr-12 sm:gap-16 sm:pr-16'
                                    }
                                >
                                    {COLLEGES.map((college) => (
                                        <li
                                            key={`${duplicateIndex}-${college.name}`}
                                            className="flex shrink-0 items-center gap-3.5 opacity-90 transition-opacity duration-200 hover:opacity-100"
                                        >
                                            <img
                                                src={college.src}
                                                alt={
                                                    duplicateIndex === 0
                                                        ? `${college.name} logo`
                                                        : ''
                                                }
                                                loading="lazy"
                                                className="size-16 shrink-0 object-contain sm:size-20"
                                            />
                                            <span className="text-sm font-medium whitespace-nowrap text-slate-700 sm:text-[15px] dark:text-slate-300">
                                                {college.name}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ))}
                        </div>
                    </div>
                </Reveal>
            </div>
        </section>
    );
}
