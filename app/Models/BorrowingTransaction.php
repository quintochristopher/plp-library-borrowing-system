<?php

namespace App\Models;

use App\Enums\BookCondition;
use App\Enums\BorrowingTransactionStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOneThrough;
use Illuminate\Support\Carbon;

/**
 * A loan: created when staff release an approved request, completed on return.
 *
 * Borrower and title are reached through the request / copy (no duplication).
 * Overdue is derived: status = borrowed AND due_at < now().
 *
 * @property int $id
 * @property int $borrowing_request_id
 * @property int $physical_book_copy_id
 * @property int|null $released_by
 * @property Carbon $released_at
 * @property Carbon $due_at
 * @property int|null $received_by
 * @property Carbon|null $returned_at
 * @property BookCondition|null $return_condition
 * @property string|null $return_remarks
 * @property BorrowingTransactionStatus $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class BorrowingTransaction extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'borrowing_request_id',
        'physical_book_copy_id',
        'released_by',
        'released_at',
        'due_at',
        'received_by',
        'returned_at',
        'return_condition',
        'return_remarks',
        'status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'released_at' => 'datetime',
            'due_at' => 'datetime',
            'returned_at' => 'datetime',
            'return_condition' => BookCondition::class,
            'status' => BorrowingTransactionStatus::class,
        ];
    }

    // -------------------------------------------------------------------------
    // Relationships
    // -------------------------------------------------------------------------

    /**
     * @return BelongsTo<BorrowingRequest, $this>
     */
    public function request(): BelongsTo
    {
        return $this->belongsTo(BorrowingRequest::class, 'borrowing_request_id');
    }

    /**
     * @return BelongsTo<PhysicalBookCopy, $this>
     */
    public function copy(): BelongsTo
    {
        return $this->belongsTo(PhysicalBookCopy::class, 'physical_book_copy_id');
    }

    /**
     * Borrower, through borrowing_requests.user_id.
     *
     * @return HasOneThrough<User, BorrowingRequest, $this>
     */
    public function borrower(): HasOneThrough
    {
        return $this->hasOneThrough(
            User::class,
            BorrowingRequest::class,
            'id',                   // borrowing_requests.id
            'id',                   // users.id
            'borrowing_request_id', // borrowing_transactions.borrowing_request_id
            'user_id',              // borrowing_requests.user_id
        );
    }

    /**
     * Title, through physical_book_copies.book_id.
     *
     * @return HasOneThrough<Book, PhysicalBookCopy, $this>
     */
    public function book(): HasOneThrough
    {
        return $this->hasOneThrough(
            Book::class,
            PhysicalBookCopy::class,
            'id',
            'id',
            'physical_book_copy_id',
            'book_id',
        );
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function releaser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'released_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }

    // -------------------------------------------------------------------------
    // Query Scopes (Circulation Return tab, overdue filter, reports)
    // -------------------------------------------------------------------------

    /**
     * Books currently out with borrowers (overdue or not).
     *
     * @param  Builder<BorrowingTransaction>  $query
     * @return Builder<BorrowingTransaction>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where($query->qualifyColumn('status'), BorrowingTransactionStatus::Borrowed->value);
    }

    /**
     * @param  Builder<BorrowingTransaction>  $query
     * @return Builder<BorrowingTransaction>
     */
    public function scopeReturned(Builder $query): Builder
    {
        return $query->where($this->qualifyColumn('status'), BorrowingTransactionStatus::Returned->value);
    }

    /**
     * Active loans past their due date.
     *
     * @param  Builder<BorrowingTransaction>  $query
     * @return Builder<BorrowingTransaction>
     */
    public function scopeOverdue(Builder $query): Builder
    {
        return $query->active()->where('due_at', '<', now());
    }

    /**
     * Active loans still within their due date.
     *
     * @param  Builder<BorrowingTransaction>  $query
     * @return Builder<BorrowingTransaction>
     */
    public function scopeNotOverdue(Builder $query): Builder
    {
        return $query->active()->where('due_at', '>=', now());
    }

    /**
     * Loans released inside a date range (Reports page).
     *
     * @param  Builder<BorrowingTransaction>  $query
     * @return Builder<BorrowingTransaction>
     */
    public function scopeReleasedBetween(Builder $query, Carbon|string $from, Carbon|string $to): Builder
    {
        return $query->whereBetween('released_at', [$from, $to]);
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    public function isOverdue(): bool
    {
        return $this->status === BorrowingTransactionStatus::Borrowed
            && $this->due_at->isPast();
    }

    public function toWorkflowData(bool $includeBorrower = true): array
    {
        $data = [
            'id' => $this->id,
            'request_id' => $this->borrowing_request_id,
            'book' => $this->book->only('id', 'title', 'author', 'cover_url'),
            'copy' => [
                ...$this->copy->only('id', 'accession_number'),
                'condition' => $this->copy->condition()->value,
                'is_available' => $this->copy->isAvailable(),
            ],
            'borrow_date' => $this->released_at->toDateString(),
            'due_date' => $this->due_at->toDateString(),
            'transaction_status' => $this->isOverdue() ? 'overdue' : $this->status->value,
            'overdue_days' => $this->daysOverdue(),
            'book_return' => $this->returned_at === null ? null : [
                'id' => $this->id,
                'return_date' => $this->returned_at->toDateString(),
                'book_condition' => $this->return_condition?->value,
                'remarks' => $this->return_remarks,
            ],
        ];

        if ($includeBorrower) {
            $data['borrower'] = $this->borrower->only('id', 'name', 'student_id');
        }

        return $data;
    }

    public function daysOverdue(): int
    {
        return $this->isOverdue()
            ? (int) $this->due_at->startOfDay()->diffInDays(now()->startOfDay())
            : 0;
    }
}
