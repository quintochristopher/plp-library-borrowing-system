<?php

namespace App\Http\Controllers;

use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use App\Services\DashboardAnalytics;
use App\Services\InventoryService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, InventoryService $inventory, DashboardAnalytics $analytics): Response
    {
        $isAdmin = $request->user()->isAdmin();
        $dashboardData = [
            'variant' => 'staff',
            'summary' => $this->borrowingSummary(
                BorrowingRequest::query(),
                BorrowingTransaction::query(),
            ),
            'inventory' => $inventory->statusSummary($isAdmin
                ? PhysicalBookCopy::query()->whereHas('book', fn (Builder $books) => $books->active())
                : null),
            'links' => [
                'requests' => route('librarian.requests.index', absolute: false),
                'circulation' => route('librarian.circulation.index', absolute: false),
                'activeLoans' => route('librarian.circulation.index', ['tab' => 'return'], absolute: false),
                'overdue' => route('librarian.circulation.index', ['tab' => 'return', 'timing' => 'overdue'], absolute: false),
            ],
        ];

        if ($isAdmin) {
            $dashboardData['admin'] = $analytics->data();
        }

        return Inertia::render('staff/dashboard', ['dashboardData' => $dashboardData]);
    }

    /**
     * @param  Builder<BorrowingRequest>  $requests
     * @param  Builder<BorrowingTransaction>  $loans
     * @return array{pending_requests: int, approved_unreleased: int, active_loans: int, overdue_loans: int}
     */
    private function borrowingSummary(Builder $requests, Builder $loans): array
    {
        return [
            'pending_requests' => (clone $requests)->pending()->count(),
            'approved_unreleased' => (clone $requests)->readyForPickup()->count(),
            'active_loans' => (clone $loans)->active()->count(),
            'overdue_loans' => (clone $loans)->overdue()->count(),
        ];
    }
}
