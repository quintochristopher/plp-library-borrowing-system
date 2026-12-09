<?php

namespace App\Models;

use App\Enums\BookStatus;
use App\Enums\CopyStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Bibliographic record for a library book (both physical and digital versions
 * attach to this parent record via `physical_book_copies` and `digital_book_files`).
 *
 * @property int $book_id
 * @property int $category_id
 * @property string $title
 * @property string $author
 * @property string|null $publisher
 * @property string|null $isbn
 * @property int|null $publication_year
 * @property string|null $description
 * @property BookStatus $book_status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Book extends Model
{
    protected $table = 'books';

    protected $primaryKey = 'book_id';

    /** @var list<string> */
    protected $fillable = [
        'category_id',
        'title',
        'author',
        'publisher',
        'isbn',
        'publication_year',
        'description',
        'book_status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'publication_year' => 'integer',
            'book_status' => BookStatus::class,
        ];
    }

    // -------------------------------------------------------------------------
    // Relationships
    // -------------------------------------------------------------------------

    /**
     * Category this book belongs to.
     *
     * @return BelongsTo<BookCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(BookCategory::class, 'category_id', 'category_id');
    }

    /**
     * Digital files (e.g., PDFs) attached to this book.
     *
     * @return HasMany<DigitalBookFile, $this>
     */
    public function digitalBookFiles(): HasMany
    {
        return $this->hasMany(DigitalBookFile::class, 'book_id', 'book_id');
    }

    /**
     * All physical copies of this book (including borrowed, damaged, or lost).
     *
     * @return HasMany<PhysicalBookCopy, $this>
     */
    public function physicalBookCopies(): HasMany
    {
        return $this->hasMany(PhysicalBookCopy::class, 'book_id', 'book_id');
    }

    /**
     * Only the physical copies currently available for borrowing (Business Rule R16).
     *
     * @return HasMany<PhysicalBookCopy, $this>
     */
    public function availablePhysicalCopies(): HasMany
    {
        return $this->physicalBookCopies()->where('copy_status', CopyStatus::Available->value);
    }

    /**
     * All borrowing requests submitted for this book.
     *
     * @return HasMany<BorrowingRequest, $this>
     */
    public function borrowingRequests(): HasMany
    {
        return $this->hasMany(BorrowingRequest::class, 'book_id', 'book_id');
    }

    // -------------------------------------------------------------------------
    // Query Scopes
    // -------------------------------------------------------------------------

    /**
     * Scope query to only active (non-archived) books.
     * Usage: Book::active()->get();
     *
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('book_status', BookStatus::Active->value);
    }
}
