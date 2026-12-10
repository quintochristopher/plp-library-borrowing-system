<?php

namespace App\Http\Controllers;

use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\User;
use App\Services\InventoryService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, InventoryService $inventory): Response
    {
        $user = $request->user();

        $dashboardData = match (true) {
            $user->isStaff() => $this->staffDashboard($inventory),
            $user->isBorrower() => $this->borrowerDashboard($user),
            default => null,
        };

        return Inertia::render('dashboard', ['dashboardData' => $dashboardData]);
    }

    private function borrowerDashboard(User $user): array
    {
        $requests = $user->borrowingRequests()->getQuery();
        $loans = BorrowingTransaction::query()->whereHas(
            'request',
            fn (Builder $query) => $query->whereBelongsTo($user, 'borrower'),
        );

        return [
            'variant' => 'borrower',
            'summary' => $this->borrowingSummary($requests, $loans),
            'links' => [
                'catalog' => route('books.index', absolute: false),
                'requests' => route('borrower.requests.index', absolute: false),
                'history' => route('borrower.history.index', absolute: false),
            ],
            'dueLoans' => $loans->active()->with('book')
                ->orderBy('due_at')
                ->orderBy('id')
                ->get()
                ->map(fn (BorrowingTransaction $loan): array => [
                    'id' => $loan->getKey(),
                    'book' => [
                        'id' => $loan->book->getKey(),
                        'title' => $loan->book->title,
                        'author' => $loan->book->author,
                    ],
                    'due_date' => $loan->due_at->toDateString(),
                    'transaction_status' => $loan->isOverdue() ? 'overdue' : $loan->status->value,
                ]),
        ];
    }

    private function staffDashboard(InventoryService $inventory): array
    {
        return [
            'variant' => 'staff',
            'summary' => $this->borrowingSummary(BorrowingRequest::query(), BorrowingTransaction::query()),
            'inventory' => $inventory->statusSummary(),
            'links' => [
                'requests' => route('librarian.requests.index', absolute: false),
                'circulation' => route('librarian.circulation.index', absolute: false),
                'activeLoans' => route('librarian.circulation.index', ['tab' => 'return'], absolute: false),
                'overdue' => route('librarian.circulation.index', ['tab' => 'return', 'timing' => 'overdue'], absolute: false),
            ],
        ];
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
