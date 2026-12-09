<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pivot model connecting `users` and `roles`.
 *
 * @property int $user_role_id
 * @property int $user_id
 * @property int $role_id
 */
class UserRole extends Model
{
    protected $table = 'user_roles';

    protected $primaryKey = 'user_role_id';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = [
        'user_id',
        'role_id',
    ];

    /**
     * The user that owns this role assignment.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    /**
     * The role assigned to the user.
     *
     * @return BelongsTo<Role, $this>
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'role_id', 'role_id');
    }
}
