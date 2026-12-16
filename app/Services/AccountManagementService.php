<?php

namespace App\Services;

use App\Enums\AccountStatus;
use App\Enums\RoleName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AccountManagementService
{
    public function updateAccount(User $actor, User $account, string $name, string $email, RoleName $role): User
    {
        return DB::transaction(function () use ($actor, $account, $name, $email, $role): User {
            // Serialize account changes that could remove the last usable administrator.
            Role::query()->where('name', RoleName::Administrator->value)->lockForUpdate()->firstOrFail();
            $target = User::query()->lockForUpdate()->findOrFail($account->id);

            if ($role !== $target->roleName()) {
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

            $target->update([
                'account_status' => $status,
                'account_reviewed_by' => $actor->id,
                'account_reviewed_at' => now(),
                'rejection_reason' => $status === AccountStatus::Rejected ? $rejectionReason : null,
            ]);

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
