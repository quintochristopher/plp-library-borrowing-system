import {
    ArrowLeftRight,
    Code2,
    Compass,
    Database,
    Fingerprint,
    KeyRound,
    Layers,
    Lock,
    Paintbrush,
    Server,
    ShieldCheck,
    Ship,
    Sparkles,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { Reveal } from '@/components/landing/reveal';
import {
    DockerLogo,
    InertiaLogo,
    LaravelLogo,
    PestLogo,
    PhpLogo,
    PostgresLogo,
    RadixLogo,
    ReactLogo,
    ShadcnLogo,
    SqliteLogo,
    TailwindLogo,
    TypeScriptLogo,
    ViteLogo,
} from '@/components/landing/tech-logos';

type TechItem = {
    name: string;
    detail: string;
    icon: ComponentType<{ className?: string }>;
};

type TechCategory = {
    category: string;
    items: TechItem[];
};

const TECH_STACK: TechCategory[] = [
    {
        category: 'Frontend',
        items: [
            { name: 'React 19', detail: 'Component UI', icon: ReactLogo },
            {
                name: 'TypeScript',
                detail: 'Static typing',
                icon: TypeScriptLogo,
            },
            {
                name: 'Inertia.js v3',
                detail: 'SPA bridge',
                icon: InertiaLogo,
            },
            { name: 'Vite+', detail: 'Asset bundling', icon: ViteLogo },
        ],
    },
    {
        category: 'Backend',
        items: [
            {
                name: 'Laravel 13',
                detail: 'Web framework',
                icon: LaravelLogo,
            },
            { name: 'PHP 8.3+', detail: 'Server runtime', icon: PhpLogo },
            {
                name: 'Laravel Wayfinder',
                detail: 'Typed routes',
                icon: Compass,
            },
        ],
    },
    {
        category: 'Database',
        items: [
            {
                name: 'PostgreSQL 16',
                detail: 'Primary RDBMS',
                icon: PostgresLogo,
            },
            {
                name: 'SQLite',
                detail: 'Local & test DB',
                icon: SqliteLogo,
            },
        ],
    },
    {
        category: 'Authentication',
        items: [
            {
                name: 'Laravel Fortify',
                detail: 'Session auth',
                icon: Lock,
            },
            {
                name: 'Passkeys',
                detail: 'WebAuthn login',
                icon: Fingerprint,
            },
            {
                name: 'Two-Factor Auth',
                detail: 'TOTP security',
                icon: KeyRound,
            },
        ],
    },
    {
        category: 'Styling / UI',
        items: [
            {
                name: 'Tailwind CSS v4',
                detail: 'Utility styles',
                icon: TailwindLogo,
            },
            {
                name: 'Radix UI',
                detail: 'Accessible primitives',
                icon: RadixLogo,
            },
            {
                name: 'shadcn/ui',
                detail: 'UI components',
                icon: ShadcnLogo,
            },
            {
                name: 'Lucide Icons',
                detail: 'Vector iconography',
                icon: Sparkles,
            },
        ],
    },
    {
        category: 'Deployment / Infrastructure',
        items: [
            {
                name: 'Docker Compose',
                detail: 'Container services',
                icon: DockerLogo,
            },
            {
                name: 'Laravel Sail',
                detail: 'Container workflow',
                icon: Ship,
            },
        ],
    },
    {
        category: 'Development Tools',
        items: [
            { name: 'Pest v5', detail: 'Automated tests', icon: PestLogo },
            {
                name: 'PHPStan / Larastan',
                detail: 'Static analysis',
                icon: Code2,
            },
            {
                name: 'Laravel Pint',
                detail: 'Code formatting',
                icon: Paintbrush,
            },
        ],
    },
];

const ARCHITECTURE_NODES = [
    {
        step: 'Client Layer',
        title: 'React 19 + TypeScript',
        detail: 'Tailwind CSS v4 & Radix UI components rendered via Vite+.',
        icon: Layers,
    },
    {
        step: 'Application Bridge',
        title: 'Inertia.js v3 + Wayfinder',
        detail: 'Server-driven routing with typed endpoints and zero separate REST glue.',
        icon: ArrowLeftRight,
    },
    {
        step: 'Server & Auth',
        title: 'Laravel 13 + Fortify',
        detail: 'Role-based policies, circulation services, 2FA, and Passkeys.',
        icon: ShieldCheck,
    },
    {
        step: 'Persistence',
        title: 'PostgreSQL / SQLite',
        detail: 'Transactional storage for books, copies, requests, and loans.',
        icon: Database,
    },
] as const;

export function LandingTechStack() {
    return (
        <section
            id="technology"
            className="border-y border-slate-200/80 bg-[#F7F9FC] py-20 sm:py-28 dark:border-slate-800/80 dark:bg-[#0E1526]"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <Reveal className="mx-auto max-w-2xl text-center">
                    <p className="text-sm font-medium text-[#117332] dark:text-emerald-400">
                        Technology stack
                    </p>
                    <h2 className="mt-3 text-3xl font-medium tracking-[-0.03em] text-[#0B1020] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12] dark:text-white">
                        Built with modern technology.
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
                        Behind the platform is a carefully selected set of
                        technologies that support a responsive, reliable, and
                        maintainable digital library experience.
                    </p>
                </Reveal>

                {/* Categorized Technology Grid */}
                <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {TECH_STACK.map((group, idx) => (
                        <Reveal
                            key={group.category}
                            delay={idx * 45}
                            className={
                                group.category === 'Development Tools'
                                    ? 'md:col-span-2 lg:col-span-3'
                                    : undefined
                            }
                        >
                            <div className="flex h-full flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-[#11192E]">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                                    <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        {group.category}
                                    </h3>
                                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                                        {group.items.length}{' '}
                                        {group.items.length === 1
                                            ? 'tool'
                                            : 'tools'}
                                    </span>
                                </div>

                                <ul
                                    className={
                                        group.category === 'Development Tools'
                                            ? 'mt-4 grid gap-2.5 sm:grid-cols-3'
                                            : 'mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2'
                                    }
                                >
                                    {group.items.map((item) => (
                                        <li
                                            key={item.name}
                                            className="flex items-center gap-3 rounded-xl border border-slate-200/70 bg-[#F7F9FC]/70 px-3 py-2.5 transition-colors hover:border-[#117332]/35 hover:bg-white dark:border-slate-800/80 dark:bg-[#0D1426] dark:hover:border-emerald-500/35 dark:hover:bg-[#141E36]"
                                        >
                                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#117332] ring-1 ring-slate-200/80 dark:bg-[#11192E] dark:text-emerald-400 dark:ring-slate-700/80">
                                                <item.icon className="size-4.5" />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-semibold text-[#0B1020] dark:text-white">
                                                    {item.name}
                                                </p>
                                                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                                    {item.detail}
                                                </p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </Reveal>
                    ))}
                </div>

                {/* Subtle Architectural Overview */}
                <Reveal delay={140} className="mt-8">
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-7 dark:border-slate-800 dark:bg-[#11192E]">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                            <div className="flex items-center gap-2.5">
                                <span className="flex size-8 items-center justify-center rounded-lg bg-[#117332]/10 text-[#117332] dark:bg-emerald-500/15 dark:text-emerald-400">
                                    <Server
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </span>
                                <div>
                                    <h3 className="text-sm font-semibold text-[#0B1020] dark:text-white">
                                        Architecture Overview
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        How the interface, server, security
                                        layer, and database work together
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {ARCHITECTURE_NODES.map((node, index) => (
                                <div
                                    key={node.title}
                                    className="relative rounded-xl border border-slate-200/80 bg-[#F7F9FC] p-4 dark:border-slate-800 dark:bg-[#0D1426]"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium text-[#117332] dark:text-emerald-400">
                                            {index + 1} &middot; {node.step}
                                        </span>
                                        <node.icon
                                            className="size-4 text-slate-400 dark:text-slate-500"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <p className="mt-2.5 text-sm font-semibold text-[#0B1020] dark:text-white">
                                        {node.title}
                                    </p>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                        {node.detail}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </Reveal>
            </div>
        </section>
    );
}
