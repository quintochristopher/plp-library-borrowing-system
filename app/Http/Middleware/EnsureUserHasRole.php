<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Role-Based Access Control (RBAC) middleware (Feature F3, Business Rule R2).
 *
 * Usage on routes:
 *   Route::middleware(['auth', 'active', 'role:librarian,administrator'])->group(...);
 *   Route::middleware(['auth', 'active', 'role:student'])->group(...);
 */
class EnsureUserHasRole
{
    /**
     * Allow the request only if the authenticated user has at least one of the allowed roles.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        // Business Rule R1: user must be authenticated
        if ($user === null) {
            abort(401, 'Authentication required.');
        }

        // Business Rule R2: user must hold one of the permitted roles for this route
        if (! $user->hasAnyRole(array_values($roles))) {
            abort(403, 'You do not have permission to access this resource.');
        }

        return $next($request);
    }
}
