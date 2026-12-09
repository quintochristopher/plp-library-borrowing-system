<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Category used to organize and filter library books (Feature F8, F11).
 *
 * @property int $category_id
 * @property string $category_name
 * @property string|null $description
 */
class BookCategory extends Model
{
    protected $table = 'book_categories';

    protected $primaryKey = 'category_id';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'category_name',
        'description',
    ];

    /**
     * All books that belong to this category.
     *
     * @return HasMany<Book, $this>
     */
    public function books(): HasMany
    {
        return $this->hasMany(Book::class, 'category_id', 'category_id');
    }
}
