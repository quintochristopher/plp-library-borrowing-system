<?php

namespace App\Services;

use App\Enums\AccountStatus;
use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\RoleName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AccountManagementService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    public function updateAccount(User $actor, User $account, string $name, string $email, RoleName $role): User
    {
        return DB::transaction(function () use ($actor, $account, $name, $email, $role): User {
            // Serialize account changes that could remove the last usable administrator.
            Role::query()->where('name', RoleName::Administrator->value)->lockForUpdate()->firstOrFail();
            $target = User::query()->lockForUpdate()->findOrFail($account->id);
            $previousRole = $target->roleName();
            $before = [
                'name' => $target->name,
                'email' => $target->email,
                'role' => $previousRole?->value,
            ];
            $roleChanged = $role !== $previousRole;

            if ($roleChanged) {
                if ($actor->is($target) || ! $target->isActive()) {
                    throw ValidationException::withMessages(['role' => 'Only another active account can change roles.']);
                }

                $target->role_id = Role::query()->where('name', $role->value)->firstOrFail()->id;
            }

            $target->fill(['name' => $name, 'email' => $email]);
            if ($role !== RoleName::Administrator || $target->isDirty('email')) {
                $this->requireAnotherAdministrator($target, $target->isDirty('email') ? 'email' : 'role');
            }
            $target->save();

            $diff = $this->auditLogger->diffAttributes($before, [
                'name' => $target->name,
                'email' => $target->email,
                'role' => $role->value,
            ]);

            if ($diff['old'] !== [] || $diff['new'] !== []) {
                $this->auditLogger->record(
                    action: $roleChanged ? 'account.role_changed' : 'account.updated',
                    category: $roleChanged ? AuditActionCategory::Security : AuditActionCategory::Update,
                    module: AuditModule::Accounts,
                    description: $roleChanged
                        ? sprintf('Changed role for %s from %s to %s.', $target->name, $previousRole?->value ?? 'unknown', $role->value)
                        : sprintf('Updated account details for %s.', $target->name),
                    actor: $actor,
                    subject: $target,
                    subjectLabel: $target->email,
                    oldValues: $diff['old'],
                    newValues: $diff['new'],
                );
            }

            return $target;
        }, attempts: 3);
    }

    public function updateStatus(
        User $actor,
        User $account,
        AccountStatus $status,
        ?string $rejectionReason = null,
    ): User {
        return DB::transaction(function () use ($actor, $account, $status, $rejectionReason): User {
            if ($actor->isAdmin()) {
                Role::query()->where('name', RoleName::Administrator->value)->lockForUpdate()->firstOrFail();
            }
            $target = User::query()->lockForUpdate()->findOrFail($account->id);
            abort_unless($actor->isAdmin() || $target->isBorrower(), 404);

            if (! in_array($status, $this->statusOptions($actor, $target), true)) {
                throw ValidationException::withMessages(['status' => 'This account cannot change to the selected status.']);
            }

            if ($status === AccountStatus::Inactive) {
                $this->requireAnotherAdministrator($target, 'status');
            }

            $previousStatus = $target->account_status;
            $previousRejectionReason = $target->rejection_reason;

            $target->update([
                'account_status' => $status,
                'account_reviewed_by' => $status === AccountStatus::Pending ? null : $actor->id,
                'account_reviewed_at' => $status === AccountStatus::Pending ? null : now(),
                'rejection_reason' => $status === AccountStatus::Rejected ? $rejectionReason : null,
            ]);

            [$action, $category, $description] = match ([$previousStatus, $status]) {
                [AccountStatus::Pending, AccountStatus::Active] => [
                    'account.approved',
                    AuditActionCategory::Approval,
                    sprintf('Approved pending account registration for %s.', $target->name),
                ],
                [AccountStatus::Pending, AccountStatus::Rejected] => [
                    'account.rejected',
                    AuditActionCategory::Approval,
                    sprintf('Rejected pending account registration for %s.', $target->name),
                ],
                [AccountStatus::Rejected, AccountStatus::Active] => [
                    'account.rejection_reversed',
                    AuditActionCategory::Approval,
                    sprintf('Reversed rejection and approved account for %s.', $target->name),
                ],
                [AccountStatus::Rejected, AccountStatus::Pending] => [
                    'account.rejection_reversed',
                    AuditActionCategory::Approval,
                    sprintf('Reversed rejection and returned %s to pending review.', $target->name),
                ],
                [AccountStatus::Active, AccountStatus::Inactive] => [
                    'account.deactivated',
                    AuditActionCategory::Security,
                    sprintf('Deactivated account for %s.', $target->name),
                ],
                [AccountStatus::Inactive, AccountStatus::Active] => [
                    'account.reactivated',
                    AuditActionCategory::Security,
                    sprintf('Reactivated account for %s.', $target->name),
                ],
                default => [
                    'account.status_updated',
                    AuditActionCategory::Update,
                    sprintf('Updated account status for %s to %s.', $target->name, $status->value),
                ],
            };

            $metadata = array_filter([
                'rejection_reason' => $status === AccountStatus::Rejected ? $rejectionReason : null,
                'previous_rejection_reason' => $previousStatus === AccountStatus::Rejected ? $previousRejectionReason : null,
            ], fn (?string $value): bool => $value !== null && $value !== '');

            $this->auditLogger->record(
                action: $action,
                category: $category,
                module: AuditModule::Accounts,
                description: $description,
                actor: $actor,
                subject: $target,
                subjectLabel: $target->email,
                oldValues: ['account_status' => $previousStatus->value],
                newValues: ['account_status' => $status->value],
                metadata: $metadata !== [] ? $metadata : null,
            );

            return $target;
        }, attempts: 3);
    }

    /** @return list<AccountStatus> */
    public function statusOptions(User $actor, User $account): array
    {
        if ($actor->is($account)) {
            return [];
        }
        if ($account->isBorrower() && $account->isPendingApproval()) {
            return [AccountStatus::Active, AccountStatus::Rejected];
        }
        if ($account->isBorrower() && $account->account_status === AccountStatus::Rejected) {
            return [AccountStatus::Active, AccountStatus::Pending];
        }

        return match ([$actor->isAdmin(), $account->account_status]) {
            [true, AccountStatus::Active] => [AccountStatus::Inactive],
            [true, AccountStatus::Inactive] => [AccountStatus::Active],
            default => [],
        };
    }

    private function requireAnotherAdministrator(User $target, string $field): void
    {
        if ($target->getRawOriginal('role_id') !== Role::query()->where('name', RoleName::Administrator->value)->value('id')
            || ! $target->isActive()) {
            return;
        }

        if (! User::query()->withRole(RoleName::Administrator)->withAccountStatus(AccountStatus::Active)
            ->whereKeyNot($target->id)->exists()) {
            throw ValidationException::withMessages([$field => 'At least one active administrator is required.']);
        }
    }
}
