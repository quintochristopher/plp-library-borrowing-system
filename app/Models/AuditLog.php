<?php

namespace App\Models;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\AuditStatus;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use LogicException;

/**
 * Immutable audit trail record capturing CRUD and non-CRUD application activities.
 *
 * @property int $id
 * @property int|null $user_id
 * @property string|null $actor_name
 * @property string|null $actor_email
 * @property string|null $actor_role
 * @property string $action
 * @property AuditActionCategory $action_category
 * @property AuditModule $module
 * @property string|null $subject_type
 * @property string|null $subject_id
 * @property string|null $subject_label
 * @property string $description
 * @property AuditStatus $status
 * @property array<string, mixed>|null $old_values
 * @property array<string, mixed>|null $new_values
 * @property array<string, mixed>|null $metadata
 * @property string|null $ip_address
 * @property string|null $user_agent
 * @property Carbon $occurred_at
 * @property Carbon|null $created_at
 * @property-read User|null $actor
 */
class AuditLog extends Model
{
    public const UPDATED_AT = null;

    /** @var list<string> */
    protected $fillable = [
        'user_id',
        'actor_name',
        'actor_email',
        'actor_role',
        'action',
        'action_category',
        'module',
        'subject_type',
        'subject_id',
        'subject_label',
        'description',
        'status',
        'old_values',
        'new_values',
        'metadata',
        'ip_address',
        'user_agent',
        'occurred_at',
    ];

    protected static function booted(): void
    {
        static::updating(function (): never {
            throw new LogicException('Audit logs are immutable and cannot be modified.');
        });

        static::deleting(function (): never {
            throw new LogicException('Audit logs are immutable and cannot be deleted.');
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'action_category' => AuditActionCategory::class,
            'module' => AuditModule::class,
            'status' => AuditStatus::class,
            'old_values' => 'array',
            'new_values' => 'array',
            'metadata' => 'array',
            'occurred_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return Builder<AuditLog>
     */
    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $search = trim((string) $term);

        if ($search === '') {
            return $query;
        }

        $like = '%'.mb_strtolower($search).'%';

        return $query->where(function (Builder $match) use ($like): void {
            $match->whereRaw('LOWER(description) LIKE ?', [$like])
                ->orWhereRaw('LOWER(action) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(actor_name, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(actor_email, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(subject_label, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(subject_type, \'\')) LIKE ?', [$like])
                ->orWhereRaw('LOWER(COALESCE(subject_id, \'\')) LIKE ?', [$like]);
        });
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return Builder<AuditLog>
     */
    public function scopeForUser(Builder $query, int $userId): Builder
    {
        return $query->where('user_id', $userId);
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return Builder<AuditLog>
     */
    public function scopeInModule(Builder $query, AuditModule|string $module): Builder
    {
        $value = $module instanceof AuditModule ? $module->value : $module;

        return $query->where('module', $value);
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return Builder<AuditLog>
     */
    public function scopeOfCategory(Builder $query, AuditActionCategory|string $category): Builder
    {
        $value = $category instanceof AuditActionCategory ? $category->value : $category;

        return $query->where('action_category', $value);
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return Builder<AuditLog>
     */
    public function scopeWithStatus(Builder $query, AuditStatus|string $status): Builder
    {
        $value = $status instanceof AuditStatus ? $status->value : $status;

        return $query->where('status', $value);
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return Builder<AuditLog>
     */
    public function scopeOccurredBetween(
        Builder $query,
        ?CarbonInterface $start = null,
        ?CarbonInterface $end = null,
    ): Builder {
        if ($start !== null) {
            $query->where('occurred_at', '>=', $start);
        }

        if ($end !== null) {
            $query->where('occurred_at', '<', $end);
        }

        return $query;
    }
}
