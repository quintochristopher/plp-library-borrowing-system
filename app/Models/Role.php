<?php

namespace App\Models;

use App\Enums\RoleName;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * RBAC role (administrator, librarian, borrower). Each user has exactly one role.
 *
 * @property int $id
 * @property string $name
 * @property string $display_name
 * @property string|null $description
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Role extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'name',
        'display_name',
        'description',
    ];

    /**
     * Users assigned to this role.
     *
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /**
     * Look up a role by its enum value (e.g., Role::findByName(RoleName::Borrower)).
     */
    public static function findByName(RoleName|string $name): ?self
    {
        $value = $name instanceof RoleName ? $name->value : $name;

        return static::query()->where('name', $value)->first();
    }
}
