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
                'pendingRequests' => route('borrower.requests.index', ['status' => 'pending'], absolute: false),
                'readyForPickup' => route('borrower.requests.index', ['status' => 'approved'], absolute: false),
                'history' => route('borrower.history.index', absolute: false),
                'overdueLoans' => route('borrower.history.index', ['status' => 'overdue'], absolute: false),
            ],
            'dueLoans' => (clone $loans)->active()->with(['book', 'copy'])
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
                    'copy' => $loan->copy ? [
                        'accession_number' => $loan->copy->accession_number,
                    ] : null,
                    'due_date' => $loan->due_at->toDateString(),
                    'transaction_status' => $loan->isOverdue() ? 'overdue' : $loan->status->value,
                    'overdue_days' => $loan->daysOverdue(),
                ])
                ->values()
                ->all(),
            'readyForPickup' => (clone $requests)->readyForPickup()->with(['book', 'copy'])
                ->orderByRaw('pickup_deadline is null')
                ->orderBy('pickup_deadline')
                ->orderBy('reviewed_at')
                ->orderBy('id')
                ->get()
                ->map(fn (BorrowingRequest $borrowingRequest): array => [
                    'id' => $borrowingRequest->getKey(),
                    'book' => [
                        'id' => $borrowingRequest->book->getKey(),
                        'title' => $borrowingRequest->book->title,
                        'author' => $borrowingRequest->book->author,
                    ],
                    'copy' => $borrowingRequest->copy ? [
                        'accession_number' => $borrowingRequest->copy->accession_number,
                    ] : null,
                    'pickup_deadline' => $borrowingRequest->pickup_deadline?->toDateString(),
                    'approved_at' => $borrowingRequest->reviewed_at?->toDateString(),
                ])
                ->values()
                ->all(),
        ];
    }

    private function staffDashboard(InventoryService $inventory): array
    {
        return [
        $dashboardData = [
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
