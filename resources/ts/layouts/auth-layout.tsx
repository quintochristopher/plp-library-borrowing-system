// PLBS Phase 3.1 (F1, F2): Use the split auth layout to present library branding alongside auth forms.
import AuthLayoutTemplate from '@/layouts/auth/auth-split-layout';

export default function AuthLayout({
    title = '',
    description = '',
    mediaPosition = 'left',
    children,
}: {
    title?: string;
    description?: string;
    mediaPosition?: 'left' | 'right';
    children: React.ReactNode;
}) {
    return (
        <AuthLayoutTemplate
            title={title}
            description={description}
            mediaPosition={mediaPosition}
        >
            {children}
        </AuthLayoutTemplate>
    );
}
