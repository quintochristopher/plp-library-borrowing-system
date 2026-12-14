import { Form, Head, Link } from '@inertiajs/react';
import AccountSectionTabs from '@/components/admin/accounts/account-section-tabs';
import FormErrorSummary from '@/components/forms/form-error-summary';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { AccountPaginationLink } from '@/types/account';

type ProfileChange = {
    field: string;
    current: string | null;
    requested: string;
};

type ProfileChangeRequest = {
    id: number;
    user: {
        name: string;
        email: string;
        student_id: string | null;
        role: string | null;
    };
    changes: ProfileChange[];
    reason: string | null;
    created_at: string | null;
    canReview: boolean;
    reviewUrl: string;
};

type PaginatedRequests = {
    data: ProfileChangeRequest[];
    current_page: number;
    last_page: number;
    links: AccountPaginationLink[];
    total: number;
};

type RequestsPageProps = {
    requests: PaginatedRequests;
    indexUrl: string;
    requestsUrl: string;
    pendingCount: number;
};

export default function ProfileChangeRequests({
    requests,
    indexUrl,
    requestsUrl,
    pendingCount,
}: RequestsPageProps) {
    return (
        <>
            <Head title="Data change requests" />
            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6">
                <div>
                    <h1 className="text-2xl font-semibold">
                        Data change requests
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Review profile changes before they are applied to an
                        account.
                    </p>
                </div>

                <AccountSectionTabs
                    active="requests"
                    indexUrl={indexUrl}
                    requestsUrl={requestsUrl}
                    pendingRequestCount={pendingCount}
                />

                {requests.data.length === 0 ? (
                    <p className="rounded-lg border py-10 text-center text-sm text-muted-foreground">
                        There are no pending data change requests.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {requests.data.map((profileRequest) => (
                            <Card key={profileRequest.id}>
                                <CardHeader>
                                    <CardTitle>
                                        {profileRequest.user.name}
                                    </CardTitle>
                                    <CardDescription>
                                        {profileRequest.user.email}
                                        {profileRequest.user.student_id
                                            ? ` · Student ID ${profileRequest.user.student_id}`
                                            : ''}
                                        {profileRequest.user.role
                                            ? ` · ${profileRequest.user.role}`
                                            : ''}
                                    </CardDescription>
                                    {profileRequest.created_at && (
                                        <p className="text-xs text-muted-foreground">
                                            Submitted{' '}
                                            <time
                                                dateTime={
                                                    profileRequest.created_at
                                                }
                                            >
                                                {new Date(
                                                    profileRequest.created_at,
                                                ).toLocaleString()}
                                            </time>
                                        </p>
                                    )}
                                </CardHeader>
                                <CardContent className="space-y-5">
                                    <div className="overflow-x-auto rounded-md border">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-muted/50">
                                                <tr>
                                                    <th className="px-4 py-2 font-medium">
                                                        Field
                                                    </th>
                                                    <th className="px-4 py-2 font-medium">
                                                        Current
                                                    </th>
                                                    <th className="px-4 py-2 font-medium">
                                                        Requested
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {profileRequest.changes.map(
                                                    (change) => (
                                                        <tr
                                                            key={change.field}
                                                            className="border-t"
                                                        >
                                                            <th className="px-4 py-3 font-medium">
                                                                {change.field}
                                                            </th>
                                                            <td className="px-4 py-3">
                                                                {change.current ??
                                                                    '—'}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                {
                                                                    change.requested
                                                                }
                                                            </td>
                                                        </tr>
                                                    ),
                                                )}
                                            </tbody>
                                        </table>
                                    </div>

                                    {profileRequest.reason && (
                                        <p className="text-sm">
                                            <span className="font-medium">
                                                Request reason:
                                            </span>{' '}
                                            {profileRequest.reason}
                                        </p>
                                    )}

                                    {profileRequest.canReview ? (
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                                            <Form
                                                action={
                                                    profileRequest.reviewUrl
                                                }
                                                method="patch"
                                                className="space-y-2"
                                            >
                                                {({ processing, errors }) => (
                                                    <>
                                                        <input
                                                            type="hidden"
                                                            name="status"
                                                            value="approved"
                                                        />
                                                        <FormErrorSummary
                                                            errors={errors}
                                                            title="Unable to approve this request."
                                                        />
                                                        <Button
                                                            type="submit"
                                                            disabled={
                                                                processing
                                                            }
                                                        >
                                                            {processing
                                                                ? 'Approving…'
                                                                : 'Approve changes'}
                                                        </Button>
                                                    </>
                                                )}
                                            </Form>

                                            <Form
                                                action={
                                                    profileRequest.reviewUrl
                                                }
                                                method="patch"
                                                className="flex flex-1 flex-col gap-2 sm:max-w-xl sm:flex-row sm:items-end"
                                            >
                                                {({ processing, errors }) => (
                                                    <>
                                                        <input
                                                            type="hidden"
                                                            name="status"
                                                            value="rejected"
                                                        />
                                                        <div className="grid flex-1 gap-1">
                                                            <label
                                                                htmlFor={`rejection-reason-${profileRequest.id}`}
                                                                className="text-sm font-medium"
                                                            >
                                                                Reason for
                                                                rejection
                                                            </label>
                                                            <textarea
                                                                id={`rejection-reason-${profileRequest.id}`}
                                                                name="rejection_reason"
                                                                required
                                                                maxLength={255}
                                                                className="min-h-10 rounded-md border bg-background px-3 py-2 text-sm"
                                                            />
                                                            {errors.rejection_reason && (
                                                                <p
                                                                    role="alert"
                                                                    className="text-sm text-destructive"
                                                                >
                                                                    {
                                                                        errors.rejection_reason
                                                                    }
                                                                </p>
                                                            )}
                                                            {errors.status && (
                                                                <p
                                                                    role="alert"
                                                                    className="text-sm text-destructive"
                                                                >
                                                                    {
                                                                        errors.status
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                        <Button
                                                            type="submit"
                                                            variant="outline"
                                                            disabled={
                                                                processing
                                                            }
                                                        >
                                                            {processing
                                                                ? 'Rejecting…'
                                                                : 'Reject'}
                                                        </Button>
                                                    </>
                                                )}
                                            </Form>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            Another administrator must review
                                            your profile change request.
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {requests.last_page > 1 && (
                    <nav
                        aria-label="Data change request pages"
                        className="flex flex-wrap items-center justify-between gap-3"
                    >
                        <p className="text-sm text-muted-foreground">
                            Page {requests.current_page} of {requests.last_page}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {requests.links.map((link, index) => (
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
        </>
    );
}
