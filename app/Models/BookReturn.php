<?php

namespace App\Models;

use App\Enums\BookCondition;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Records the return of a borrowed physical book and its inspected condition
 * (Features F22 & F26, Business Rules R12 & R13).
 *
 * @property int $return_id
 * @property int $transaction_id
 * @property int $received_by
 * @property Carbon $return_date
 * @property BookCondition $book_condition
 * @property string|null $remarks
 */
class BookReturn extends Model
{
    protected $table = 'book_returns';

    protected $primaryKey = 'return_id';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'transaction_id',
        'received_by',
        'return_date',
        'book_condition',
        'remarks',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'return_date' => 'datetime',
            'book_condition' => BookCondition::class,
        ];
    }

    /**
     * The borrowing transaction completed by this return.
     *
     * @return BelongsTo<BorrowingTransaction, $this>
     */
    public function transaction(): BelongsTo
    {
        return $this->belongsTo(BorrowingTransaction::class, 'transaction_id', 'transaction_id');
    }

    /**
     * The librarian who received and inspected the returned book.
     *
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by', 'user_id');
    }
}
