<?php

namespace Database\Factories;

use App\Enums\AccountStatus;
use App\Enums\RoleName;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state (an active borrower).
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'role_id' => fn () => $this->resolveRoleId(RoleName::Borrower),
            'student_id' => fake()->unique()->numerify('202#-####'),
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'account_status' => AccountStatus::Active,
            'remember_token' => Str::random(10),
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    /**
     * Indicate that the model has two-factor authentication configured.
     */
    public function withTwoFactor(): static
    {
        return $this->state(fn (array $attributes) => [
            'two_factor_secret' => encrypt('secret'),
            'two_factor_recovery_codes' => encrypt(json_encode(['recovery-code-1'])),
            'two_factor_confirmed_at' => now(),
        ]);
    }

    public function administrator(): static
    {
        return $this->state(fn (array $attributes) => [
            'role_id' => $this->resolveRoleId(RoleName::Administrator),
            'student_id' => null,
            'account_status' => AccountStatus::Active,
        ]);
    }

    public function librarian(): static
    {
        return $this->state(fn (array $attributes) => [
            'role_id' => $this->resolveRoleId(RoleName::Librarian),
            'student_id' => null,
            'account_status' => AccountStatus::Active,
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn (array $attributes) => [
            'account_status' => AccountStatus::Pending,
        ]);
    }

    public function rejected(?string $reason = 'Student ID could not be verified.'): static
    {
        return $this->state(fn (array $attributes) => [
            'account_status' => AccountStatus::Rejected,
            'account_reviewed_at' => now(),
            'rejection_reason' => $reason,
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'account_status' => AccountStatus::Inactive,
        ]);
    }

    private function resolveRoleId(RoleName $role): int
    {
        $displayNames = [
            RoleName::Administrator->value => 'Administrator',
            RoleName::Librarian->value => 'Librarian / Staff',
            RoleName::Borrower->value => 'Borrower / Student',
        ];

        return Role::firstOrCreate(
            ['name' => $role->value],
            ['display_name' => $displayNames[$role->value]],
        )->id;
    }
}
