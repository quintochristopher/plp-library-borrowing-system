<?php

namespace App\Http\Middleware;

use App\Enums\AccountStatus;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ensures only approved/active accounts can access protected routes.
 * Pending, rejected, and deactivated accounts are signed out with an informative message.
 *
 * Usage on routes:
 *   Route::middleware(['auth', 'active'])->group(...);
 */
class EnsureAccountIsActive
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && ! $user->isActive()) {
            if ($user->isPendingApproval() && ! $user->hasVerifiedEmail()
                && $request->routeIs('dashboard') && ! $request->expectsJson()) {
                return redirect()->route('verification.notice');
            }

            $message = match ($user->account_status) {
                AccountStatus::Pending => 'Your registration is still pending approval by the library administrator.',
                AccountStatus::Rejected => 'Your account registration was rejected. Please contact the library administrator.',
                default => 'Your account is inactive. Please contact the library administrator.',
            };

            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            if ($request->expectsJson()) {
                abort(403, $message);
            }

            return redirect()
                ->route('login')
                ->withErrors(['email' => $message]);
        }

        return $next($request);
    }
}
