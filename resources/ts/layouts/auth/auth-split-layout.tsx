import { Link, usePage } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({
    children,
    title,
    description,
    mediaPosition = 'left',
}: AuthLayoutProps) {
    const { component } = usePage();
    const isMediaRight = mediaPosition === 'right';
    const isLoginOrRegister =
        component === 'auth/login' || component === 'auth/register';

    return (
        <div className="relative grid min-h-dvh w-full flex-col items-center justify-center overflow-x-clip px-4 py-6 sm:px-6 lg:max-w-none lg:grid-cols-2 lg:px-0 lg:py-0">
            <div
                className={cn(
                    'relative z-20 hidden h-full min-h-dvh flex-col justify-between overflow-hidden bg-cover bg-center p-10 text-white motion-reduce:transition-none lg:flex lg:transition-transform lg:duration-700 lg:ease-[cubic-bezier(0.22,1,0.36,1)] lg:will-change-transform',
                    isMediaRight ? 'lg:translate-x-full' : 'lg:translate-x-0',
                )}
                style={{ backgroundImage: "url('/assets/plp-library.png')" }}
            >
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/20" />
                <Link
                    href={home()}
                    className="relative z-20 flex w-fit items-center"
                >
                    <img
                        src="/assets/plp-seal.png"
                        alt="Pamantasan ng Lungsod ng Pasig seal"
                        className="size-14 object-contain drop-shadow-md"
                    />
                </Link>
                <div className="relative z-20 mt-auto max-w-md space-y-3">
                    <p className="text-sm font-medium tracking-wide uppercase opacity-90">
                        Pamantasan ng Lungsod ng Pasig
                    </p>
                    <h2 className="text-3xl font-semibold tracking-tight">
                        Library Borrowing &amp; Account Portal
                    </h2>
                    <p className="text-sm leading-relaxed opacity-90">
                        Sign in to manage your library account, browse available
                        titles, and track borrowing activity.
                    </p>
                </div>
            </div>
            <div
                className={cn(
                    'relative z-10 flex w-full items-center justify-center motion-reduce:transition-none lg:px-8 lg:py-4 lg:transition-transform lg:duration-700 lg:ease-[cubic-bezier(0.22,1,0.36,1)] lg:will-change-transform',
                    isMediaRight ? 'lg:-translate-x-full' : 'lg:translate-x-0',
                )}
            >
                <div className="mx-auto flex w-full max-w-[440px] flex-col justify-center space-y-5">
                    <Link
                        href={home()}
                        className="relative z-20 flex items-center justify-center lg:hidden"
                    >
                        <img
                            src="/assets/plp-seal.png"
                            alt="Pamantasan ng Lungsod ng Pasig seal"
                            className="size-12 object-contain"
                        />
                    </Link>
                    <div
                        key={component}
                        className={cn(
                            'animate-in space-y-5 fade-in motion-reduce:animate-none',
                            isLoginOrRegister
                                ? 'duration-400 ease-out lg:slide-in-from-bottom-4'
                                : 'duration-300',
                        )}
                    >
                        <div className="flex flex-col items-start gap-1.5 text-left sm:items-center sm:text-center">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {title}
                            </h1>
                            <p className="text-sm text-balance text-muted-foreground">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
