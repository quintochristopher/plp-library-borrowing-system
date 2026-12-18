<?php

namespace App\Http\Controllers;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BookCategory;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use App\Services\AuditLogger;
use App\Services\InventoryService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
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

        return Inertia::render('admin/reports/borrowing', [
            ...$this->borrowingReportData($period, paginate: true),
            'reportUrl' => route('admin.reports.borrowing', absolute: false),
            'pdfUrl' => route('admin.reports.borrowing.pdf', $period, absolute: false),
        ]);
    }

    public function borrowingReportPdf(Request $request, AuditLogger $auditLogger): HttpResponse
    {
        $period = $request->validate($this->periodRules($request));
        $inline = $this->previewPdf($request);

        $auditLogger->record(
            action: 'report.borrowing_exported',
            category: AuditActionCategory::Export,
            module: AuditModule::Reports,
            description: $inline
                ? 'Previewed Borrowing Report PDF.'
                : 'Exported Borrowing Report PDF.',
            actor: $request->user(),
            subjectType: 'Report',
            subjectLabel: 'Borrowing Report',
            metadata: [
                'report_type' => 'borrowing',
                'disposition' => $inline ? 'inline' : 'download',
                'filters' => $period,
            ],
            request: $request,
        );

        return $this->reportPdf('borrowing', $this->borrowingReportData($period, paginate: false), $inline);
    }

    public function inventoryReport(Request $request, InventoryService $inventory): Response
    {
        $filters = $request->validate($this->inventoryFilterRules());

        return Inertia::render('admin/reports/inventory', [
            ...$this->inventoryReportData($filters, $inventory, paginate: true),
            'reportUrl' => route('admin.reports.inventory', absolute: false),
            'pdfUrl' => route('admin.reports.inventory.pdf', $filters, absolute: false),
            'categories' => BookCategory::query()->orderBy('name')->get(['id', 'name'])->map(fn (BookCategory $category) => [
                'value' => (string) $category->id,
                'label' => $category->name,
            ]),
        ]);
    }

    public function inventoryReportPdf(Request $request, InventoryService $inventory, AuditLogger $auditLogger): HttpResponse
    {
        $filters = $request->validate($this->inventoryFilterRules());
        $inline = $this->previewPdf($request);
        $categoryId = $filters['category'] ?? null;

        $auditLogger->record(
            action: 'report.inventory_exported',
            category: AuditActionCategory::Export,
            module: AuditModule::Reports,
            description: $inline
                ? 'Previewed Inventory Report PDF.'
                : 'Exported Inventory Report PDF.',
            actor: $request->user(),
            subjectType: 'Report',
            subjectLabel: 'Inventory Report',
            metadata: [
                'report_type' => 'inventory',
                'disposition' => $inline ? 'inline' : 'download',
                'filters' => $filters,
            ],
            request: $request,
        );

        return $this->reportPdf('inventory', [
            ...$this->inventoryReportData($filters, $inventory, paginate: false),
            'categoryName' => $categoryId === null
                ? 'All categories'
                : (BookCategory::query()->find($categoryId)?->name ?? 'Unknown category'),
        ], $inline);
    }

    private function borrowingReportData(array $period, bool $paginate): array
    {
        $released = fn (Builder $query) => $this->withinPeriod($query, 'released_at', $period);
        $returned = fn (Builder $query) => $this->withinPeriod($query->returned(), 'returned_at', $period);

        $query = Book::query()
            ->where(fn (Builder $book) => $book->whereHas('borrowingTransactions', $released)
                ->orWhereHas('borrowingTransactions', $returned))
            ->withCount(['borrowingTransactions as release_count' => $released, 'borrowingTransactions as return_count' => $returned])
            ->orderByDesc('release_count')->orderByDesc('return_count')->orderBy('title')->orderBy('id');
        $formatRow = fn (Book $book) => [
            'book' => $book->only('id', 'title'),
            'released' => (int) $book->release_count,
            'returned' => (int) $book->return_count,
        ];

        return [
            'period' => $period,
            'scope' => 'Physical loans across all catalog titles.',
            'asOf' => now()->toDayDateTimeString(),
            'totals' => [
                'released' => $released(BorrowingTransaction::query())->count(),
                'returned' => $returned(BorrowingTransaction::query())->count(),
                'current_outstanding' => BorrowingTransaction::query()->active()->count(),
                'current_overdue' => BorrowingTransaction::query()->overdue()->count(),
            ],
            'rows' => $paginate ? $query->paginate(20)->withQueryString()->through($formatRow) : $query->get()->map($formatRow),
        ];
    }

    private function inventoryFilterRules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', Rule::enum(CopyStatus::class)],
        ];
    }

    private function inventoryReportData(array $filters, InventoryService $inventory, bool $paginate): array
    {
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

        $query = $books->with('category')->withCount($counts)->orderBy('title')->orderBy('id');
        $formatRow = function (Book $book): array {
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
        };

        return [
            'filters' => $filters,
            'scope' => 'Current physical copies for matching titles, including archived titles.',
            'asOf' => now()->toDayDateTimeString(),
            'summary' => $inventory->statusSummary($matchingCopies),
            'rows' => $paginate ? $query->paginate(20)->withQueryString()->through($formatRow) : $query->get()->map($formatRow),
        ];
    }

    private function previewPdf(Request $request): bool
    {
        $options = $request->validate(['disposition' => ['nullable', Rule::in(['inline', 'download'])]]);

        return ($options['disposition'] ?? null) === 'inline';
    }

    private function reportPdf(string $report, array $data, bool $inline): HttpResponse
    {
        $generatedAt = now('Asia/Manila');
        $logo = public_path('assets/plp-lrc-logo.png');
        $logoContents = is_file($logo) ? file_get_contents($logo) : false;
        $pdf = Pdf::loadView('reports.library-report-pdf', [
            ...$data,
            'isInventory' => $report === 'inventory',
            'title' => ucfirst($report).' Report',
            'generatedAt' => $generatedAt->format('F j, Y, g:i A').' PHT',
            'logo' => $logoContents === false ? null : 'data:image/png;base64,'.base64_encode($logoContents),
        ])->setPaper('a4')->setOption(['isRemoteEnabled' => false, 'defaultFont' => 'DejaVu Sans']);
        $pdf->render();

        $engine = $pdf->getDomPDF();
        $engine->getCanvas()->page_text(42, 810, 'Page {PAGE_NUM} of {PAGE_COUNT}', $engine->getFontMetrics()->getFont('DejaVu Sans'), 8, [0.28, 0.34, 0.31]);
        $filename = $report.'-report-'.$generatedAt->toDateString().'.pdf';

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => ($inline ? 'inline' : 'attachment').'; filename="'.$filename.'"',
            'Cache-Control' => 'no-store, private',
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

        $side = $personal ? 'borrower' : 'admin';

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
