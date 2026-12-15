import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import AccountStatusActionDialog from '@/components/accounts/account-status-action-dialog';
import AccountEditDialog from '@/components/admin/accounts/account-edit-dialog';
import AccountDetailsDialog from '@/components/admin/accounts/account-details-dialog';
import AccountSectionTabs from '@/components/admin/accounts/account-section-tabs';
import AccountTable from '@/components/admin/accounts/account-table';
import FormField from '@/components/forms/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    accountRoleLabels,
    accountStatusLabels,
    type AccountListItem,
    type AccountRole,
    type AccountStatus,
    type PaginatedAccounts,
} from '@/types/account';

const SEARCH_DEBOUNCE_MS = 300;

type AccountFilters = {
    search?: string;
    role?: AccountRole | 'all';
    status?: AccountStatus | 'all';
};

type AccountIndexProps = {
    accounts: PaginatedAccounts;
    filters: AccountFilters;
    indexUrl: string;
    borrowersOnly: boolean;
    requestsUrl: string | null;
    pendingRequestCount: number;
    errorMessage?: string;
};

export default function AccountIndex({
    accounts,
    filters,
    indexUrl,
    borrowersOnly,
    requestsUrl,
    pendingRequestCount,
    errorMessage,
}: AccountIndexProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [role, setRole] = useState(filters.role ?? 'all');
    const [status, setStatus] = useState(filters.status ?? 'all');
    const [loading, setLoading] = useState(false);
    const [selectedAccount, setSelectedAccount] =
        useState<AccountListItem | null>(null);
    const [editingAccount, setEditingAccount] =
        useState<AccountListItem | null>(null);
    const [viewingAccount, setViewingAccount] =
        useState<AccountListItem | null>(null);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
        undefined,
    );
    const cancelRequest = useRef<(() => void) | null>(null);

    useEffect(() => {
        function cancelPendingFilters() {
            clearTimeout(searchTimer.current);
            cancelRequest.current?.();
        }

        const indexPath = new URL(indexUrl, window.location.href).pathname;
        const stopListening = router.on('before', ({ detail: { visit } }) => {
            if (!visit.prefetch && visit.url.pathname !== indexPath) {
                cancelPendingFilters();
                setLoading(false);
            }
        });
        window.addEventListener('popstate', cancelPendingFilters);

        return () => {
            stopListening();
            window.removeEventListener('popstate', cancelPendingFilters);
            cancelPendingFilters();
        };
    }, [indexUrl]);

    function requestFilters({ search, role, status }: AccountFilters) {
        clearTimeout(searchTimer.current);
        router.get(
            indexUrl,
            { search, status, ...(!borrowersOnly && { role }) },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['accounts', 'filters'],
                onCancelToken: (token) => {
                    cancelRequest.current = token.cancel;
                },
                onStart: () => setLoading(true),
                onFinish: () => {
                    cancelRequest.current = null;
                    setLoading(false);
                },
            },
        );
    }

    function submitFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        requestFilters({ search, role, status });
    }

    function changeSearch(nextSearch: string) {
        setSearch(nextSearch);
        clearTimeout(searchTimer.current);
        cancelRequest.current?.();
        setLoading(true);
        searchTimer.current = setTimeout(() => {
            requestFilters({ search: nextSearch, role, status });
        }, SEARCH_DEBOUNCE_MS);
    }

    function changeRole(nextRole: AccountRole | 'all') {
        setRole(nextRole);
        requestFilters({ search, role: nextRole, status });
    }

    function changeStatus(nextStatus: AccountStatus | 'all') {
        setStatus(nextStatus);
        requestFilters({ search, role, status: nextStatus });
    }

    function clearFilters() {
        setSearch('');
        setRole('all');
        setStatus('all');
        requestFilters({});
    }

    function openStatusDialog(account: AccountListItem) {
        setSelectedAccount(account);
    }

    return (
        <>
            <Head title={borrowersOnly ? 'Borrowers' : 'Accounts'} />
            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6">
                {requestsUrl && (
                    <AccountSectionTabs
                        active="accounts"
                        indexUrl={indexUrl}
                        requestsUrl={requestsUrl}
                        pendingRequestCount={pendingRequestCount}
                    />
                )}

                {errorMessage && (
                    <p role="alert" className="text-sm text-destructive">
                        {errorMessage}
                    </p>
                )}

                <form
                    onSubmit={submitFilters}
                    className={
                        borrowersOnly
                            ? 'grid gap-4 rounded-lg border p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]'
                            : 'grid gap-4 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]'
                    }
                >
                    <FormField id="account-search" label="Search accounts">
                        {(attributes) => (
                            <Input
                                {...attributes}
                                value={search}
                                onChange={(event) =>
                                    changeSearch(event.currentTarget.value)
                                }
                                placeholder="Name or email"
                                type="search"
                            />
                        )}
                    </FormField>
                    {!borrowersOnly && (
                        <div className="grid gap-2">
                            <label
                                htmlFor="account-role-filter"
                                className="text-sm font-medium"
                            >
                                Role
                            </label>
                            <Select
                                value={role}
                                onValueChange={(value) =>
                                    changeRole(value as AccountRole | 'all')
                                }
                            >
                                <SelectTrigger
                                    id="account-role-filter"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="All roles" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All roles
                                    </SelectItem>
                                    {Object.entries(accountRoleLabels).map(
                                        ([value, label]) => (
                                            <SelectItem
                                                key={value}
                                                value={value}
                                            >
                                                {label}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    <div className="grid gap-2">
                        <label
                            htmlFor="account-status-filter"
                            className="text-sm font-medium"
                        >
                            Status
                        </label>
                        <Select
                            value={status}
                            onValueChange={(value) =>
                                changeStatus(value as AccountStatus | 'all')
                            }
                        >
                            <SelectTrigger
                                id="account-status-filter"
                                className="w-full"
                            >
                                <SelectValue placeholder="All statuses" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    All statuses
                                </SelectItem>
                                {Object.entries(accountStatusLabels).map(
                                    ([value, label]) => (
                                        <SelectItem key={value} value={value}>
                                            {label}
                                        </SelectItem>
                                    ),
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={clearFilters}
                        >
                            Clear
                        </Button>
                    </div>
                </form>

                {loading && (
                    <p role="status" className="sr-only">
                        Loading accounts…
                    </p>
                )}
                <div aria-busy={loading}>
                    {accounts.data.length === 0 ? (
                        <p className="rounded-lg border py-10 text-center text-sm text-muted-foreground">
                            No accounts match these filters.
                        </p>
                    ) : (
                        <AccountTable
                            accounts={accounts.data}
                            onViewAction={setViewingAccount}
                            onStatusAction={openStatusDialog}
                            onEditAction={setEditingAccount}
                        />
                    )}
                </div>

                {accounts.last_page > 1 && !loading && (
                    <nav
                        aria-label="Account pages"
                        className="flex flex-wrap items-center justify-between gap-3"
                    >
                        <p className="text-sm text-muted-foreground">
                            Page {accounts.current_page} of {accounts.last_page}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {accounts.links.map((link, index) => (
                                <Button
                                    key={`${link.label}-${index}`}
                                    asChild={Boolean(link.url)}
                                    size="sm"
                                    variant={
                                        link.active ? 'default' : 'outline'
                                    }
                                    disabled={!link.url}
                                    aria-current={
                                        link.active ? 'page' : undefined
                                    }
                                >
                                    {link.url ? (
                                        <Link href={link.url}>
                                            {/* Laravel labels may contain markup; render them as text. */}
                                            {link.label
                                                .replace(/<[^>]*>/g, '')
                                                .replace(/&laquo;/g, '«')
                                                .replace(/&raquo;/g, '»')}
                                        </Link>
                                    ) : (
                                        link.label
                                            .replace(/<[^>]*>/g, '')
                                            .replace(/&laquo;/g, '«')
                                            .replace(/&raquo;/g, '»')
                                    )}
                                </Button>
                            ))}
                        </div>
                    </nav>
                )}
            </div>

            {selectedAccount?.statusUrl && (
                <AccountStatusActionDialog
                    account={selectedAccount}
                    actionUrl={selectedAccount.statusUrl}
                    open
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedAccount(null);
                        }
                    }}
                />
            )}

            {editingAccount && (
                <AccountEditDialog
                    account={editingAccount}
                    open
                    onOpenChange={(open) => {
                        if (!open) {
                            setEditingAccount(null);
                        }
                    }}
                />
            )}

            {viewingAccount && (
                <AccountDetailsDialog
                    account={viewingAccount}
                    open
                    onOpenChange={(open) => {
                        if (!open) {
                            setViewingAccount(null);
                        }
                    }}
                />
            )}
        </>
    );
}

AccountIndex.layout = ({ borrowersOnly }: AccountIndexProps) => ({
    headerHeading: {
        title: borrowersOnly ? 'Borrowers' : 'Accounts',
        description: borrowersOnly
            ? 'Search and manage borrower accounts.'
            : 'Search and manage library accounts.',
    },
});
