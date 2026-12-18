import { Link } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Reveal } from '@/components/landing/reveal';
import { cn } from '@/lib/utils';
import { login, register } from '@/routes';
import { request as forgotPassword } from '@/routes/password';

type FaqItem = {
    id: string;
    question: string;
    answer: ReactNode;
};

const FAQ_ITEMS: FaqItem[] = [
    {
        id: 'who-can-use',
        question: 'Who can use PLP Library?',
        answer: (
            <>
                PLP Library is built for the Pamantasan ng Lungsod ng Pasig
                community. Students can register for borrower accounts using
                their 7-digit PLP Student ID, while librarians and
                administrators access dedicated workspaces for catalog,
                circulation, inventory, and account management.
            </>
        ),
    },
    {
        id: 'create-account',
        question: 'How do I create a borrower account?',
        answer: (
            <>
                Open the{' '}
                <Link
                    href={register()}
                    className="font-medium text-[#117332] underline underline-offset-2 hover:text-[#0d5d28] dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                    borrower registration page
                </Link>{' '}
                and provide your full name, email address, 7-digit Student ID
                (for example, <code>23-00789</code>), and a secure password.
                Newly created accounts start in pending status and become active
                once reviewed and approved by library staff or an administrator.
            </>
        ),
    },
    {
        id: 'browse-without-signin',
        question: 'Can I browse the catalog without signing in?',
        answer: (
            <>
                Currently, browsing the book catalog, viewing copy availability,
                downloading digital titles, and submitting borrowing requests
                require signing in with an active, approved PLBS account. You
                can{' '}
                <Link
                    href={login()}
                    className="font-medium text-[#117332] underline underline-offset-2 hover:text-[#0d5d28] dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                    sign in here
                </Link>{' '}
                or register for a borrower account to access the full catalog.
            </>
        ),
    },
    {
        id: 'request-physical-book',
        question: 'How do I request a physical book?',
        answer: (
            <>
                After signing in, search the Book Catalog and open the detail
                page of any title with available physical copies. Submit a
                borrowing request and wait for librarian review. Once approved,
                a specific copy is reserved for counter pickup (default 3-day
                pickup window). The library sets the return period, which is
                shown when the book is released. You can cancel pending or
                approved requests before pickup.
            </>
        ),
    },
    {
        id: 'track-borrowing',
        question: 'How can I track my borrowing activities?',
        answer: (
            <>
                Your Student Dashboard provides an immediate summary of
                currently borrowed titles, pending requests, copies ready for
                pickup, and upcoming or overdue due dates. You can also view
                detailed request statuses under{' '}
                <strong className="font-medium text-[#0B1020] dark:text-white">
                    My Borrowing Requests
                </strong>{' '}
                and review active and returned loans under{' '}
                <strong className="font-medium text-[#0B1020] dark:text-white">
                    My Borrowing History
                </strong>
                .
            </>
        ),
    },
    {
        id: 'account-issue',
        question: 'What should I do if I encounter an account issue?',
        answer: (
            <>
                If you cannot remember your password, use the{' '}
                <Link
                    href={forgotPassword()}
                    className="font-medium text-[#117332] underline underline-offset-2 hover:text-[#0d5d28] dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                    password reset page
                </Link>{' '}
                to recover access. If your registration is still pending
                approval, was rejected, or your account has been deactivated,
                please coordinate directly with the PLP library staff or library
                administrator for assistance.
            </>
        ),
    },
];

export function LandingFaq() {
    const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

    const toggle = (id: string) => {
        setOpenId((current) => (current === id ? null : id));
    };

    return (
        <section
            id="faq"
            className="bg-white pt-20 pb-10 sm:pt-24 sm:pb-12 dark:bg-[#0B1020]"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-3xl">
                    <Reveal className="text-center">
                        <p className="text-sm font-medium text-[#117332] dark:text-emerald-400">
                            Questions &amp; answers
                        </p>
                        <h2 className="mt-3 text-3xl font-medium tracking-[-0.03em] text-[#0B1020] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12] dark:text-white">
                            Frequently asked questions.
                        </h2>
                        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
                            Everything you need to know about borrower accounts,
                            catalog access, and physical book requests.
                        </p>
                    </Reveal>

                    <Reveal delay={80} className="mt-12">
                        <div className="divide-y divide-slate-200/80 rounded-2xl border border-slate-200/90 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0F1629]">
                            {FAQ_ITEMS.map((item) => {
                                const isOpen = openId === item.id;
                                const triggerId = `faq-trigger-${item.id}`;
                                const panelId = `faq-panel-${item.id}`;

                                return (
                                    <div key={item.id}>
                                        <h3>
                                            <button
                                                type="button"
                                                id={triggerId}
                                                aria-expanded={isOpen}
                                                aria-controls={panelId}
                                                onClick={() => toggle(item.id)}
                                                className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-sm font-semibold text-[#0B1020] transition-colors hover:text-[#117332] focus-visible:ring-2 focus-visible:ring-[#117332] focus-visible:outline-none focus-visible:ring-inset sm:px-6 sm:text-[15px] dark:text-white dark:hover:text-emerald-400"
                                            >
                                                <span>{item.question}</span>
                                                <ChevronDown
                                                    aria-hidden="true"
                                                    className={cn(
                                                        'size-4.5 shrink-0 text-slate-400 transition-transform duration-200 motion-reduce:transition-none',
                                                        isOpen &&
                                                            'rotate-180 text-[#117332] dark:text-emerald-400',
                                                    )}
                                                />
                                            </button>
                                        </h3>

                                        <div
                                            id={panelId}
                                            role="region"
                                            aria-labelledby={triggerId}
                                            className={cn(
                                                'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
                                                isOpen
                                                    ? 'grid-rows-[1fr]'
                                                    : 'grid-rows-[0fr]',
                                            )}
                                        >
                                            <div className="overflow-hidden">
                                                <div className="px-5 pb-5 text-sm leading-relaxed text-slate-600 sm:px-6 dark:text-slate-400">
                                                    {item.answer}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Reveal>
                </div>
            </div>
        </section>
    );
}
