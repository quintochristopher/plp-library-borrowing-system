<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        // F24/F27: Keep inventory navigation hidden until its route and
        // librarian Gate are wired. Route middleware must also enforce access.
        $canManageInventory = Route::has('librarian.inventory.index')
            && ($user?->can('manage-inventory') ?? false);

        // F30–F32: Report and history destinations each need a registered
        // route and their own access decision. Controllers scope all records.
        $authorizedUrl = fn (string $name, string $ability): ?string => Route::has($name) && ($user?->can($ability) ?? false)
                ? route($name, absolute: false)
                : null;
        $borrowerHistoryUrl = $authorizedUrl('borrower.history.index', 'view-own-borrowing-history');
        $libraryHistoryUrl = $authorizedUrl('admin.history.index', 'view-library-borrowing-history');
        $borrowingReportUrl = $authorizedUrl('admin.reports.borrowing', 'view-library-reports');
        $inventoryReportUrl = $authorizedUrl('admin.reports.inventory', 'view-library-reports');
        $digitalUsageAnalyticsUrl = $authorizedUrl('staff.digital-borrowing', 'view-digital-usage-analytics');
        $auditTrailUrl = $authorizedUrl('admin.audit-trail.index', 'view-audit-logs');
        $loanSettingsUrl = $user?->isAdmin() && Route::has('admin.settings.borrowing.edit')
            ? route('admin.settings.borrowing.edit', absolute: false)
            : null;
        $categoriesUrl = $user?->can('manage-categories') && Route::has('admin.categories.index')
            ? route('admin.categories.index', absolute: false)
            : null;

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
            ],
            'accountsUrl' => $user?->isActive() && $user->isStaff()
                ? route($user->isAdmin() ? 'admin.accounts.index' : 'librarian.borrowers.index', absolute: false)
                : null,
            'accountsLabel' => $user?->isAdmin() ? 'Accounts' : 'Borrowers',
            // Share only capability decisions; controllers and policies still enforce access.
            'capabilities' => [
                'canViewCatalog' => $user?->isActive() && Route::has('books.index'),
                'canManageBooks' => $user?->can('manage-books') ?? false,
                'canManageCategories' => $user?->can('manage-categories') ?? false,
                // PLBS Phase 3.4 (F17–F23): Borrowing navigation and action affordances.
                'canRequestPhysicalBorrowing' => $user?->can('request-physical-borrowing') ?? false,
                'canViewBorrowingRequests' => $user?->can('view-borrowing-requests') ?? false,
                'canManageBorrowing' => $user?->can('manage-borrowing') ?? false,
                'canManageInventory' => $canManageInventory,
                'canViewOwnBorrowingHistory' => $borrowerHistoryUrl !== null,
                'canViewLibraryBorrowingHistory' => $libraryHistoryUrl !== null,
                'canViewLibraryReports' => $borrowingReportUrl !== null || $inventoryReportUrl !== null,
                'canViewDigitalUsageAnalytics' => $digitalUsageAnalyticsUrl !== null,
                'canReviewDigitalBorrowingRequests' => $user?->can('review-digital-borrowing-requests') ?? false,
                'canViewAuditLogs' => $auditTrailUrl !== null,
            ],
            'inventoryUrl' => $canManageInventory
                ? route('librarian.inventory.index', absolute: false)
                : null,
            'borrowerHistoryUrl' => $borrowerHistoryUrl,
            'libraryHistoryUrl' => $libraryHistoryUrl,
            'borrowingReportUrl' => $borrowingReportUrl,
            'inventoryReportUrl' => $inventoryReportUrl,
            'digitalUsageAnalyticsUrl' => $digitalUsageAnalyticsUrl,
            'auditTrailUrl' => $auditTrailUrl,
            'loanSettingsUrl' => $loanSettingsUrl,
            'categoriesUrl' => $categoriesUrl,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
