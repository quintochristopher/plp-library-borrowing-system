<?php

namespace App\Models;

use App\Enums\AccountStatus;
use App\Enums\College;
use App\Enums\RoleName;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * Every system user: administrators, librarians/staff, and borrowers (students).
 *
 * @property int $id
 * @property int $role_id
 * @property string|null $student_id
 * @property College|null $college
 * @property string|null $program
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property AccountStatus $account_status
 * @property int|null $account_reviewed_by
 * @property Carbon|null $account_reviewed_at
 * @property string|null $rejection_reason
 * @property string|null $avatar_path
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Role|null $role
 */
class User extends Authenticatable implements PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /** @var list<string> */
    protected $fillable = [
        'role_id',
        'student_id',
        'college',
        'program',
        'name',
        'email',
        'password',
        'account_status',
        'account_reviewed_by',
        'account_reviewed_at',
        'rejection_reason',
        'avatar_path',
    ];

    /** @var list<string> */
    protected $appends = [
        'avatar',
    ];

    /** @var list<string> */
    protected $hidden = [
        'password',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'account_status' => AccountStatus::class,
            'account_reviewed_at' => 'datetime',
            'college' => College::class,
        ];
    }

    public function getAvatarAttribute(): ?string
    {
        $path = trim((string) $this->avatar_path);

        if ($path === '' || ! Storage::disk('public')->exists($path)) {
            return null;
        }

        return Storage::disk('public')->url($path);
    }

    // -------------------------------------------------------------------------
    // Relationships
    // -------------------------------------------------------------------------

    /**
     * RBAC role (decides dashboard redirect and route access).
     *
     * @return BelongsTo<Role, $this>
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    /**
     * Staff member who approved/rejected this account's registration.
     *
     * @return BelongsTo<User, $this>
     */
    public function accountReviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'account_reviewed_by');
    }

    /**
     * Physical book requests submitted by this borrower.
     *
     * @return HasMany<BorrowingRequest, $this>
     */
    public function borrowingRequests(): HasMany
    {
        return $this->hasMany(BorrowingRequest::class);
    }

    /**
     * Loans (released books) of this borrower, reached through their requests.
     *
     * @return HasManyThrough<BorrowingTransaction, BorrowingRequest, $this>
     */
    public function borrowingTransactions(): HasManyThrough
    {
        return $this->hasManyThrough(
            BorrowingTransaction::class,
            BorrowingRequest::class,
            'user_id',              // borrowing_requests.user_id
            'borrowing_request_id', // borrowing_transactions.borrowing_request_id
        );
    }

    /**
     * Profile change requests submitted by this user.
     *
     * @return HasMany<ProfileUpdateRequest, $this>
     */
    public function profileUpdateRequests(): HasMany
    {
        return $this->hasMany(ProfileUpdateRequest::class);
    }

    /**
     * Borrowing requests this staff member approved or rejected.
     *
     * @return HasMany<BorrowingRequest, $this>
     */
    public function reviewedBorrowingRequests(): HasMany
    {
        return $this->hasMany(BorrowingRequest::class, 'reviewed_by');
    }

    /**
     * Loans this staff member released at the circulation desk.
     *
     * @return HasMany<BorrowingTransaction, $this>
     */
    public function releasedTransactions(): HasMany
    {
        return $this->hasMany(BorrowingTransaction::class, 'released_by');
    }

    /**
     * Returns this staff member received at the circulation desk.
     *
     * @return HasMany<BorrowingTransaction, $this>
     */
    public function receivedReturns(): HasMany
    {
        return $this->hasMany(BorrowingTransaction::class, 'received_by');
    }

    /**
     * Recorded digital PDF view events performed by this user.
     *
     * @return HasMany<DigitalBookActivity, $this>
     */
    public function digitalActivities(): HasMany
    {
        return $this->hasMany(DigitalBookActivity::class);
    }

    /**
     * Digital borrowing requests submitted by this borrower.
     *
     * @return HasMany<DigitalBorrowingRequest, $this>
     */
    public function digitalBorrowingRequests(): HasMany
    {
        return $this->hasMany(DigitalBorrowingRequest::class);
    }

    // -------------------------------------------------------------------------
    // Query Scopes
    // -------------------------------------------------------------------------

    /**
     * Only users with the given role.
     *
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeWithRole(Builder $query, RoleName|string $role): Builder
    {
        $value = $role instanceof RoleName ? $role->value : $role;

        return $query->whereHas('role', fn (Builder $q) => $q->where('name', $value));
    }

    /**
     * Only borrower (student) accounts — used by the Borrowers page and reports.
     *
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeBorrowers(Builder $query): Builder
    {
        return $query->withRole(RoleName::Borrower);
    }

    /**
     * Accounts with the given registration/account status.
     *
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeWithAccountStatus(Builder $query, AccountStatus $status): Builder
    {
        return $query->where('account_status', $status->value);
    }

    // -------------------------------------------------------------------------
    // Role & Status Helpers (used by RBAC middleware, redirects, and controllers)
    // -------------------------------------------------------------------------

    public function roleName(): ?RoleName
    {
        $this->loadMissing('role');

        return $this->role !== null ? RoleName::tryFrom($this->role->name) : null;
    }

    public function hasRole(RoleName|string $role): bool
    {
        $value = $role instanceof RoleName ? $role->value : $role;

        return $this->roleName()?->value === $value;
    }

    /**
     * @param  list<RoleName|string>  $roles
     */
    public function hasAnyRole(array $roles): bool
    {
        foreach ($roles as $role) {
            if ($this->hasRole($role)) {
                return true;
            }
        }

        return false;
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(RoleName::Administrator);
    }

    public function isLibrarian(): bool
    {
        return $this->hasRole(RoleName::Librarian);
    }

    public function isBorrower(): bool
    {
        return $this->hasRole(RoleName::Borrower);
    }

    /**
     * Administrators and librarians share the staff side of the system.
     */
    public function isStaff(): bool
    {
        return $this->hasAnyRole(RoleName::staff());
    }

    public function isActive(): bool
    {
        return $this->account_status === AccountStatus::Active;
    }

    public function isPendingApproval(): bool
    {
        return $this->account_status === AccountStatus::Pending;
    }
}
