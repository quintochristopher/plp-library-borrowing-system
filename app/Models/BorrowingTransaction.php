<?php

namespace App\Models;

use App\Enums\BorrowingTransactionStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * Actual borrowing transaction created when a librarian releases a physical
 * book copy to a borrower (Features F20–F23, F30, F34–F35).
 *
 * @property int $transaction_id
 * @property int $request_id
 * @property int $borrower_id
 * @property int $copy_id
 * @property Carbon $borrow_date
 * @property Carbon $due_date
 * @property BorrowingTransactionStatus $transaction_status
 */
class BorrowingTransaction extends Model
{
    protected $table = 'borrowing_transactions';

    protected $primaryKey = 'transaction_id';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'request_id',
        'borrower_id',
        'copy_id',
        'borrow_date',
        'due_date',
        'transaction_status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'borrow_date' => 'datetime',
            'due_date' => 'datetime',
            'transaction_status' => BorrowingTransactionStatus::class,
        ];
    }

    /**
     * The approved borrowing request that led to this transaction.
     *
     * @return BelongsTo<BorrowingRequest, $this>
     */
    public function request(): BelongsTo
    {
        return $this->belongsTo(BorrowingRequest::class, 'request_id', 'request_id');
    }

    /**
     * The borrower who currently has (or had) the book.
     *
     * @return BelongsTo<User, $this>
     */
    public function borrower(): BelongsTo
    {
        return $this->belongsTo(User::class, 'borrower_id', 'user_id');
    }

    /**
     * The specific physical copy that was released.
     *
     * @return BelongsTo<PhysicalBookCopy, $this>
     */
    public function copy(): BelongsTo
    {
        return $this->belongsTo(PhysicalBookCopy::class, 'copy_id', 'copy_id');
    }

    /**
     * The return record created once the physical copy is brought back.
     *
     * @return HasOne<BookReturn, $this>
     */
    public function bookReturn(): HasOne
    {
        return $this->hasOne(BookReturn::class, 'transaction_id', 'transaction_id');
    }

    // -------------------------------------------------------------------------
    // Overdue & Status Helpers (Business Rule R14)
    // -------------------------------------------------------------------------

    /**
     * Determine if this transaction is overdue: due date has passed and not yet returned.
     */
    public function isOverdue(): bool
    {
        if ($this->transaction_status === BorrowingTransactionStatus::Returned) {
            return false;
        }

        return $this->due_date->isPast();
    }

    /**
     * Scope to active (not yet returned) borrowing transactions.
     *
     * @param  Builder<BorrowingTransaction>  $query
     * @return Builder<BorrowingTransaction>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->whereIn('transaction_status', [
            BorrowingTransactionStatus::Borrowed->value,
            BorrowingTransactionStatus::Overdue->value,
        ]);
    }

    /**
     * Scope to transactions whose due date has passed and are not yet returned.
     *
     * @param  Builder<BorrowingTransaction>  $query
     * @return Builder<BorrowingTransaction>
     */
    public function scopeOverdue(Builder $query): Builder
    {
        return $query
            ->where('transaction_status', '!=', BorrowingTransactionStatus::Returned->value)
            ->where('due_date', '<', now());
    }
}
