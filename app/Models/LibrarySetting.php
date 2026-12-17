<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Application-wide circulation settings.
 *
 * @property int $id
 * @property int $borrowing_period_days
 */
class LibrarySetting extends Model
{
    public const int DEFAULT_BORROWING_PERIOD_DAYS = 7;

    public const int MAX_BORROWING_PERIOD_DAYS = 90;

    /** @var list<string> */
    protected $fillable = ['borrowing_period_days'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'borrowing_period_days' => 'integer',
        ];
    }

    public static function current(): self
    {
        return static::query()->firstOrCreate(
            ['id' => 1],
            ['borrowing_period_days' => self::DEFAULT_BORROWING_PERIOD_DAYS],
        );
    }
}
