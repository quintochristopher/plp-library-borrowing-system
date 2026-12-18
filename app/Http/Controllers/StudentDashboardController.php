<?php

namespace App\Http\Controllers;

use App\Enums\BorrowingRequestStatus;
use App\Enums\DigitalBorrowingRequestStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\DigitalBorrowingRequest;
use App\Models\User;
use App\Services\BookAccessService;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Inertia\Inertia;
use Inertia\Response;

class StudentDashboardController extends Controller
{
    public function __invoke(Request $request, BookAccessService $bookAccess): Response
    {
        return Inertia::render('student/dashboard', [
            'dashboardData' => $this->borrowerDashboard($request->user(), $bookAccess),
        ]);
    }

    public function notifications(Request $request): JsonResponse
    {
        $borrower = $request->user();
        $now = now();
        $eventsSince = $now->copy()->subDays(30);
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
            'events' => $this->notificationEvents($borrower, clone $borrowerLoans, $now, $eventsSince),
            'eventsSince' => $eventsSince->getTimestamp(),
            'activity' => [
                'reviewed' => $this->latestActivity($borrower->borrowingRequests()->getQuery(), 'reviewed_at'),
                'released' => $this->latestActivity(clone $borrowerLoans, 'released_at'),
                'overdue' => $this->latestActivity((clone $borrowerLoans)->overdue(), 'due_at'),
            ],
        ])->header('Cache-Control', 'private, no-store');
    }

    public function notificationHistory(Request $request): JsonResponse
    {
        $borrower = $request->user();
        $now = now();
        $since = $now->copy()->subDays(30);
        $loans = $this->borrowerLoans($borrower);
        $events = $this->notificationEvents($borrower, clone $loans, $now, $since);
        $requestsUrl = route('borrower.requests.index', absolute: false);
        $historyUrl = route('borrower.history.index', absolute: false);
        $overdueUrl = route('borrower.history.index', ['status' => 'overdue'], absolute: false);

        $requests = $borrower->borrowingRequests()->with('book:id,title')
            ->where(fn (Builder $query) => $query->whereBetween('requested_at', [$since, $now])
                ->orWhereBetween('reviewed_at', [$since, $now]))
            ->get();
        foreach ($requests as $item) {
            if ($item->requested_at >= $since && $item->requested_at <= $now) {
                $events[] = $this->notificationEvent('physical_submitted', $item, $item->requested_at, $requestsUrl);
            }
            if ($item->reviewed_at !== null && $item->reviewed_at >= $since && $item->reviewed_at <= $now) {
                $kind = $item->status === BorrowingRequestStatus::Rejected ? 'physical_rejected' : 'physical_approved';
                $events[] = $this->notificationEvent($kind, $item, $item->reviewed_at, $requestsUrl);
            }
        }

        $recentLoans = $loans->with('book:books.id,books.title')
            ->where(fn (Builder $query) => $query->whereBetween('released_at', [$since, $now])
                ->orWhere(fn (Builder $overdue) => $overdue->overdue()->where('due_at', '>=', $since)))
            ->get();
        foreach ($recentLoans as $loan) {
            if ($loan->released_at >= $since && $loan->released_at <= $now) {
                $events[] = $this->notificationEvent('physical_released', $loan, $loan->released_at, $historyUrl, $loan->due_at);
            }
            if ($loan->isOverdue() && $loan->due_at >= $since) {
                $events[] = $this->notificationEvent('physical_overdue', $loan, $loan->due_at, $overdueUrl, $loan->due_at);
            }
        }

        $timeline = collect($events)->sortBy([['timestamp', 'desc'], ['key', 'asc']])->values();
        $page = LengthAwarePaginator::resolveCurrentPage();
        $perPage = 20;

        return response()->json([
            'notifications' => new LengthAwarePaginator(
                $timeline->forPage($page, $perPage)->values(),
                $timeline->count(),
                $perPage,
                $page,
                ['path' => $request->url()],
            ),
        ])->header('Cache-Control', 'private, no-store');
    }

    /**
     * @param  Builder<BorrowingTransaction>  $loans
     */
    private function notificationEvents(User $borrower, Builder $loans, CarbonInterface $now, CarbonInterface $since): array
    {
        $reminderUntil = $now->copy()->addHours(24);
        $digitalUrl = route('borrower.requests.index', ['tab' => 'digital'], absolute: false);
        $digital = $borrower->digitalBorrowingRequests()->with('book:id,title')
            ->where(fn (Builder $query) => $query->where('requested_at', '>=', $since)
                ->orWhere('reviewed_at', '>=', $since)
                ->orWhere('expires_at', '>=', $since))
            ->get();

        $events = [];
        foreach ($digital as $request) {
            if ($request->status === DigitalBorrowingRequestStatus::Approved && $request->expires_at !== null) {
                $expires = $request->expires_at;
                if ($expires <= $now && $expires >= $since) {
                    $events[] = $this->notificationEvent('digital_expired', $request, $expires, $digitalUrl, $expires);
                } elseif ($expires > $now && $expires <= $reminderUntil) {
                    $reminderAt = $expires->copy()->subHours(24);
                    $events[] = $this->notificationEvent('digital_expiring', $request, $reminderAt, $digitalUrl, $expires);
                }

                if ($request->reviewed_at !== null && $request->reviewed_at >= $since) {
                    $events[] = $this->notificationEvent('digital_approved', $request, $request->reviewed_at, $digitalUrl, $expires);
                }
            }

            if ($request->requested_at >= $since) {
                $events[] = $this->notificationEvent('digital_submitted', $request, $request->requested_at, $digitalUrl);
            }
        }

        $historyUrl = route('borrower.history.index', ['status' => 'borrowed'], absolute: false);
        $dueSoon = (clone $loans)->active()->whereBetween('due_at', [$now, $reminderUntil])
            ->with('book:books.id,books.title')->get();
        foreach ($dueSoon as $loan) {
            $events[] = $this->notificationEvent('physical_due_soon', $loan, $loan->due_at->copy()->subHours(24), $historyUrl, $loan->due_at);
        }

        $returnedHistoryUrl = route('borrower.history.index', ['status' => 'returned'], absolute: false);
        $returned = $loans->returned()->whereBetween('returned_at', [$since, $now])
            ->with('book:books.id,books.title')->get();
        foreach ($returned as $loan) {
            $events[] = $this->notificationEvent('physical_returned', $loan, $loan->returned_at, $returnedHistoryUrl);
        }

        return collect($events)->sortByDesc('timestamp')->values()->all();
    }

    private function notificationEvent(
        string $kind,
        DigitalBorrowingRequest|BorrowingRequest|BorrowingTransaction $record,
        CarbonInterface $when,
        string $href,
        ?CarbonInterface $deadline = null,
    ): array {
        return [
            'key' => $kind.':'.$record->id,
            'kind' => $kind,
            'title' => $record->book->title,
            'timestamp' => $when->getTimestamp(),
            'deadline' => $deadline?->toISOString(),
            'href' => $href,
        ];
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
    private function borrowerDashboard(User $user, BookAccessService $bookAccess): array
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
            'newArrivals' => $bookAccess->scopeVisibleTo(Book::query()->active(), $user)
                ->latest()->orderByDesc('id')->limit(5)->get()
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
                    'borrow_date' => $loan->released_at->toDateString(),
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
