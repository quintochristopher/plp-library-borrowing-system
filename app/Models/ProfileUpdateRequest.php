<?php

namespace App\Models;

use App\Enums\ProfileUpdateRequestStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A user's request to change their student ID, full name, and/or email.
 * Values are applied to `users` only when an administrator approves the request.
 *
 * @property int $id
 * @property int $user_id
 * @property string|null $requested_student_id
 * @property string|null $requested_name
 * @property string|null $requested_email
 * @property string|null $current_student_id
 * @property string $current_name
 * @property string $current_email
 * @property string|null $reason
 * @property ProfileUpdateRequestStatus $status
 * @property int|null $reviewed_by
 * @property Carbon|null $reviewed_at
 * @property string|null $rejection_reason
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ProfileUpdateRequest extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'user_id',
        'requested_student_id',
        'requested_name',
        'requested_email',
        'current_student_id',
        'current_name',
        'current_email',
        'reason',
        'status',
        'reviewed_by',
        'reviewed_at',
        'rejection_reason',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ProfileUpdateRequestStatus::class,
            'reviewed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * @param  Builder<ProfileUpdateRequest>  $query
     * @return Builder<ProfileUpdateRequest>
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', ProfileUpdateRequestStatus::Pending->value);
    }

    /**
     * The user-table attributes this request would change, e.g. ['name' => 'New Name'].
     *
     * @return array<string, string>
     */
    public function changes(): array
    {
        return array_filter([
            'student_id' => $this->requested_student_id,
            'name' => $this->requested_name,
            'email' => $this->requested_email,
        ], fn (?string $value) => $value !== null);
    }
}
