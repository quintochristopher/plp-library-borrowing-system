<?php

namespace App\Http\Controllers;

use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Services\InventoryService;
use Illuminate\Database\Eloquent\Builder;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(InventoryService $inventory): Response
    {
        $dashboardData = [
            'variant' => 'staff',
            'summary' => $this->borrowingSummary(
                BorrowingRequest::query(),
                BorrowingTransaction::query(),
            ),
            'inventory' => $inventory->statusSummary(),
            'links' => [
                'requests' => route('librarian.requests.index', absolute: false),
                'circulation' => route('librarian.circulation.index', absolute: false),
                'activeLoans' => route('librarian.circulation.index', ['tab' => 'return'], absolute: false),
                'overdue' => route('librarian.circulation.index', ['tab' => 'return', 'timing' => 'overdue'], absolute: false),
            ],
        ];

        return Inertia::render('staff/dashboard', ['dashboardData' => $dashboardData]);
    }

    /**
     * @param  Builder<BorrowingRequest>  $requests
     * @param  Builder<BorrowingTransaction>  $loans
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
