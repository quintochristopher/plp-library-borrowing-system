import { Form, Head } from '@inertiajs/react';
import { useRef } from 'react';
import AlertError from '@/components/alert-error';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

// PLBS Phase 3.1 (F2): Student/Borrower registration via Fortify without client-side role selection.
export default function Register({ passwordRules }: Props) {
    const errorSummaryRef = useRef<HTMLDivElement>(null);

    return (
        <>
            <Head title="Register" />
            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                onError={() => errorSummaryRef.current?.focus()}
                className="flex flex-col gap-4"
            >
                {({ processing, errors }) => {
                    const errorMessages = Object.values(errors).filter(
                        (msg): msg is string => Boolean(msg),
                    );

                    return (
                        <>
                            {errorMessages.length > 0 && (
                                <div
                                    ref={errorSummaryRef}
                                    tabIndex={-1}
                                    className="outline-none"
                                >
                                    <AlertError
                                        title="Unable to create account. Please check the errors below."
                                        errors={errorMessages}
                                    />
                                </div>
                            )}

                            <div className="grid gap-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="name">Name</Label>
                                        <Input
                                            id="name"
                                            type="text"
                                            required
                                            autoFocus
                                            autoComplete="name"
                                            name="name"
                                            placeholder="Full name"
                                            className="h-11"
                                            aria-invalid={Boolean(errors.name)}
                                            aria-describedby={
                                                errors.name
                                                    ? 'name-error'
                                                    : undefined
                                            }
                                        />
                                        <InputError
                                            id="name-error"
                                            message={errors.name}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="student_id">
                                            Student ID
                                        </Label>
                                        <Input
                                            id="student_id"
                                            type="text"
                                            required
                                            name="student_id"
                                            inputMode="numeric"
                                            minLength={8}
                                            maxLength={8}
                                            pattern="[0-9]{2}-[0-9]{5}"
                                            placeholder="e.g., 23-00789"
                                            onChange={(event) => {
                                                const input =
                                                    event.currentTarget;
                                                const raw = input.value;
                                                const digits = raw
                                                    .replace(/[^0-9]/g, '')
                                                    .slice(0, 7);
                                                const formatted =
                                                    digits.length > 2
                                                        ? `${digits.slice(0, 2)}-${digits.slice(2)}`
                                                        : digits.length === 2 &&
                                                            raw.includes('-')
                                                          ? `${digits}-`
                                                          : digits;

                                                input.value = formatted;
                                            }}
                                            className="h-11"
                                            aria-invalid={Boolean(
                                                errors.student_id,
                                            )}
                                            aria-describedby={
                                                errors.student_id
                                                    ? 'student-id-error'
                                                    : undefined
                                            }
                                        />
                                        <InputError
                                            id="student-id-error"
                                            message={errors.student_id}
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="email">Email address</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        name="email"
                                        placeholder="email@example.com"
                                        className="h-11"
                                        aria-invalid={Boolean(errors.email)}
                                        aria-describedby={
                                            errors.email
                                                ? 'email-error'
                                                : undefined
                                        }
                                    />
                                    <InputError
                                        id="email-error"
                                        message={errors.email}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="password">Password</Label>
                                    <PasswordInput
                                        id="password"
                                        required
                                        autoComplete="new-password"
                                        name="password"
                                        placeholder="Password"
                                        passwordrules={passwordRules}
                                        className="h-11"
                                        aria-invalid={Boolean(errors.password)}
                                        aria-describedby={
                                            errors.password
                                                ? 'password-error'
                                                : undefined
                                        }
                                    />
                                    <InputError
                                        id="password-error"
                                        message={errors.password}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="password_confirmation">
                                        Confirm password
                                    </Label>
                                    <PasswordInput
                                        id="password_confirmation"
                                        required
                                        autoComplete="new-password"
                                        name="password_confirmation"
                                        placeholder="Confirm password"
                                        passwordrules={passwordRules}
                                        className="h-11"
                                        aria-invalid={Boolean(
                                            errors.password_confirmation,
                                        )}
                                        aria-describedby={
                                            errors.password_confirmation
                                                ? 'password-confirmation-error'
                                                : undefined
                                        }
                                    />
                                    <InputError
                                        id="password-confirmation-error"
                                        message={errors.password_confirmation}
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    className="mt-1 h-11 w-full"
                                    data-test="register-user-button"
                                >
                                    {processing && <Spinner />}
                                    Create account
                                </Button>
                            </div>

                            <div className="text-center text-sm text-muted-foreground">
                                Already have an account?{' '}
                                <TextLink
                                    href={login()}
                                    className="inline-flex min-h-11 items-center"
                                >
                                    Log in
                                </TextLink>
                            </div>
                        </>
                    );
                }}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Create a borrower account',
    description: 'Enter your details below to register for PLBS access',
    mediaPosition: 'right' as const,
};
