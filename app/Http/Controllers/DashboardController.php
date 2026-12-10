<?php

namespace App\Http\Controllers;

use App\Enums\CopyStatus;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        $dashboardData = match (true) {
            $user->isStaff() => $this->staffDashboard(),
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

    private function staffDashboard(): array
    {
        $counts = PhysicalBookCopy::query()->toBase()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $inventory = ['total' => (int) $counts->sum()];
        foreach (CopyStatus::cases() as $status) {
            $inventory[$status->value] = (int) $counts->get($status->value, 0);
        }

        return [
            'variant' => 'staff',
            'summary' => $this->borrowingSummary(BorrowingRequest::query(), BorrowingTransaction::query()),
            'inventory' => $inventory,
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
