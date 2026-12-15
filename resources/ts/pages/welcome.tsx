import { Head, usePage } from '@inertiajs/react';
import { LandingAbout } from '@/components/landing/landing-about';
import { LandingCta } from '@/components/landing/landing-cta';
import { LandingFaq } from '@/components/landing/landing-faq';
import { LandingFeatures } from '@/components/landing/landing-features';
import { LandingFooter } from '@/components/landing/landing-footer';
import { LandingHero } from '@/components/landing/landing-hero';
import { LandingHowItWorks } from '@/components/landing/landing-how-it-works';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LandingPlatformIntro } from '@/components/landing/landing-platform-intro';
import { LandingTechStack } from '@/components/landing/landing-tech-stack';

export default function Welcome() {
    const { auth } = usePage().props;
    const isAuthenticated = Boolean(auth?.user);

    return (
        <>
            <Head title="PLP Library">
                <meta
                    name="description"
                    content="Discover books, explore library resources, and manage your borrowing activities through the digital library platform of Pamantasan ng Lungsod ng Pasig."
                />
            </Head>

            <div className="min-h-screen bg-white text-[#0B1020] selection:bg-[#117332]/15 selection:text-[#117332] dark:bg-[#0B1020] dark:text-white dark:selection:bg-emerald-500/25 dark:selection:text-emerald-200">
                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-[#117332] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none"
                >
                    Skip to main content
                </a>

                <LandingNavbar isAuthenticated={isAuthenticated} />

                <main id="main-content">
                    <LandingHero isAuthenticated={isAuthenticated} />
                    <LandingPlatformIntro />
                    <LandingFeatures />
                    <LandingHowItWorks isAuthenticated={isAuthenticated} />
                    <LandingAbout />
                    <LandingTechStack />
                    <LandingFaq />
                    <LandingCta isAuthenticated={isAuthenticated} />
                </main>

                <LandingFooter isAuthenticated={isAuthenticated} />
            </div>
        </>
    );
}
