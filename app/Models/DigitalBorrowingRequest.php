<?php

namespace App\Models;

use App\Enums\DigitalBorrowingRequestStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A borrower's request for temporary digital PDF viewing access to a title.
 *
 * @property int $id
 * @property int $user_id
 * @property int $book_id
 * @property DigitalBorrowingRequestStatus $status
 * @property Carbon $requested_at
 * @property int|null $reviewed_by
 * @property Carbon|null $reviewed_at
 * @property string|null $rejection_reason
 * @property int|null $access_duration_days
 * @property Carbon|null $expires_at
 * @property Carbon|null $cancelled_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $borrower
 * @property-read Book $book
 * @property-read User|null $reviewer
 */
class DigitalBorrowingRequest extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'user_id',
        'book_id',
        'status',
        'requested_at',
        'reviewed_by',
        'reviewed_at',
        'rejection_reason',
        'access_duration_days',
        'expires_at',
        'cancelled_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => DigitalBorrowingRequestStatus::class,
            'requested_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'access_duration_days' => 'integer',
            'expires_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function borrower(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * @return BelongsTo<Book, $this>
     */
    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class);
    }

    /**
     * Administrator who approved or rejected the request.
     *
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * @param  Builder<DigitalBorrowingRequest>  $query
     * @return Builder<DigitalBorrowingRequest>
     */
    public function scopeWithStatus(Builder $query, DigitalBorrowingRequestStatus $status): Builder
    {
        return $query->where('status', $status->value);
    }

    /**
     * @param  Builder<DigitalBorrowingRequest>  $query
     * @return Builder<DigitalBorrowingRequest>
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->withStatus(DigitalBorrowingRequestStatus::Pending);
    }

    /**
     * Approved requests whose viewing window is currently active.
     *
     * @param  Builder<DigitalBorrowingRequest>  $query
     * @return Builder<DigitalBorrowingRequest>
     */
    public function scopeActiveAccess(Builder $query): Builder
    {
        return $query->where('status', DigitalBorrowingRequestStatus::Approved->value)
            ->whereNotNull('expires_at')
            ->where('expires_at', '>', now());
    }

    /**
     * Approved requests whose viewing window has elapsed.
     *
     * @param  Builder<DigitalBorrowingRequest>  $query
     * @return Builder<DigitalBorrowingRequest>
     */
    public function scopeExpiredAccess(Builder $query): Builder
    {
        return $query->where('status', DigitalBorrowingRequestStatus::Approved->value)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now());
    }

    /**
     * Requests that block submitting a duplicate request (pending or active approved).
     *
     * @param  Builder<DigitalBorrowingRequest>  $query
     * @return Builder<DigitalBorrowingRequest>
     */
    public function scopeOpenOrActive(Builder $query): Builder
    {
        return $query->where(function (Builder $q): void {
            $q->where('status', DigitalBorrowingRequestStatus::Pending->value)
                ->orWhere(function (Builder $active): void {
                    $active->where('status', DigitalBorrowingRequestStatus::Approved->value)
                        ->whereNotNull('expires_at')
                        ->where('expires_at', '>', now());
                });
        });
    }

    public function isActiveAccess(): bool
    {
        return $this->status === DigitalBorrowingRequestStatus::Approved
            && $this->expires_at !== null
            && $this->expires_at->isFuture();
    }

    public function isExpiredAccess(): bool
    {
        return $this->status === DigitalBorrowingRequestStatus::Approved
            && $this->expires_at !== null
            && $this->expires_at->isPast();
    }

    /**
     * Status string for UI display ('expired' when an approved window has passed).
     */
    public function effectiveStatus(): string
    {
        if ($this->isExpiredAccess()) {
            return 'expired';
        }

        return $this->status->value;
    }
}
