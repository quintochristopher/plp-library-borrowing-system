<?php

namespace App\Providers;

use App\Listeners\AuditAuthenticationSubscriber;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        Gate::define('manage-books', fn (User $user) => $user->isStaff());
        Gate::define('write-books', fn (User $user) => $user->isAdmin());
        Gate::define('archive-books', fn (User $user) => $user->isStaff());
        Gate::define('manage-categories', fn (User $user) => $user->isAdmin());
        Gate::define('manage-inventory', fn (User $user) => $user->isLibrarian());
        Gate::define('request-physical-borrowing', fn (User $user) => $user->isBorrower());
        Gate::define('request-digital-borrowing', fn (User $user) => $user->isBorrower());
        Gate::define('view-borrowing-requests', fn (User $user) => $user->isBorrower());
        Gate::define('manage-borrowing', fn (User $user) => $user->isStaff());
        Gate::define('view-own-borrowing-history', fn (User $user) => $user->isBorrower());
        Gate::define('view-library-borrowing-history', fn (User $user) => $user->isAdmin());
        Gate::define('view-library-reports', fn (User $user) => $user->isAdmin());
        Gate::define('view-digital-usage-analytics', fn (User $user) => $user->isStaff());
        Gate::define('review-digital-borrowing-requests', fn (User $user) => $user->isStaff());
        Gate::define('view-audit-logs', fn (User $user) => $user->isAdmin());

        Event::subscribe(AuditAuthenticationSubscriber::class);
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
