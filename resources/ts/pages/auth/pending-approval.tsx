import { Head, Link } from '@inertiajs/react';
import { BookOpenCheck, Clock, ShieldCheck, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { home, login } from '@/routes';

export default function PendingApproval() {
    return (
        <>
            <Head title="Approval Pending" />

            <div className="flex flex-col gap-4">
                <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
                    <div className="flex flex-col items-center gap-2.5 text-center">
                        <div className="flex size-10 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:bg-amber-400/15 dark:text-amber-400">
                            <Clock className="size-5" aria-hidden="true" />
                        </div>

                        <Badge
                            variant="outline"
                            className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300"
                        >
                            Pending Library Approval
                        </Badge>

                        <p className="text-sm leading-snug text-muted-foreground">
                            Thank you for registering. Your account is under
                            review and must be approved by library staff before
                            you can sign in.
                        </p>
                    </div>

                    <Separator className="my-4" />

                    <div className="space-y-3">
                        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                            What happens next
                        </p>

                        <ol className="space-y-2.5 text-sm">
                            <li className="flex items-start gap-3">
                                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                    <ShieldCheck
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">
                                        Staff Verification
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Library staff verify your Student ID and
                                        registration details.
                                    </p>
                                </div>
                            </li>

                            <li className="flex items-start gap-3">
                                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                    <UserCheck
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">
                                        Account Activation
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Once verified, your borrower account is
                                        activated for portal access.
                                    </p>
                                </div>
                            </li>

                            <li className="flex items-start gap-3">
                                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                    <BookOpenCheck
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">
                                        Sign In &amp; Borrow
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Sign in to browse the catalog, request
                                        books, and access digital titles.
                                    </p>
                                </div>
                            </li>
                        </ol>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <Button asChild variant="outline" className="h-11 w-full">
                        <Link href={home()}>Back to Home</Link>
                    </Button>

                    <Button asChild className="h-11 w-full">
                        <Link href={login()}>Go to Log in</Link>
                    </Button>
                </div>

                <p className="text-center text-xs text-muted-foreground">
                    Need help with your registration? Please visit or contact
                    the PLP Library desk.
                </p>
            </div>
        </>
    );
}

PendingApproval.layout = {
    title: 'Account Approval Pending',
    description: 'Your registration has been submitted for review',
    mediaPosition: 'right' as const,
};
