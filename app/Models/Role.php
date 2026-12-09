<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * System role used for Role-Based Access Control (Feature F3, Business Rule R2).
 *
 * @property int $role_id
 * @property string $role_name
 * @property string|null $description
 */
class Role extends Model
{
    protected $table = 'roles';

    protected $primaryKey = 'role_id';

    /**
     * The `roles` table does not have `created_at` / `updated_at` columns in the SDD.
     */
    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'role_name',
        'description',
    ];

    /**
     * Users assigned to this role via the `user_roles` pivot table.
     *
     * @return BelongsToMany<User, $this>
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_roles', 'role_id', 'user_id');
    }
}
