import { Form, Head } from '@inertiajs/react';
import { useRef } from 'react';
import AlertError from '@/components/alert-error';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

// PLBS Phase 3.1 (F1): Real Fortify login with focusable error summary, ARIA error wiring, and >=44px targets.
export default function Login({ status, canResetPassword }: Props) {
    const errorSummaryRef = useRef<HTMLDivElement>(null);

    return (
        <>
            <Head title="Log in" />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                onError={() => errorSummaryRef.current?.focus()}
                className="flex flex-col gap-6"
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
                                        title="Unable to log in. Please check the errors below."
                                        errors={errorMessages}
                                    />
                                </div>
                            )}

                            <div className="grid gap-6">
                                <div className="grid gap-2">
                                    <Label htmlFor="email">Email address</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        name="email"
                                        required
                                        autoFocus
                                        autoComplete="email"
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
                                        name="password"
                                        required
                                        autoComplete="current-password"
                                        placeholder="Password"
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
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="ml-auto inline-flex min-h-11 items-center text-sm"
                                        >
                                            Forgot your password?
                                        </TextLink>
                                    )}
                                </div>

                                <div className="flex min-h-11 items-center space-x-3">
                                    <Checkbox id="remember" name="remember" />
                                    <Label htmlFor="remember">
                                        Remember me
                                    </Label>
                                </div>

                                <Button
                                    type="submit"
                                    className="mt-2 h-11 w-full"
                                    disabled={processing}
                                    data-test="login-button"
                                >
                                    {processing && <Spinner />}
                                    Log in
                                </Button>
                            </div>

                            <div className="text-center text-sm text-muted-foreground">
                                Don't have an account?{' '}
                                <TextLink
                                    href={register()}
                                    className="inline-flex min-h-11 items-center"
                                >
                                    Sign up
                                </TextLink>
                            </div>
                        </>
                    );
                }}
            </Form>

            {status && (
                <div
                    role="status"
                    className="mb-4 text-center text-sm font-medium text-green-600 dark:text-green-400"
                >
                    {status}
                </div>
            )}
        </>
    );
}

Login.layout = {
    title: 'Log in to your PLBS account',
    description: 'Enter your email and password below to sign in',
};
