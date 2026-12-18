<?php

namespace App\Listeners;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\AuditStatus;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Registered;
use Illuminate\Events\Dispatcher;

class AuditAuthenticationSubscriber
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    public function handleLogin(Login $event): void
    {
        $user = $event->user instanceof User ? $event->user : null;

        if ($user === null) {
            return;
        }

        $this->auditLogger->record(
            action: 'auth.login',
            category: AuditActionCategory::Auth,
            module: AuditModule::Authentication,
            description: sprintf('%s signed in.', $user->name),
            actor: $user,
            subject: $user,
            subjectLabel: $user->email,
            metadata: [
                'guard' => $event->guard,
                'remember' => $event->remember,
            ],
        );
    }

    public function handleLogout(Logout $event): void
    {
        $user = $event->user instanceof User ? $event->user : null;

        if ($user === null) {
            return;
        }

        $this->auditLogger->record(
            action: 'auth.logout',
            category: AuditActionCategory::Auth,
            module: AuditModule::Authentication,
            description: sprintf('%s signed out.', $user->name),
            actor: $user,
            subject: $user,
            subjectLabel: $user->email,
            metadata: [
                'guard' => $event->guard,
            ],
        );
    }

    public function handleFailed(Failed $event): void
    {
        $user = $event->user instanceof User ? $event->user : null;
        $attemptedEmail = isset($event->credentials['email']) && is_string($event->credentials['email'])
            ? trim($event->credentials['email'])
            : null;

        $userEmail = $user !== null ? $user->email : null;
        $identifier = $userEmail ?? $attemptedEmail ?? 'unknown account';

        $this->auditLogger->record(
            action: 'auth.login_failed',
            category: AuditActionCategory::Auth,
            module: AuditModule::Authentication,
            description: sprintf('Failed login attempt for %s.', $identifier),
            actor: $user,
            subject: $user,
            subjectLabel: $identifier,
            metadata: [
                'guard' => $event->guard,
                'attempted_email' => $attemptedEmail,
            ],
            status: AuditStatus::Failed,
            actorEmailOverride: $userEmail ?? $attemptedEmail,
            useAuthenticatedActor: false,
        );
    }

    public function handleLockout(Lockout $event): void
    {
        $attemptedEmail = $event->request->input('email');
        $identifier = is_string($attemptedEmail) && trim($attemptedEmail) !== ''
            ? trim($attemptedEmail)
            : 'unknown account';

        $this->auditLogger->record(
            action: 'auth.lockout',
            category: AuditActionCategory::Security,
            module: AuditModule::Authentication,
            description: sprintf('Login temporarily locked out due to too many attempts for %s.', $identifier),
            subjectType: 'User',
            subjectLabel: $identifier,
            metadata: [
                'attempted_email' => $identifier !== 'unknown account' ? $identifier : null,
            ],
            status: AuditStatus::Failed,
            request: $event->request,
            actorEmailOverride: $identifier !== 'unknown account' ? $identifier : null,
            useAuthenticatedActor: false,
        );
    }

    public function handleRegistered(Registered $event): void
    {
        $user = $event->user instanceof User ? $event->user : null;

        if ($user === null) {
            return;
        }

        $this->auditLogger->record(
            action: 'auth.registered',
            category: AuditActionCategory::Create,
            module: AuditModule::Authentication,
            description: sprintf('New borrower account registered for %s (%s).', $user->name, $user->email),
            actor: $user,
            subject: $user,
            subjectLabel: $user->email,
            metadata: [
                'student_id' => $user->student_id,
                'account_status' => $user->account_status->value,
            ],
        );
    }

    public function handlePasswordReset(PasswordReset $event): void
    {
        $user = $event->user instanceof User ? $event->user : null;

        if ($user === null) {
            return;
        }

        $this->auditLogger->record(
            action: 'auth.password_reset',
            category: AuditActionCategory::Security,
            module: AuditModule::Authentication,
            description: sprintf('%s reset their account password.', $user->name),
            actor: $user,
            subject: $user,
            subjectLabel: $user->email,
        );
    }

    /**
     * @return array<class-string, string>
     */
    public function subscribe(Dispatcher $events): array
    {
        return [
            Login::class => 'handleLogin',
            Logout::class => 'handleLogout',
            Failed::class => 'handleFailed',
            Lockout::class => 'handleLockout',
            Registered::class => 'handleRegistered',
            PasswordReset::class => 'handlePasswordReset',
        ];
    }
}
