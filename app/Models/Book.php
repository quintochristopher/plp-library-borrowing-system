<?php

namespace App\Models;

use App\Enums\BorrowingRequestStatus;
use App\Enums\CopyStatus;
use App\Enums\DigitalBorrowingRequestStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/**
 * Master catalog record — ONE row per title.
 *
 * Formats are derived from child records, never duplicated:
 *   physical copies -> `physical_book_copies` (many)
 *   digital PDF     -> `digital_book_files`   (at most one)
 *
 * @property int $id
 * @property int|null $category_id
 * @property string $title
 * @property string $author
 * @property string|null $isbn
 * @property string|null $publisher
 * @property int|null $publication_year
 * @property string|null $description
 * @property string|null $cover_image_path
 * @property list<string>|null $allowed_colleges
 * @property bool $is_confidential
 * @property Carbon|null $archived_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read string|null $cover_url
 * @property-read bool $is_archived
 */
class Book extends Model
{
    use SoftDeletes;
    /** @var list<string> */
    protected $fillable = [
        'category_id',
        'title',
        'author',
        'isbn',
        'publisher',
        'publication_year',
        'description',
        'cover_image_path',
        'allowed_colleges',
        'is_confidential',
        'archived_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'publication_year' => 'integer',
            'allowed_colleges' => 'array',
            'is_confidential' => 'boolean',
            'archived_at' => 'datetime',
        ];
    }

    // -------------------------------------------------------------------------
    // Relationships
    // -------------------------------------------------------------------------

    /**
     * @return BelongsTo<BookCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(BookCategory::class, 'category_id');
    }

    /**
     * Every physical copy of this title (any status).
     *
     * @return HasMany<PhysicalBookCopy, $this>
     */
    public function physicalCopies(): HasMany
    {
        return $this->hasMany(PhysicalBookCopy::class);
    }

    /**
     * Physical copies currently on the shelf and requestable.
     *
     * @return HasMany<PhysicalBookCopy, $this>
     */
    public function availablePhysicalCopies(): HasMany
    {
        return $this->physicalCopies()->where('status', CopyStatus::Available->value);
    }

    /**
     * The single digital PDF of this title (if any).
     *
     * @return HasOne<DigitalBookFile, $this>
     */
    public function digitalFile(): HasOne
    {
        return $this->hasOne(DigitalBookFile::class);
    }

    /**
     * Recorded digital PDF view events for this title.
     *
     * @return HasMany<DigitalBookActivity, $this>
     */
    public function digitalActivities(): HasMany
    {
        return $this->hasMany(DigitalBookActivity::class);
    }

    /**
     * Digital borrowing requests submitted for this title.
     *
     * @return HasMany<DigitalBorrowingRequest, $this>
     */
    public function digitalBorrowingRequests(): HasMany
    {
        return $this->hasMany(DigitalBorrowingRequest::class);
    }

    /**
     * Requests submitted for this title.
     *
     * @return HasMany<BorrowingRequest, $this>
     */
    public function borrowingRequests(): HasMany
    {
        return $this->hasMany(BorrowingRequest::class);
    }

    /**
     * Loans of this title, reached through its physical copies (Most Borrowed report).
     *
     * @return HasManyThrough<BorrowingTransaction, PhysicalBookCopy, $this>
     */
    public function borrowingTransactions(): HasManyThrough
    {
        return $this->hasManyThrough(BorrowingTransaction::class, PhysicalBookCopy::class);
    }

    // -------------------------------------------------------------------------
    // Query Scopes (catalog search & filters)
    // -------------------------------------------------------------------------

    /**
     * Titles visible in the student catalog (not archived).
     *
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNull('archived_at');
    }

    /**
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeArchived(Builder $query): Builder
    {
        return $query->whereNotNull('archived_at');
    }

    /** @param Builder<Book> $query */
    public function scopeArchivable(Builder $query): Builder
    {
        return $query
            ->whereDoesntHave('borrowingRequests', fn (Builder $q) => $q->whereIn('status', [
                BorrowingRequestStatus::Pending,
                BorrowingRequestStatus::Approved,
            ]))
            ->whereDoesntHave('borrowingTransactions', fn (Builder $q) => $q->active())
            ->whereDoesntHave('digitalBorrowingRequests', fn (Builder $q) => $q->where(function (Builder $inner): void {
                $inner->where('status', DigitalBorrowingRequestStatus::Pending)
                    ->orWhere(fn (Builder $active) => $active->activeAccess());
            }));
    }

    /** @return list<string> */
    public function archiveBlockers(): array
    {
        $blockers = [];

        if ($this->borrowingRequests()->whereIn('status', [
            BorrowingRequestStatus::Pending,
            BorrowingRequestStatus::Approved,
        ])->exists()) {
            $blockers[] = 'ongoing physical borrowing requests';
        }

        if ($this->borrowingTransactions()->active()->exists()) {
            $blockers[] = 'active physical circulations';
        }

        if ($this->digitalBorrowingRequests()->where(function (Builder $query): void {
            $query->where('status', DigitalBorrowingRequestStatus::Pending)
                ->orWhere(fn (Builder $active) => $active->activeAccess());
        })->exists()) {
            $blockers[] = 'ongoing digital borrowing requests or active digital access';
        }

        return $blockers;
    }

    public function canBeArchived(): bool
    {
        return $this->archiveBlockers() === [];
    }

    /** @param Builder<Book> $query */
    public function scopeWithoutBorrowingOrUsageHistory(Builder $query): Builder
    {
        return $query->whereDoesntHave('borrowingRequests')
            ->whereDoesntHave('borrowingTransactions')
            ->whereDoesntHave('digitalBorrowingRequests')
            ->whereDoesntHave('digitalActivities');
    }

    /**
     * Search by title, author, ISBN, publisher, or category name.
     *
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = trim((string) $term);

        if ($term === '') {
            return $query;
        }

        $like = '%'.mb_strtolower($term).'%';

        return $query->where(function (Builder $q) use ($like) {
            $q->whereRaw('LOWER(title) LIKE ?', [$like])
                ->orWhereRaw('LOWER(author) LIKE ?', [$like])
                ->orWhereRaw('LOWER(isbn) LIKE ?', [$like])
                ->orWhereRaw('LOWER(publisher) LIKE ?', [$like])
                ->orWhereHas('category', fn (Builder $c) => $c->whereRaw('LOWER(name) LIKE ?', [$like]));
        });
    }

    /**
     * Titles that have at least one physical copy (any status).
     *
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeHasPhysicalFormat(Builder $query): Builder
    {
        return $query->whereHas('physicalCopies');
    }

    /**
     * Titles that have a downloadable PDF.
     *
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeHasDigitalFormat(Builder $query): Builder
    {
        return $query->whereHas('digitalFile');
    }

    /**
     * Titles with at least one physical copy on the shelf right now.
     *
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeAvailableForRequest(Builder $query): Builder
    {
        return $query->whereHas('availablePhysicalCopies');
    }

    /**
     * Eager-load the counts and digital file the catalog cards/details need.
     *
     * @param  Builder<Book>  $query
     * @return Builder<Book>
     */
    public function scopeWithCatalogAvailability(Builder $query): Builder
    {
        return $query
            ->with(['category', 'digitalFile'])
            ->withCount([
                'physicalCopies as total_copies',
                'availablePhysicalCopies as available_copies',
            ]);
    }

    // -------------------------------------------------------------------------
    // Accessors & helpers (front-end action rules)
    // -------------------------------------------------------------------------

    public function getCoverUrlAttribute(): ?string
    {
        $path = trim((string) $this->cover_image_path);

        if ($path === '') {
            return null;
        }

        $normalizedPath = ltrim($path, '/');

        if (str_starts_with($normalizedPath, 'assets/covers/')) {
            $normalizedPath = 'book-covers/'.substr($normalizedPath, strlen('assets/covers/'));
        } elseif (in_array($normalizedPath, ['clean_code.jpg', 'dsa.jpg', 'history.jpg', 'psych.jpg', 'discrete.jfif'], true)) {
            $normalizedPath = 'book-covers/'.$normalizedPath;
        }

        if (! Storage::disk('public')->exists($normalizedPath)) {
            return null;
        }

        return Storage::disk('public')->url($normalizedPath);
    }

    public function getIsArchivedAttribute(): bool
    {
        return $this->archived_at !== null;
    }

    public function hasPhysicalFormat(): bool
    {
        return $this->physicalCopies()->exists();
    }

    public function hasDigitalFormat(): bool
    {
        return $this->digitalFile()->exists();
    }

    /**
     * "Request Book" is shown only for active titles with an available copy.
     */
    public function canBeRequested(): bool
    {
        return ! $this->is_archived && $this->availablePhysicalCopies()->exists();
    }

    /**
     * Digital PDF is available for viewing/digital borrowing when active and on disk.
     */
    public function hasViewableDigitalFile(): bool
    {
        return ! $this->is_archived && ($this->digitalFile?->existsOnDisk() ?? false);
    }
}
