<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Audit log recording whenever a borrower opens a digital book file (Feature F16).
 *
 * @property int $access_id
 * @property int $borrower_id
 * @property int $digital_file_id
 * @property Carbon $accessed_at
 */
class DigitalAccessRecord extends Model
{
    protected $table = 'digital_access_records';

    protected $primaryKey = 'access_id';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'borrower_id',
        'digital_file_id',
        'accessed_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'accessed_at' => 'datetime',
        ];
    }

    /**
     * The borrower who opened the digital book.
     *
     * @return BelongsTo<User, $this>
     */
    public function borrower(): BelongsTo
    {
        return $this->belongsTo(User::class, 'borrower_id', 'user_id');
    }

    /**
     * The digital file that was accessed.
     *
     * @return BelongsTo<DigitalBookFile, $this>
     */
    public function digitalBookFile(): BelongsTo
    {
        return $this->belongsTo(DigitalBookFile::class, 'digital_file_id', 'digital_file_id');
    }
}
