import { Form } from '@inertiajs/react';
import { useRef } from 'react';
import FormErrorSummary from '@/components/forms/form-error-summary';
import FormField from '@/components/forms/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { accountRoleLabels, type AccountDetail } from '@/types/account';

type AccountEditFormProps = {
    account: AccountDetail;
    actionUrl: string;
    onSuccess?: () => void;
    onCancel?: () => void;
};

// Status changes use a separate confirmation flow rather than this edit form.
const fieldLabels = {
    name: 'Name',
    email: 'Email address',
    role: 'Role',
};

export default function AccountEditForm({
    account,
    actionUrl,
    onSuccess,
    onCancel,
}: AccountEditFormProps) {
    const summaryRef = useRef<HTMLDivElement>(null);

    return (
        <Form
            action={actionUrl}
            method="put"
            onError={() => summaryRef.current?.focus()}
            onSuccess={onSuccess}
            className="space-y-6"
        >
            {({ processing, errors }) => (
                <>
                    <div
                        ref={summaryRef}
                        tabIndex={-1}
                        className="outline-none"
                    >
                        <FormErrorSummary
                            errors={errors}
                            labels={fieldLabels}
                            title="Unable to update this account."
                        />
                    </div>
                    <FormField id="name" label="Name" error={errors.name}>
                        {(attributes) => (
                            <Input
                                {...attributes}
                                name="name"
                                type="text"
                                defaultValue={account.name}
                                autoComplete="name"
                                required
                            />
                        )}
                    </FormField>
                    <FormField
                        id="email"
                        label="Email address"
                        error={errors.email}
                    >
                        {(attributes) => (
                            <Input
                                {...attributes}
                                name="email"
                                type="email"
                                defaultValue={account.email}
                                autoComplete="email"
                                required
                            />
                        )}
                    </FormField>
                    {account.canChangeRole ? (
                        <FormField id="role" label="Role" error={errors.role}>
                            {(attributes) => (
                                <select
                                    {...attributes}
                                    name="role"
                                    defaultValue={account.role}
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    required
                                >
                                    {Object.entries(accountRoleLabels).map(
                                        ([role, label]) => (
                                            <option key={role} value={role}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </select>
                            )}
                        </FormField>
                    ) : (
                        <input type="hidden" name="role" value={account.role} />
                    )}
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        {onCancel && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onCancel}
                            >
                                Cancel
                            </Button>
                        )}
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Saving…' : 'Save changes'}
                        </Button>
                    </div>
                </>
            )}
        </Form>
    );
}
