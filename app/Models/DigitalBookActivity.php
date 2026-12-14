<?php

namespace App\Models;

use App\Enums\DigitalActivityType;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A single recorded digital book view or PDF download event.
 *
 * @property int $id
 * @property int $user_id
 * @property int $book_id
 * @property int|null $digital_book_file_id
 * @property DigitalActivityType $activity_type
 * @property Carbon $occurred_at
 * @property string|null $ip_address
 * @property string|null $user_agent
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 * @property-read Book $book
 * @property-read DigitalBookFile|null $digitalFile
 */
class DigitalBookActivity extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'user_id',
        'book_id',
        'digital_book_file_id',
        'activity_type',
        'occurred_at',
        'ip_address',
        'user_agent',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'activity_type' => DigitalActivityType::class,
            'occurred_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Book, $this>
     */
    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class);
    }

    /**
     * @return BelongsTo<DigitalBookFile, $this>
     */
    public function digitalFile(): BelongsTo
    {
        return $this->belongsTo(DigitalBookFile::class, 'digital_book_file_id');
    }

    /**
     * @param  Builder<DigitalBookActivity>  $query
     * @return Builder<DigitalBookActivity>
     */
    public function scopeViews(Builder $query): Builder
    {
        return $query->where('activity_type', DigitalActivityType::View->value);
    }

    /**
     * @param  Builder<DigitalBookActivity>  $query
     * @return Builder<DigitalBookActivity>
     */
    public function scopeDownloads(Builder $query): Builder
    {
        return $query->where('activity_type', DigitalActivityType::Download->value);
    }

    /**
     * @param  Builder<DigitalBookActivity>  $query
     * @return Builder<DigitalBookActivity>
     */
    public function scopeOfType(Builder $query, DigitalActivityType|string $type): Builder
    {
        $value = $type instanceof DigitalActivityType ? $type->value : $type;

        return $query->where('activity_type', $value);
    }

    /**
     * @param  Builder<DigitalBookActivity>  $query
     * @return Builder<DigitalBookActivity>
     */
    public function scopeOccurredBetween(Builder $query, CarbonInterface $start, CarbonInterface $end): Builder
    {
        return $query->where('occurred_at', '>=', $start)
            ->where('occurred_at', '<=', $end);
    }
}
