<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StudentDashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        return Inertia::render('student/dashboard', [
            'dashboardData' => $this->borrowerDashboard($request->user()),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function borrowerDashboard(User $user): array
    {
        $requests = $user->borrowingRequests()->getQuery();
        $loans = BorrowingTransaction::query()->whereHas(
            'request',
            fn (Builder $query) => $query->whereBelongsTo($user, 'borrower'),
        );

        return [
            'variant' => 'borrower',
            'summary' => [
                'pending_requests' => (clone $requests)->pending()->count(),
                'approved_unreleased' => (clone $requests)->readyForPickup()->count(),
                'active_loans' => (clone $loans)->active()->count(),
                'overdue_loans' => (clone $loans)->overdue()->count(),
            ],
            'stats' => [
                'total_loans' => (clone $loans)->count(),
                'returned' => (clone $loans)->returned()->count(),
                'total_requests' => (clone $requests)->count(),
            ],
            'recentRequests' => (clone $requests)->with('book')
                ->latest('requested_at')->orderByDesc('id')->limit(4)->get()
                ->map(fn (BorrowingRequest $borrowingRequest): array => [
                    'id' => $borrowingRequest->getKey(),
                    'book' => $borrowingRequest->book->only('id', 'title', 'author', 'cover_url'),
                    'status' => $borrowingRequest->status->value,
                    'requested_at' => $borrowingRequest->requested_at->toDateString(),
                ])->values()->all(),
            'newArrivals' => Book::query()->active()->latest()->orderByDesc('id')->limit(5)->get()
                ->map(fn (Book $book): array => $book->only('id', 'title', 'author', 'cover_url'))
                ->values()->all(),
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
                        'cover_url' => $loan->book->cover_url,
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
                        'cover_url' => $borrowingRequest->book->cover_url,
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
}
