import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { Reveal } from '@/components/landing/reveal';
import { dashboard, login, register } from '@/routes';

type LandingCtaProps = {
    isAuthenticated: boolean;
};

export function LandingCta({ isAuthenticated }: LandingCtaProps) {
    return (
        <section className="bg-white pt-6 pb-16 sm:pt-8 sm:pb-20 dark:bg-[#0B1020]">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <Reveal>
                    <div className="relative overflow-hidden rounded-2xl border border-[#117332]/20 bg-gradient-to-br from-[#0e5a28] via-[#117332] to-[#0b441e] px-6 py-10 text-center text-white shadow-[0_20px_56px_-24px_rgba(17,115,50,0.45)] sm:px-10 sm:py-12 dark:border-emerald-500/20">
                        {/* Subtle radial highlight */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_0%,rgba(255,255,255,0.14),transparent_70%)]"
                        />

                        <div className="relative mx-auto max-w-xl">
                            <h2 className="text-2xl font-medium tracking-[-0.03em] text-white sm:text-3xl lg:text-[2.25rem] lg:leading-[1.15]">
                                Your next discovery starts here.
                            </h2>
                            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-emerald-50/90 sm:text-base">
                                Explore the resources available through PLP
                                Library and make your library experience more
                                convenient.
                            </p>

                            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                                <Link
                                    href={
                                        isAuthenticated ? '/books' : register()
                                    }
                                    className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-[#0d5424] shadow-sm transition-all hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#117332] focus-visible:outline-none sm:w-auto"
                                >
                                    Explore the Library
                                    <ArrowRight
                                        className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                                        aria-hidden="true"
                                    />
                                </Link>

                                <Link
                                    href={
                                        isAuthenticated ? dashboard() : login()
                                    }
                                    className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-xs transition-all hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#117332] focus-visible:outline-none sm:w-auto"
                                >
                                    {isAuthenticated
                                        ? 'Open PLBS Dashboard'
                                        : 'Sign in to PLBS'}
                                </Link>
                            </div>
                        </div>
                    </div>
                </Reveal>
            </div>
        </section>
    );
}
