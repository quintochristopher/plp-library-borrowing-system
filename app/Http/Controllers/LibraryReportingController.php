<?php

namespace App\Http\Controllers;

use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BookCategory;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use App\Services\InventoryService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LibraryReportingController extends Controller
{
    public function personalHistory(Request $request): Response
    {
        return $this->history($request, personal: true);
    }

    public function libraryHistory(Request $request): Response
    {
        return $this->history($request, personal: false);
    }

    public function borrowingReport(Request $request): Response
    {
        $period = $request->validate($this->periodRules($request));
        $released = fn (Builder $query) => $this->withinPeriod($query, 'released_at', $period);
        $returned = fn (Builder $query) => $this->withinPeriod($query->returned(), 'returned_at', $period);

        $rows = Book::query()
            ->where(fn (Builder $book) => $book->whereHas('borrowingTransactions', $released)
                ->orWhereHas('borrowingTransactions', $returned))
            ->withCount(['borrowingTransactions as release_count' => $released, 'borrowingTransactions as return_count' => $returned])
            ->orderByDesc('release_count')->orderByDesc('return_count')->orderBy('title')->orderBy('id')
            ->paginate(20)->withQueryString()->through(fn (Book $book) => [
                'book' => $book->only('id', 'title'),
                'released' => (int) $book->release_count,
                'returned' => (int) $book->return_count,
            ]);

        return Inertia::render('librarian/reports/borrowing', [
            'reportUrl' => route('librarian.reports.borrowing', absolute: false),
            'period' => $period,
            'scope' => 'Physical loans across all catalog titles.',
            'asOf' => now()->toDayDateTimeString(),
            'totals' => [
                'released' => $released(BorrowingTransaction::query())->count(),
                'returned' => $returned(BorrowingTransaction::query())->count(),
                'current_outstanding' => BorrowingTransaction::query()->active()->count(),
                'current_overdue' => BorrowingTransaction::query()->overdue()->count(),
            ],
            'rows' => $rows,
        ]);
    }

    public function inventoryReport(Request $request, InventoryService $inventory): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', Rule::enum(CopyStatus::class)],
        ]);
        $search = trim($filters['search'] ?? '');
        $books = Book::query()->hasPhysicalFormat()
            ->when($search !== '', fn (Builder $query) => $query->whereLike('title', "%{$search}%"))
            ->when($filters['category'] ?? null, fn (Builder $query, $category) => $query->where('category_id', $category))
            ->when($filters['status'] ?? null, fn (Builder $query, $status) => $query
                ->whereHas('physicalCopies', fn (Builder $copy) => $copy->where('status', $status)));
        $matchingCopies = PhysicalBookCopy::query()->whereIn('book_id', (clone $books)->select('books.id'));

        $counts = ['physicalCopies as total_count'];
        foreach (CopyStatus::cases() as $status) {
            $counts['physicalCopies as '.$status->value.'_count'] = fn (Builder $query) => $query->where('status', $status);
        }

        $rows = $books->with('category')->withCount($counts)->orderBy('title')->orderBy('id')
            ->paginate(20)->withQueryString()->through(function (Book $book): array {
                $counts = ['total' => (int) $book->total_count];
                foreach (CopyStatus::cases() as $status) {
                    $counts[$status->value] = (int) $book->getAttribute($status->value.'_count');
                }

                return [
                    'book' => $book->only('id', 'title', 'is_archived'),
                    'category' => $book->category?->name,
                    'counts' => $counts,
                    'borrowable_copies' => $book->is_archived ? 0 : $counts['available'],
                ];
            });

        return Inertia::render('librarian/reports/inventory', [
            'reportUrl' => route('librarian.reports.inventory', absolute: false),
            'filters' => $filters,
            'categories' => BookCategory::query()->orderBy('name')->get(['id', 'name'])->map(fn (BookCategory $category) => [
                'value' => (string) $category->id,
                'label' => $category->name,
            ]),
            'scope' => 'Current physical copies for matching titles, including archived titles.',
            'asOf' => now()->toDayDateTimeString(),
            'summary' => $inventory->statusSummary($matchingCopies),
            'rows' => $rows,
        ]);
    }

    private function history(Request $request, bool $personal): Response
    {
        $rules = [
            ...$this->periodRules($request),
            'status' => ['nullable', Rule::in(['borrowed', 'returned', 'overdue'])],
        ];
        if (! $personal) {
            $rules['search'] = ['nullable', 'string', 'max:255'];
        }
        $filters = $request->validate($rules);
        $query = BorrowingTransaction::query()->with(['book', 'copy']);

        if ($personal) {
            $query->whereHas('request', fn (Builder $loanRequest) => $loanRequest->whereBelongsTo($request->user(), 'borrower'));
        } else {
            $query->with('borrower');
            $search = trim($filters['search'] ?? '');
            if ($search !== '') {
                $query->where(fn (Builder $match) => $match
                    ->whereHas('book', fn (Builder $book) => $book->whereLike('title', "%{$search}%"))
                    ->orWhereHas('copy', fn (Builder $copy) => $copy->whereLike('accession_number', "%{$search}%"))
                    ->orWhereHas('borrower', fn (Builder $borrower) => $borrower->whereLike('name', "%{$search}%")
                        ->orWhereLike('student_id', "%{$search}%")));
            }
        }

        match ($filters['status'] ?? null) {
            'borrowed' => $query->notOverdue(),
            'returned' => $query->returned(),
            'overdue' => $query->overdue(),
            default => null,
        };
        $transactions = $this->withinPeriod($query, 'released_at', $filters)
            ->latest('released_at')->orderByDesc('id')->paginate(20)->withQueryString()
            ->through(fn (BorrowingTransaction $loan) => $loan->toWorkflowData(includeBorrower: ! $personal));

        $side = $personal ? 'borrower' : 'librarian';

        $props = [
            'historyUrl' => route($side.'.history.index', absolute: false),
            'transactions' => $transactions,
            'filters' => $filters,
        ];

        if ($personal) {
            // Unfiltered personal snapshot for the summary tiles.
            $mine = fn () => BorrowingTransaction::query()->whereHas('request', fn (Builder $loanRequest) => $loanRequest->whereBelongsTo($request->user(), 'borrower'));
            $props['summary'] = [
                'total' => $mine()->count(),
                'borrowed' => $mine()->notOverdue()->count(),
                'overdue' => $mine()->overdue()->count(),
                'returned' => $mine()->returned()->count(),
            ];
        }

        return Inertia::render($side.'/history/index', $props);
    }

    private function periodRules(Request $request): array
    {
        return [
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', Rule::when($request->filled('start_date'), 'after_or_equal:start_date')],
        ];
    }

    private function withinPeriod(Builder $query, string $column, array $period): Builder
    {
        if (isset($period['start_date'])) {
            $query->where($column, '>=', CarbonImmutable::parse($period['start_date'])->startOfDay());
        }
        if (isset($period['end_date'])) {
            $query->where($column, '<', CarbonImmutable::parse($period['end_date'])->startOfDay()->addDay());
        }

        return $query;
    }
}
