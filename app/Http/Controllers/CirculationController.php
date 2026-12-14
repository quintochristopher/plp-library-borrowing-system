<?php

namespace App\Http\Controllers;

use App\Enums\BookCondition;
use App\Enums\BorrowingRequestStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use App\Services\BorrowingService;
use DomainException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CirculationController extends Controller
{
    public function borrowerRequests(Request $request): Response
    {
        $filters = $request->validate(['status' => ['nullable', Rule::enum(BorrowingRequestStatus::class)]]);
        $requests = $request->user()->borrowingRequests()
            ->with(['book.availablePhysicalCopies', 'borrower', 'reviewer', 'transaction.book', 'transaction.copy', 'transaction.borrower'])
            ->when($filters['status'] ?? null, fn (Builder $query, $status) => $query->where('status', $status))
            ->latest('requested_at')->orderByDesc('id')->paginate(20)->withQueryString()
            ->through(fn (BorrowingRequest $borrowingRequest) => $this->requestProps($borrowingRequest, borrowerView: true));

        return Inertia::render('borrower/requests/index', ['requests' => $requests, 'filters' => $filters]);
    }

    public function staffRequests(Request $request): Response
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in(['all', ...array_column(BorrowingRequestStatus::cases(), 'value')])],
            'search' => ['nullable', 'string', 'max:255'],
        ]);
        $filters['status'] ??= 'pending';
        $search = trim($filters['search'] ?? '');
        $requests = BorrowingRequest::query()->with(['book.availablePhysicalCopies', 'borrower', 'reviewer'])
            ->when($filters['status'] !== 'all', fn (Builder $query) => $query->where('status', $filters['status']))
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $match) => $match
                ->whereHas('borrower', fn (Builder $borrower) => $borrower->whereLike('name', "%{$search}%")
                    ->orWhereLike('student_id', "%{$search}%"))
                ->orWhereHas('book', fn (Builder $book) => $book->whereLike('title', "%{$search}%"))))
            ->latest('requested_at')->orderByDesc('id')->paginate(20)->withQueryString()
            ->through($this->requestProps(...));

        return Inertia::render('librarian/requests/index', ['requests' => $requests, 'filters' => $filters]);
    }

    public function circulation(Request $request): Response
    {
        $filters = $request->validate([
            'tab' => ['nullable', Rule::in(['release', 'return'])],
            'timing' => ['nullable', Rule::in(['all', 'overdue', 'on-time'])],
            ...($request->user()->isAdmin() ? ['search' => ['nullable', 'string', 'max:255']] : []),
        ]);
        $tab = $filters['tab'] ?? 'release';
        $timing = $filters['timing'] ?? 'all';
        $search = trim($filters['search'] ?? '');
        $props = ['tab' => $tab, 'timing' => $timing, 'search' => $search];

        if ($tab === 'return') {
            $query = BorrowingTransaction::query()->with(['borrower', 'book', 'copy']);
            match ($timing) {
                'overdue' => $query->overdue(),
                'on-time' => $query->notOverdue(),
                default => $query->active(),
            };
            $this->filterCirculationSearch($query, $search);
            $page = $query->orderBy('due_at')->orderBy('id')->paginate(20)->withQueryString()
                ->through(fn (BorrowingTransaction $loan) => $loan->toWorkflowData());
            $props['activeTransactions'] = $page->items();
        } else {
            $query = BorrowingRequest::query()->readyForPickup()
                ->with(['borrower', 'reviewer', 'book.availablePhysicalCopies', 'copy']);
            $this->filterCirculationSearch($query, $search);
            $page = $query->orderBy('reviewed_at')->orderBy('id')->paginate(20)->withQueryString()
                ->through(fn (BorrowingRequest $borrowingRequest) => $this->requestProps($borrowingRequest, releaseView: true));
            $props['approvedRequests'] = $page->items();
        }

        return Inertia::render('librarian/circulation/index', [
            ...$props,
            'pagination' => Arr::only($page->toArray(), ['total', 'current_page', 'last_page', 'prev_page_url', 'next_page_url']),
        ]);
    }

    /**
     * @template T of BorrowingRequest|BorrowingTransaction
     *
     * @param  Builder<T>  $query
     */
    private function filterCirculationSearch(Builder $query, string $search): void
    {
        if ($search === '') {
            return;
        }

        $pattern = "%{$search}%";
        $query->where(fn (Builder $match) => $match
            ->whereHas('borrower', fn (Builder $borrower) => $borrower
                ->whereLike('users.name', $pattern)
                ->orWhereLike('users.student_id', $pattern))
            ->orWhereHas('book', fn (Builder $book) => $book->whereLike('books.title', $pattern))
            ->orWhereHas('copy', fn (Builder $copy) => $copy->whereLike('accession_number', $pattern)));
    }

    public function submit(Request $request, Book $book, BorrowingService $borrowing): RedirectResponse
    {
        return $this->perform(
            fn () => $borrowing->submitRequest($request->user(), $book),
            'Borrowing request submitted.',
            action: [
                'label' => 'View my requests',
                'href' => route('borrower.requests.index', absolute: false),
            ],
        );
    }

    public function cancel(Request $request, BorrowingRequest $borrowingRequest, BorrowingService $borrowing): RedirectResponse
    {
        abort_unless($request->user()->id === $borrowingRequest->user_id, 404);

        return $this->perform(fn () => $borrowing->cancelRequest($borrowingRequest), 'Borrowing request cancelled.');
    }

    public function approve(Request $request, BorrowingRequest $borrowingRequest, BorrowingService $borrowing): RedirectResponse
    {
        return $this->perform(fn () => $borrowing->approveRequest($borrowingRequest, $request->user()), 'Request approved and a copy reserved.');
    }

    public function reject(Request $request, BorrowingRequest $borrowingRequest, BorrowingService $borrowing): RedirectResponse
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:255']]);

        return $this->perform(fn () => $borrowing->rejectRequest($borrowingRequest, $request->user(), $data['reason'] ?? null), 'Request rejected.');
    }

    public function release(Request $request, BorrowingRequest $borrowingRequest, BorrowingService $borrowing): RedirectResponse
    {
        $data = $request->validate([
            'copy_id' => ['nullable', 'integer', Rule::exists(PhysicalBookCopy::class, 'id')->where('book_id', $borrowingRequest->book_id)],
            'borrowing_days' => ['nullable', Rule::in([BorrowingService::DEFAULT_BORROWING_DAYS])],
        ]);
        $copy = isset($data['copy_id']) ? PhysicalBookCopy::query()->findOrFail($data['copy_id']) : null;

        return $this->perform(fn () => $borrowing->releaseBook($borrowingRequest, $request->user(), $copy), 'Book released.', 'copy_id');
    }

    public function recordReturn(Request $request, BorrowingTransaction $transaction, BorrowingService $borrowing): RedirectResponse
    {
        $data = $request->validate([
            'book_condition' => ['required', Rule::enum(BookCondition::class)],
            'remarks' => ['nullable', 'string', 'max:255'],
        ]);

        return $this->perform(fn () => $borrowing->recordReturn(
            $transaction,
            $request->user(),
            BookCondition::from($data['book_condition']),
            $data['remarks'] ?? null,
        ), 'Book return recorded.', 'book_condition');
    }

    private function perform(callable $operation, string $message, string $field = 'request', ?array $action = null): RedirectResponse
    {
        try {
            $operation();
        } catch (DomainException $error) {
            throw ValidationException::withMessages([$field => $error->getMessage()]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $message,
            ...($action !== null ? ['action' => $action] : []),
        ]);

        return back();
    }

    private function requestProps(BorrowingRequest $request, bool $borrowerView = false, bool $releaseView = false): array
    {
        $book = $request->book;
        $data = [
            'id' => $request->id,
            'borrower' => $request->borrower->only('id', 'name', 'student_id'),
            'book' => [
                ...$book->only('id', 'title', 'author', 'is_archived', 'cover_url'),
                'availability_status' => ! $book->is_archived && $book->availablePhysicalCopies->isNotEmpty() ? 'available' : 'unavailable',
            ],
            'request_status' => $request->status->value,
            'request_date' => $request->requested_at->toDateString(),
            'reviewed_by' => $request->reviewer?->only('id', 'name'),
            'reviewed_at' => $request->reviewed_at?->toDateString(),
            'pickup_deadline' => $request->pickup_deadline?->toDateString(),
            'rejection_reason' => $request->rejection_reason,
        ];

        if ($borrowerView) {
            $data['transaction'] = $request->transaction?->toWorkflowData();
            $data['cancel_url'] = in_array($request->status, BorrowingRequestStatus::open(), true)
                ? route('borrower.requests.cancel', $request, absolute: false)
                : null;
        }
        if ($releaseView) {
            $data['available_copies'] = $book->availablePhysicalCopies->map(fn (PhysicalBookCopy $copy) => [
                ...$copy->only('id', 'accession_number'),
                'condition' => $copy->condition()->value,
                'is_available' => true,
            ]);
            $data['reserved_accession_number'] = $request->copy?->accession_number;
        }

        return $data;
    }
}
