<?php

namespace App\Models;

use App\Enums\BookCondition;
use App\Enums\CopyStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Individual physical copy of a library book tracked by its unique `accession_number`
 * (Features F24–F27).
 *
 * @property int $copy_id
 * @property int $book_id
 * @property string $accession_number
 * @property CopyStatus $copy_status
 * @property BookCondition $condition
 * @property Carbon $created_at
 */
class PhysicalBookCopy extends Model
{
    protected $table = 'physical_book_copies';

    protected $primaryKey = 'copy_id';

    /**
     * Only `created_at` exists on this table (no `updated_at`), so we disable
     * automatic Laravel timestamps and cast `created_at` manually.
     */
    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'book_id',
        'accession_number',
        'copy_status',
        'condition',
        'created_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'copy_status' => CopyStatus::class,
            'condition' => BookCondition::class,
            'created_at' => 'datetime',
        ];
    }

    /**
     * The parent book this physical copy belongs to.
     *
     * @return BelongsTo<Book, $this>
     */
    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class, 'book_id', 'book_id');
    }

    /**
     * Borrowing transactions where this specific physical copy was released.
     *
     * @return HasMany<BorrowingTransaction, $this>
     */
    public function borrowingTransactions(): HasMany
    {
        return $this->hasMany(BorrowingTransaction::class, 'copy_id', 'copy_id');
    }

    /**
     * Scope to only copies that can be borrowed (Business Rule R16).
     * Usage: PhysicalBookCopy::available()->get();
     *
     * @param  Builder<PhysicalBookCopy>  $query
     * @return Builder<PhysicalBookCopy>
     */
    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('copy_status', CopyStatus::Available->value);
    }

    /**
     * Check whether this specific copy is currently available for borrowing.
     */
    public function isAvailable(): bool
    {
        return $this->copy_status === CopyStatus::Available;
    }
}
