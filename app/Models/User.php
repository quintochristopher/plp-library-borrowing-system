<?php

namespace App\Models;

use App\Enums\AccountStatus;
use App\Enums\RoleName;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;

/**
 * Represents all system users (students, librarians, and administrators).
 * Shared across all roles per SDD Section 5.2 (Implementation Note #1).
 *
 * @property int $user_id
 * @property string|null $student_id
 * @property string $full_name
 * @property string $email
 * @property string $password_hash
 * @property AccountStatus $account_status
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The table associated with this model.
     */
    protected $table = 'users';

    /**
     * Custom primary key name (SDD uses `user_id` instead of Laravel's default `id`).
     */
    protected $primaryKey = 'user_id';

    /**
     * Columns that can be mass-assigned via User::create([...]) or $user->update([...]).
     *
     * @var list<string>
     */
    protected $fillable = [
        'student_id',
        'full_name',
        'email',
        'password_hash',
        'account_status',
    ];

    /**
     * Columns hidden when converting the model to JSON / Inertia props.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password_hash',
        'remember_token',
    ];

    /**
     * Tell Laravel's Auth system to read the hashed password from `password_hash`
     * instead of the default `password` column.
     */
    public function getAuthPassword(): string
    {
        return $this->password_hash;
    }

    /**
     * Attribute type casts.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password_hash' => 'hashed',
            'account_status' => AccountStatus::class,
        ];
    }

    // -------------------------------------------------------------------------
    // Relationships
    // -------------------------------------------------------------------------

    /**
     * Roles assigned to this user via the `user_roles` pivot table.
     *
     * @return BelongsToMany<Role, $this>
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_roles', 'user_id', 'role_id');
    }

    /**
     * Direct access to pivot rows in `user_roles`.
     *
     * @return HasMany<UserRole, $this>
     */
    public function userRoles(): HasMany
    {
        return $this->hasMany(UserRole::class, 'user_id', 'user_id');
    }

    /**
     * Physical book borrowing requests submitted by this user (as a borrower).
     *
     * @return HasMany<BorrowingRequest, $this>
     */
    public function borrowingRequests(): HasMany
    {
        return $this->hasMany(BorrowingRequest::class, 'borrower_id', 'user_id');
    }

    /**
     * Borrowing requests reviewed (approved/rejected) by this user (as a librarian).
     *
     * @return HasMany<BorrowingRequest, $this>
     */
    public function reviewedRequests(): HasMany
    {
        return $this->hasMany(BorrowingRequest::class, 'reviewed_by', 'user_id');
    }

    /**
     * Physical borrowing transactions belonging to this user (as a borrower).
     *
     * @return HasMany<BorrowingTransaction, $this>
     */
    public function borrowingTransactions(): HasMany
    {
        return $this->hasMany(BorrowingTransaction::class, 'borrower_id', 'user_id');
    }

    /**
     * Book returns processed/received by this user (as a librarian).
     *
     * @return HasMany<BookReturn, $this>
     */
    public function receivedReturns(): HasMany
    {
        return $this->hasMany(BookReturn::class, 'received_by', 'user_id');
    }

    /**
     * Digital book access logs recorded for this user.
     *
     * @return HasMany<DigitalAccessRecord, $this>
     */
    public function digitalAccessRecords(): HasMany
    {
        return $this->hasMany(DigitalAccessRecord::class, 'borrower_id', 'user_id');
    }

    // -------------------------------------------------------------------------
    // Role & Status Helpers (used by RBAC middleware and controllers)
    // -------------------------------------------------------------------------

    /**
     * Check whether this user has a specific role (accepts a RoleName enum or string).
     */
    public function hasRole(RoleName|string $role): bool
    {
        $roleName = $role instanceof RoleName ? $role->value : $role;

        return $this->roles()->where('role_name', $roleName)->exists();
    }

    /**
     * Check whether this user has at least one of the given roles.
     *
     * @param  list<RoleName|string>  $roles
     */
    public function hasAnyRole(array $roles): bool
    {
        $roleNames = array_map(
            fn (RoleName|string $role) => $role instanceof RoleName ? $role->value : $role,
            $roles,
        );

        return $this->roles()->whereIn('role_name', $roleNames)->exists();
    }

    /**
     * Check whether this account is currently active.
     */
    public function isActive(): bool
    {
        return $this->account_status === AccountStatus::Active;
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(RoleName::Administrator);
    }

    public function isLibrarian(): bool
    {
        return $this->hasRole(RoleName::Librarian);
    }

    public function isStudent(): bool
    {
        return $this->hasRole(RoleName::Student);
    }
}
