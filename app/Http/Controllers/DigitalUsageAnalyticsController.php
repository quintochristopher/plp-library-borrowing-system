<?php

namespace App\Http\Controllers;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\DigitalBorrowingRequestStatus;
use App\Models\DigitalBorrowingRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\DigitalUsageAnalyticsService;
use App\Services\DigitalUsageReportService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DigitalUsageAnalyticsController extends Controller
{
    public function index(Request $request, DigitalUsageAnalyticsService $analytics): Response
    {
        $user = $request->user();
        $canReviewDigitalRequests = $user?->can('review-digital-borrowing-requests') ?? false;

        $filters = $request->validate([
            'tab' => ['nullable', Rule::in(['requests', 'analytics'])],
            'range' => ['nullable', Rule::in(DigitalUsageAnalyticsService::PRESET_RANGES)],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', Rule::when($request->filled('start_date'), 'after_or_equal:start_date')],
            'interval' => ['nullable', Rule::in(DigitalUsageAnalyticsService::INTERVALS)],
            'search' => ['nullable', 'string', 'max:255'],
            'sort' => ['nullable', Rule::in(DigitalUsageAnalyticsService::SORT_COLUMNS)],
            'direction' => ['nullable', Rule::in(['asc', 'desc'])],
            'request_status' => ['nullable', Rule::in(['all', 'pending', 'active', 'expired', 'approved', 'rejected', 'cancelled'])],
            'request_search' => ['nullable', 'string', 'max:255'],
        ]);

        $hasAnalyticsQuery = $request->hasAny(['range', 'start_date', 'end_date', 'interval', 'search', 'sort', 'direction', 'page']);
        $activeTab = $canReviewDigitalRequests
            ? ($filters['tab'] ?? ($hasAnalyticsQuery ? 'analytics' : 'requests'))
            : 'analytics';

        $requestStatus = (string) ($filters['request_status'] ?? 'pending');
        $requestSearch = trim((string) ($filters['request_search'] ?? ''));

        $digitalRequests = null;
        $pendingDigitalRequestsCount = 0;

        if ($canReviewDigitalRequests) {
            $pendingDigitalRequestsCount = DigitalBorrowingRequest::query()->pending()->count();

            $requestQuery = DigitalBorrowingRequest::query()
                ->with(['borrower', 'book', 'reviewer']);

            match ($requestStatus) {
                'pending' => $requestQuery->pending(),
                'active' => $requestQuery->activeAccess(),
                'expired' => $requestQuery->expiredAccess(),
                'approved' => $requestQuery->withStatus(DigitalBorrowingRequestStatus::Approved),
                'rejected' => $requestQuery->withStatus(DigitalBorrowingRequestStatus::Rejected),
                'cancelled' => $requestQuery->withStatus(DigitalBorrowingRequestStatus::Cancelled),
                default => null,
            };

            if ($requestSearch !== '') {
                $like = '%'.mb_strtolower($requestSearch).'%';
                $requestQuery->where(function (Builder $match) use ($like): void {
                    $match->whereHas('borrower', function (Builder $borrower) use ($like): void {
                        $borrower->whereRaw('LOWER(name) LIKE ?', [$like])
                            ->orWhereRaw('LOWER(student_id) LIKE ?', [$like])
                            ->orWhereRaw('LOWER(email) LIKE ?', [$like]);
                    })->orWhereHas('book', function (Builder $book) use ($like): void {
                        $book->whereRaw('LOWER(title) LIKE ?', [$like])
                            ->orWhereRaw('LOWER(author) LIKE ?', [$like]);
                    });
                });
            }

            $digitalRequests = $requestQuery
                ->latest('requested_at')
                ->orderByDesc('id')
                ->paginate(15, ['*'], 'requests_page')
                ->withQueryString()
                ->through(function (DigitalBorrowingRequest $item): array {
                    $tz = DigitalUsageAnalyticsService::TIMEZONE;
                    $requestedLocal = $item->requested_at->toImmutable()->setTimezone($tz);
                    $reviewedLocal = $item->reviewed_at?->toImmutable()->setTimezone($tz);
                    $expiresLocal = $item->expires_at?->toImmutable()->setTimezone($tz);

                    return [
                        'id' => $item->id,
                        'status' => $item->effectiveStatus(),
                        'raw_status' => $item->status->value,
                        'is_active_access' => $item->isActiveAccess(),
                        'is_expired' => $item->isExpiredAccess(),
                        'requested_at' => $requestedLocal->toIso8601String(),
                        'requested_at_formatted' => $requestedLocal->format('M j, Y · g:i A'),
                        'reviewed_at_formatted' => $reviewedLocal?->format('M j, Y · g:i A'),
                        'access_duration_days' => $item->access_duration_days,
                        'expires_at' => $expiresLocal?->toIso8601String(),
                        'expires_at_formatted' => $expiresLocal?->format('M j, Y · g:i A'),
                        'rejection_reason' => $item->rejection_reason,
                        'approve_url' => $item->status === DigitalBorrowingRequestStatus::Pending
                            ? route('staff.digital-borrowing.requests.approve', $item, absolute: false)
                            : null,
                        'reject_url' => $item->status === DigitalBorrowingRequestStatus::Pending
                            ? route('staff.digital-borrowing.requests.reject', $item, absolute: false)
                            : null,
                        'borrower' => [
                            'id' => $item->borrower->id,
                            'name' => $item->borrower->name,
                            'student_id' => $item->borrower->student_id,
                            'email' => $item->borrower->email,
                        ],
                        'book' => [
                            'id' => $item->book->id,
                            'title' => $item->book->title,
                            'author' => $item->book->author,
                            'href' => route('books.show', $item->book, absolute: false),
                        ],
                        'reviewer' => $item->reviewer ? [
                            'id' => $item->reviewer->id,
                            'name' => $item->reviewer->name,
                        ] : null,
                    ];
                });
        }

        return Inertia::render('staff/digital-usage-analytics', [
            'analyticsUrl' => route('staff.digital-borrowing', absolute: false),
            'reportUrl' => route('staff.digital-borrowing.report', absolute: false),
            'analytics' => $analytics->build($filters),
            'canReviewDigitalRequests' => $canReviewDigitalRequests,
            'activeTab' => $activeTab,
            'pendingDigitalRequestsCount' => $pendingDigitalRequestsCount,
            'digitalRequests' => $digitalRequests,
            'requestFilters' => [
                'status' => $requestStatus,
                'search' => $requestSearch,
            ],
        ]);
    }

    public function exportPdf(Request $request, DigitalUsageReportService $reportService, AuditLogger $auditLogger): HttpResponse
    {
        $validated = $request->validate([
            'title' => ['nullable', 'string', 'max:150'],
            'range' => ['nullable', Rule::in(DigitalUsageAnalyticsService::PRESET_RANGES)],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', Rule::when($request->filled('start_date'), 'after_or_equal:start_date')],
            'sections' => ['nullable', 'array', 'min:1'],
            'sections.*' => ['string', Rule::in(DigitalUsageReportService::SECTIONS)],
            'disposition' => ['nullable', Rule::in(['download', 'inline'])],
        ]);

        /** @var User $user */
        $user = $request->user();

        $reportData = $reportService->build($validated, $user);

        $pdf = Pdf::loadView('reports.digital-usage-pdf', $reportData)
            ->setPaper('a4', 'portrait')
            ->setOption([
                'isPhpEnabled' => true,
                'isHtml5ParserEnabled' => true,
                'isRemoteEnabled' => false,
                'defaultFont' => 'Helvetica',
            ]);

        $filename = (string) $reportData['filename'];
        $disposition = ($validated['disposition'] ?? 'download') === 'inline'
            ? 'inline'
            : 'attachment';

        $auditLogger->record(
            action: 'report.digital_usage_exported',
            category: AuditActionCategory::Export,
            module: AuditModule::Reports,
            description: $disposition === 'inline'
                ? 'Previewed Digital Usage Report PDF.'
                : 'Exported Digital Usage Report PDF.',
            actor: $user,
            subjectType: 'Report',
            subjectLabel: (string) ($validated['title'] ?? 'Digital Usage Report'),
            metadata: [
                'report_type' => 'digital_usage',
                'disposition' => $disposition,
                'filename' => $filename,
                'range' => $validated['range'] ?? null,
                'start_date' => $validated['start_date'] ?? null,
                'end_date' => $validated['end_date'] ?? null,
                'sections' => $validated['sections'] ?? null,
            ],
            request: $request,
        );

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => sprintf('%s; filename="%s"', $disposition, $filename),
            'Cache-Control' => 'no-store, private',
        ]);
    }
}
