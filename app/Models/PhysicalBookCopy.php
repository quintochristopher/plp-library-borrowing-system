<?php

namespace App\Models;

use App\Enums\BookCondition;
use App\Enums\BorrowingTransactionStatus;
use App\Enums\CopyStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * One physical copy of a catalog title, identified by its accession number.
 *
 * @property int $id
 * @property int $book_id
 * @property string $accession_number
 * @property CopyStatus $status
 * @property string|null $notes
 * @property bool $repair_flagged
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class PhysicalBookCopy extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'book_id',
        'accession_number',
        'status',
        'notes',
        'repair_flagged',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => CopyStatus::class,
            'repair_flagged' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Book, $this>
     */
    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class);
    }

    /**
     * Requests for which this copy was reserved.
     *
     * @return HasMany<BorrowingRequest, $this>
     */
    public function borrowingRequests(): HasMany
    {
        return $this->hasMany(BorrowingRequest::class);
    }

    /**
     * Full loan history of this copy.
     *
     * @return HasMany<BorrowingTransaction, $this>
     */
    public function borrowingTransactions(): HasMany
    {
        return $this->hasMany(BorrowingTransaction::class);
    }

    /**
     * The loan currently holding this copy (if borrowed).
     *
     * @return HasOne<BorrowingTransaction, $this>
     */
    public function activeTransaction(): HasOne
    {
        return $this->hasOne(BorrowingTransaction::class)
            ->where('status', BorrowingTransactionStatus::Borrowed->value);
    }

    /**
     * @param  Builder<PhysicalBookCopy>  $query
     * @return Builder<PhysicalBookCopy>
     */
    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('status', CopyStatus::Available->value);
    }

    public function isAvailable(): bool
    {
        return $this->status === CopyStatus::Available;
    }

    public function condition(): BookCondition
    {
        return match ($this->status) {
            CopyStatus::Damaged => BookCondition::Damaged,
            CopyStatus::Lost => BookCondition::Lost,
            default => BookCondition::Good,
        };
    }
}
