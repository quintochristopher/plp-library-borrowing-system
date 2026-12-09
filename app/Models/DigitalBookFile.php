<?php

namespace App\Models;

use App\Enums\DigitalAccessStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Digital book file (e.g., PDF) linked to a parent `Book` record (Features F12–F16).
 *
 * @property int $digital_file_id
 * @property int $book_id
 * @property string $file_name
 * @property string $file_path
 * @property string $file_format
 * @property DigitalAccessStatus $access_status
 * @property Carbon $uploaded_at
 */
class DigitalBookFile extends Model
{
    protected $table = 'digital_book_files';

    protected $primaryKey = 'digital_file_id';

    /**
     * Uses a single `uploaded_at` column instead of Laravel's `created_at`/`updated_at`.
     */
    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'book_id',
        'file_name',
        'file_path',
        'file_format',
        'access_status',
        'uploaded_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'access_status' => DigitalAccessStatus::class,
            'uploaded_at' => 'datetime',
        ];
    }

    /**
     * The parent book this digital file belongs to.
     *
     * @return BelongsTo<Book, $this>
     */
    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class, 'book_id', 'book_id');
    }

    /**
     * Borrower access logs for this digital file.
     *
     * @return HasMany<DigitalAccessRecord, $this>
     */
    public function accessRecords(): HasMany
    {
        return $this->hasMany(DigitalAccessRecord::class, 'digital_file_id', 'digital_file_id');
    }

    /**
     * Check if borrowers are currently allowed to open this file.
     */
    public function isAvailable(): bool
    {
        return $this->access_status === DigitalAccessStatus::Available;
    }
}
