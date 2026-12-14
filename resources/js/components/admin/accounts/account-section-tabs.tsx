import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';

type AccountSectionTabsProps = {
    active: 'accounts' | 'requests';
    indexUrl: string;
    requestsUrl: string;
    pendingRequestCount: number;
};

export default function AccountSectionTabs({
    active,
    indexUrl,
    requestsUrl,
    pendingRequestCount,
}: AccountSectionTabsProps) {
    return (
        <nav
            aria-label="Account management sections"
            className="flex gap-2 border-b pb-3"
        >
            <Button
                asChild
                variant={active === 'accounts' ? 'default' : 'outline'}
            >
                <Link
                    href={indexUrl}
                    aria-current={active === 'accounts' ? 'page' : undefined}
                >
                    Accounts
                </Link>
            </Button>
            <Button
                asChild
                variant={active === 'requests' ? 'default' : 'outline'}
            >
                <Link
                    href={requestsUrl}
                    aria-current={active === 'requests' ? 'page' : undefined}
                >
                    Data change requests
                    {pendingRequestCount > 0 && (
                        <span className="rounded-full bg-background/20 px-2 py-0.5 text-xs">
                            {pendingRequestCount}
                        </span>
                    )}
                </Link>
            </Button>
        </nav>
    );
}
