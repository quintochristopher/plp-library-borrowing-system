import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AccountStatusActionDialog from '@/components/accounts/account-status-action-dialog';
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
import type {
    AccountListItem,
    AccountRole,
    AccountStatus,
    PaginatedAccounts,
} from '@/types/account';

type AccountIndexProps = {
    accounts: PaginatedAccounts;
    filters: {
        search?: string;
        role?: AccountRole | 'all';
        status?: AccountStatus | 'all';
    };
    // The server decides which account actions this administrator may perform.
    capabilities: {
        canUpdate: boolean;
        canChangeStatus: boolean;
    };
    statusActionUrl: string;
    errorMessage?: string;
};

export default function AccountIndex({
    accounts,
    filters,
    capabilities,
    statusActionUrl,
    errorMessage,
}: AccountIndexProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [role, setRole] = useState(filters.role ?? 'all');
    const [status, setStatus] = useState(filters.status ?? 'all');
    const [loading, setLoading] = useState(false);
    const [selectedAccount, setSelectedAccount] =
        useState<AccountListItem | null>(null);

    function submitFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get(
            '/admin/accounts',
            { search, role, status },
            {
                preserveState: true,
                replace: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
            },
        );
    }

    function openStatusDialog(account: AccountListItem) {
        setSelectedAccount(account);
    }

    return (
        <>
            <Head title="Accounts" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold">Accounts</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Search and manage library accounts.
                    </p>
                </div>

                {errorMessage && (
                    <p role="alert" className="text-sm text-destructive">
                        {errorMessage}
                    </p>
                )}

                <form
                    onSubmit={submitFilters}
                    className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                    <FormField id="account-search" label="Search accounts">
                        {(attributes) => (
                            <Input
                                {...attributes}
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.currentTarget.value)
                                }
                                placeholder="Name or email"
                                type="search"
                            />
                        )}
                    </FormField>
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
                                setRole(
                                    value === 'administrator' ||
                                        value === 'borrower'
                                        ? value
                                        : 'all',
                                )
                            }
                        >
                            <SelectTrigger
                                id="account-role-filter"
                                className="w-full"
                            >
                                <SelectValue placeholder="All roles" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All roles</SelectItem>
                                <SelectItem value="administrator">
                                    Administrator
                                </SelectItem>
                                <SelectItem value="borrower">
                                    Student / Borrower
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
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
                                setStatus(
                                    value === 'active' || value === 'inactive'
                                        ? value
                                        : 'all',
                                )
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
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">
                                    Inactive
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-end gap-2">
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Loading…' : 'Apply filters'}
                        </Button>
                        <Button asChild type="button" variant="outline">
                            <Link href="/admin/accounts">Clear</Link>
                        </Button>
                    </div>
                </form>

                {loading ? (
                    <p role="status" className="py-8 text-center text-sm">
                        Loading accounts…
                    </p>
                ) : accounts.data.length === 0 ? (
                    <p className="rounded-lg border py-10 text-center text-sm text-muted-foreground">
                        No accounts match these filters.
                    </p>
                ) : (
                    <AccountTable
                        accounts={accounts.data}
                        capabilities={capabilities}
                        onStatusAction={openStatusDialog}
                    />
                )}

                {accounts.last_page > 1 && (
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

            {selectedAccount && (
                <AccountStatusActionDialog
                    account={selectedAccount}
                    actionUrl={statusActionUrl.replace(
                        ':account',
                        String(selectedAccount.id),
                    )}
                    open
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedAccount(null);
                        }
                    }}
                />
            )}
        </>
    );
}
