<?php

namespace App\Models;

use App\Enums\BorrowingRequestStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * Physical book borrowing request submitted by a borrower (Features F17–F19).
 * Separate from `BorrowingTransaction`, which is created only when the book
 * is physically released at the library (Business Rule R9).
 *
 * @property int $request_id
 * @property int $borrower_id
 * @property int $book_id
 * @property int|null $reviewed_by
 * @property BorrowingRequestStatus $request_status
 * @property Carbon $request_date
 * @property Carbon|null $reviewed_at
 */
class BorrowingRequest extends Model
{
    protected $table = 'borrowing_requests';

    protected $primaryKey = 'request_id';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'borrower_id',
        'book_id',
        'reviewed_by',
        'request_status',
        'request_date',
        'reviewed_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'request_status' => BorrowingRequestStatus::class,
            'request_date' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }

    /**
     * The student/borrower who submitted this request.
     *
     * @return BelongsTo<User, $this>
     */
    public function borrower(): BelongsTo
    {
        return $this->belongsTo(User::class, 'borrower_id', 'user_id');
    }

    /**
     * The book being requested.
     *
     * @return BelongsTo<Book, $this>
     */
    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class, 'book_id', 'book_id');
    }

    /**
     * The librarian who approved or rejected this request (null while pending).
     *
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by', 'user_id');
    }

    /**
     * The borrowing transaction generated when this approved request is released.
     *
     * @return HasOne<BorrowingTransaction, $this>
     */
    public function transaction(): HasOne
    {
        return $this->hasOne(BorrowingTransaction::class, 'request_id', 'request_id');
    }

    /**
     * Scope to requests still waiting for librarian review.
     *
     * @param  Builder<BorrowingRequest>  $query
     * @return Builder<BorrowingRequest>
     */
    public function scopePending(Builder $query): Builder
    {
        return $query->where('request_status', BorrowingRequestStatus::Pending->value);
    }
}
