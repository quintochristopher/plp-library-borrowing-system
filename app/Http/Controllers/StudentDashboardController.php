<?php

namespace App\Http\Controllers;

use App\Enums\BorrowingRequestStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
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

    public function notifications(Request $request): JsonResponse
    {
        $borrower = $request->user();
        $borrowerLoans = $this->borrowerLoans($borrower);
        $loans = (clone $borrowerLoans)->with('book:books.id,books.title')
            ->orderBy('due_at')->orderBy('id')->limit(3);
        $loanData = fn (BorrowingTransaction $loan): array => [
            'id' => $loan->id,
            'title' => $loan->book->title,
            'dueDate' => $loan->due_at->toDateString(),
            'overdueDays' => $loan->daysOverdue(),
        ];
        $overdue = (clone $loans)->overdue()->get()->map($loanData);
        $upcoming = (clone $loans)->notOverdue()->get()->map($loanData);

        $requests = $borrower->borrowingRequests()->with('book:id,title')
            ->latest('updated_at')->orderByDesc('id')->limit(3)->get()
            ->map(fn (BorrowingRequest $loanRequest): array => [
                'id' => $loanRequest->id,
                'title' => $loanRequest->book->title,
                'status' => $loanRequest->status->value,
                'pickupDeadline' => $loanRequest->status === BorrowingRequestStatus::Approved
                    ? $loanRequest->pickup_deadline?->toDateString()
                    : null,
                'href' => route('borrower.requests.index', ['status' => $loanRequest->status->value], absolute: false),
            ]);

        return response()->json([
            'overdueLoans' => [
                'items' => $overdue,
                'href' => route('borrower.history.index', ['status' => 'overdue'], absolute: false),
            ],
            'upcomingLoans' => [
                'items' => $upcoming,
                'href' => route('borrower.history.index', ['status' => 'borrowed'], absolute: false),
            ],
            'requests' => $requests,
            'requestsUrl' => route('borrower.requests.index', absolute: false),
            'activity' => [
                'reviewed' => $this->latestActivity($borrower->borrowingRequests()->getQuery(), 'reviewed_at'),
                'released' => $this->latestActivity(clone $borrowerLoans, 'released_at'),
                'overdue' => $this->latestActivity((clone $borrowerLoans)->overdue(), 'due_at'),
            ],
        ])->header('Cache-Control', 'private, no-store');
    }

    /**
     * @template TModel of BorrowingRequest|BorrowingTransaction
     *
     * @param  Builder<TModel>  $query
     * @return array{timestamp: int, id: int}|null
     */
    private function latestActivity(Builder $query, string $column): ?array
    {
        $record = $query->whereNotNull($column)->latest($column)->orderByDesc('id')->first(['id', $column]);

        return $record === null ? null : [
            'timestamp' => $record->getAttribute($column)->getTimestamp(),
            'id' => $record->id,
        ];
    }

    /** @return Builder<BorrowingTransaction> */
    private function borrowerLoans(User $user): Builder
    {
        return BorrowingTransaction::query()->whereHas(
            'request',
            fn (Builder $query) => $query->whereBelongsTo($user, 'borrower'),
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function borrowerDashboard(User $user): array
    {
        $requests = $user->borrowingRequests()->getQuery();
        $loans = $this->borrowerLoans($user);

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
