import { Form, Head, usePage } from '@inertiajs/react';
import { Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import AlertError from '@/components/alert-error';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useInitials } from '@/hooks/use-initials';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

// PLBS Phase 3.1 (F5): Self-service profile management; account deletion is omitted per Phase 3.1 scope.
export default function Profile() {
    const { auth } = usePage<PageProps>().props;
    const errorSummaryRef = useRef<HTMLDivElement>(null);
    const avatarInputRef = useRef<HTMLInputElement>(null);
    const getInitials = useInitials();
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [avatarFileName, setAvatarFileName] = useState<string | null>(null);

    useEffect(() => {
        return () => {
            if (avatarPreview) {
                URL.revokeObjectURL(avatarPreview);
            }
        };
    }, [avatarPreview]);

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profile"
                    description="Update your name and email address"
                />

                <Form
                    action="/settings/profile/avatar"
                    method="post"
                    options={{
                        preserveScroll: true,
                    }}
                    className="space-y-3"
                >
                    {({ processing, errors }) => {
                        return (
                            <div className="flex flex-col gap-5 rounded-xl border bg-card p-5 sm:flex-row sm:items-center">
                                <Avatar className="size-20 shrink-0">
                                    <AvatarImage
                                        src={avatarPreview ?? auth.user.avatar}
                                        alt={auth.user.name}
                                    />
                                    <AvatarFallback className="bg-neutral-200 text-xl font-semibold text-black dark:bg-neutral-700 dark:text-white">
                                        {getInitials(auth.user.name)}
                                    </AvatarFallback>
                                </Avatar>

                                <div className="min-w-0 flex-1 space-y-3">
                                    <div className="grid gap-1">
                                        <Label
                                            htmlFor="avatar"
                                            className="text-base font-medium"
                                        >
                                            Profile picture
                                        </Label>
                                        <p
                                            id="profile-avatar-help"
                                            className="text-sm text-muted-foreground"
                                        >
                                            Choose a JPG, PNG, or WebP image up to 5 MB.
                                        </p>
                                    </div>

                                    <Input
                                        ref={avatarInputRef}
                                        id="avatar"
                                        type="file"
                                        name="avatar"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="sr-only"
                                        tabIndex={-1}
                                        aria-label="Choose a profile image"
                                        aria-invalid={Boolean(errors.avatar)}
                                        aria-describedby={
                                            errors.avatar
                                                ? 'profile-avatar-error'
                                                : 'profile-avatar-help'
                                        }
                                        onChange={(event) => {
                                            const file =
                                                event.target.files?.[0] ??
                                                null;
                                            setAvatarFileName(
                                                file?.name ?? null,
                                            );
                                            setAvatarPreview((previous) => {
                                                if (previous) {
                                                    URL.revokeObjectURL(
                                                        previous,
                                                    );
                                                }
                                                return file
                                                    ? URL.createObjectURL(file)
                                                    : null;
                                            });
                                        }}
                                    />

                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() =>
                                                avatarInputRef.current?.click()
                                            }
                                        >
                                            <Upload />
                                            Upload image
                                        </Button>
                                        <Button
                                            className="h-10"
                                            disabled={
                                                processing || !avatarFileName
                                            }
                                            data-test="save-avatar-button"
                                        >
                                            {processing
                                                ? 'Saving...'
                                                : 'Save image'}
                                        </Button>
                                    </div>

                                    {avatarFileName && (
                                        <p
                                            className="truncate text-sm text-muted-foreground"
                                            title={avatarFileName}
                                        >
                                            Selected: {avatarFileName}
                                        </p>
                                    )}
                                    <InputError
                                        id="profile-avatar-error"
                                        className="mt-1"
                                        message={errors.avatar}
                                    />
                                </div>
                            </div>
                        );
                    }}
                </Form>

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    onError={() => errorSummaryRef.current?.focus()}
                    className="space-y-6"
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
                                            title="Unable to update profile. Please check the errors below."
                                            errors={errorMessages}
                                        />
                                    </div>
                                )}

                                <div className="grid gap-2">
                                    <Label htmlFor="name">Name</Label>

                                    <Input
                                        id="name"
                                        className="mt-1 block h-11 w-full"
                                        defaultValue={auth.user.name}
                                        name="name"
                                        required
                                        autoComplete="name"
                                        placeholder="Full name"
                                        aria-invalid={Boolean(errors.name)}
                                        aria-describedby={
                                            errors.name
                                                ? 'profile-name-error'
                                                : undefined
                                        }
                                    />

                                    <InputError
                                        id="profile-name-error"
                                        className="mt-1"
                                        message={errors.name}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="email">Email address</Label>

                                    <Input
                                        id="email"
                                        type="email"
                                        className="mt-1 block h-11 w-full"
                                        defaultValue={auth.user.email}
                                        name="email"
                                        required
                                        autoComplete="username"
                                        placeholder="Email address"
                                        aria-invalid={Boolean(errors.email)}
                                        aria-describedby={
                                            errors.email
                                                ? 'profile-email-error'
                                                : undefined
                                        }
                                    />

                                    <InputError
                                        id="profile-email-error"
                                        className="mt-1"
                                        message={errors.email}
                                    />
                                </div>

                                <div className="flex items-center gap-4">
                                    <Button
                                        className="h-11"
                                        disabled={processing}
                                        data-test="update-profile-button"
                                    >
                                        Save
                                    </Button>
                                </div>
                            </>
                        );
                    }}
                </Form>
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
