<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ensures deactivated user accounts cannot access protected routes (Features F1 & F4).
 *
 * Usage on routes:
 *   Route::middleware(['auth', 'active'])->group(...);
 */
class EnsureAccountIsActive
{
    /**
     * Block inactive accounts by logging them out and returning them to login.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && ! $user->isActive()) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            if ($request->expectsJson()) {
                abort(403, 'Your account is inactive. Please contact the library administrator.');
            }

            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Your account is inactive. Please contact the library administrator.']);
        }

        return $next($request);
    }
}
