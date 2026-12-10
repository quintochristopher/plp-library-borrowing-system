<?php

namespace App\Models;

use App\Enums\BorrowingRequestStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * A borrower's request for a physical copy of a title.
 *
 * pending -> approved (copy reserved, ready for pickup) -> released (loan created)
 *         -> rejected | cancelled
 *
 * @property int $id
 * @property int $user_id
 * @property int $book_id
 * @property int|null $physical_book_copy_id
 * @property BorrowingRequestStatus $status
 * @property Carbon $requested_at
 * @property int|null $reviewed_by
 * @property Carbon|null $reviewed_at
 * @property string|null $rejection_reason
 * @property Carbon|null $pickup_deadline
 * @property Carbon|null $cancelled_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class BorrowingRequest extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'user_id',
        'book_id',
        'physical_book_copy_id',
        'status',
        'requested_at',
        'reviewed_by',
        'reviewed_at',
        'rejection_reason',
        'pickup_deadline',
        'cancelled_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => BorrowingRequestStatus::class,
            'requested_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'pickup_deadline' => 'date',
            'cancelled_at' => 'datetime',
        ];
    }

    // -------------------------------------------------------------------------
    // Relationships
    // -------------------------------------------------------------------------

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
     * Copy reserved for this request on approval.
     *
     * @return BelongsTo<PhysicalBookCopy, $this>
     */
    public function copy(): BelongsTo
    {
        return $this->belongsTo(PhysicalBookCopy::class, 'physical_book_copy_id');
    }

    /**
     * Staff member who approved or rejected the request.
     *
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * Loan created when the request was released.
     *
     * @return HasOne<BorrowingTransaction, $this>
     */
    public function transaction(): HasOne
    {
        return $this->hasOne(BorrowingTransaction::class);
    }

    // -------------------------------------------------------------------------
    // Query Scopes
    // -------------------------------------------------------------------------

    /**
     * @param  Builder<BorrowingRequest>  $query
     * @return Builder<BorrowingRequest>
     */
    public function scopeWithStatus(Builder $query, BorrowingRequestStatus $status): Builder
    {
        return $query->where('status', $status->value);
    }

    /**
     * Requests page queue.
     *
     * @param  Builder<BorrowingRequest>  $query
     * @return Builder<BorrowingRequest>
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->withStatus(BorrowingRequestStatus::Pending);
    }

    /**
     * Circulation > Release tab / "Ready for pickup".
     *
     * @param  Builder<BorrowingRequest>  $query
     * @return Builder<BorrowingRequest>
     */
    public function scopeReadyForPickup(Builder $query): Builder
    {
        return $query->withStatus(BorrowingRequestStatus::Approved);
    }

    /**
     * Pending + approved (counts toward the borrower's open requests).
     *
     * @param  Builder<BorrowingRequest>  $query
     * @return Builder<BorrowingRequest>
     */
    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereIn('status', array_map(
            fn (BorrowingRequestStatus $s) => $s->value,
            BorrowingRequestStatus::open(),
        ));
    }
}
