<?php

namespace App\Http\Controllers;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\AuditStatus;
use App\Models\AuditLog;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\AuditTrailReportService;
use App\Services\DigitalUsageAnalyticsService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        abort_unless($request->user()?->can('view-audit-logs') ?? false, 403);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'user_id' => ['nullable', 'integer', 'min:1'],
            'module' => ['nullable', Rule::in(['all', ...array_column(AuditModule::cases(), 'value')])],
            'action_category' => ['nullable', Rule::in(['all', ...array_column(AuditActionCategory::cases(), 'value')])],
            'status' => ['nullable', Rule::in(['all', ...array_column(AuditStatus::cases(), 'value')])],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', Rule::when($request->filled('start_date'), 'after_or_equal:start_date')],
        ]);

        $timezone = DigitalUsageAnalyticsService::TIMEZONE;
        $appTimezone = (string) config('app.timezone', 'UTC');

        $startAt = isset($filters['start_date'])
            ? CarbonImmutable::createFromFormat('Y-m-d', $filters['start_date'], $timezone)->startOfDay()->setTimezone($appTimezone)
            : null;
        $endAt = isset($filters['end_date'])
            ? CarbonImmutable::createFromFormat('Y-m-d', $filters['end_date'], $timezone)->startOfDay()->addDay()->setTimezone($appTimezone)
            : null;

        $module = AuditModule::tryFrom((string) ($filters['module'] ?? ''));
        $category = AuditActionCategory::tryFrom((string) ($filters['action_category'] ?? ''));
        $status = AuditStatus::tryFrom((string) ($filters['status'] ?? ''));
        $userId = isset($filters['user_id']) ? (int) $filters['user_id'] : null;

        $baseQuery = AuditLog::query()
            ->search($filters['search'] ?? null)
            ->when($userId !== null, fn (Builder $query) => $query->forUser($userId))
            ->when($module !== null, fn (Builder $query) => $query->inModule($module))
            ->when($category !== null, fn (Builder $query) => $query->ofCategory($category))
            ->when($status !== null, fn (Builder $query) => $query->withStatus($status))
            ->occurredBetween($startAt, $endAt);

        $failedMatching = (clone $baseQuery)->withStatus(AuditStatus::Failed)->count();

        $logs = $baseQuery
            ->latest('occurred_at')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (AuditLog $log): array => $this->logProps($log, $timezone));

        $todayStart = CarbonImmutable::now($timezone)->startOfDay()->setTimezone($appTimezone);
        $todayEnd = $todayStart->addDay();

        $actors = User::query()
            ->with('role:id,name')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role_id'])
            ->map(fn (User $user): array => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role?->name,
            ])
            ->values()
            ->all();

        return Inertia::render('admin/audit-trail/index', [
            'indexUrl' => route('admin.audit-trail.index', absolute: false),
            'reportUrl' => route('admin.audit-trail.report', absolute: false),
            'logs' => $logs,
            'filters' => [
                'search' => $filters['search'] ?? '',
                'user_id' => $userId !== null ? (string) $userId : 'all',
                'module' => $module !== null ? $module->value : 'all',
                'action_category' => $category !== null ? $category->value : 'all',
                'status' => $status !== null ? $status->value : 'all',
                'start_date' => $filters['start_date'] ?? '',
                'end_date' => $filters['end_date'] ?? '',
            ],
            'options' => [
                'modules' => AuditModule::options(),
                'categories' => AuditActionCategory::options(),
                'statuses' => AuditStatus::options(),
                'actors' => $actors,
            ],
            'summary' => [
                'matching' => $logs->total(),
                'failed' => $failedMatching,
                'today' => AuditLog::query()->occurredBetween($todayStart, $todayEnd)->count(),
            ],
        ]);
    }

    public function exportPdf(
        Request $request,
        AuditTrailReportService $reportService,
        AuditLogger $auditLogger,
    ): HttpResponse {
        abort_unless($request->user()?->can('view-audit-logs') ?? false, 403);

        $validated = $request->validate([
            'title' => ['nullable', 'string', 'max:150'],
            'range' => ['nullable', Rule::in(AuditTrailReportService::PRESET_RANGES)],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', Rule::when($request->filled('start_date'), 'after_or_equal:start_date')],
            'sections' => ['nullable', 'array', 'min:1'],
            'sections.*' => ['string', Rule::in(AuditTrailReportService::SECTIONS)],
            'disposition' => ['nullable', Rule::in(['download', 'inline'])],
            'search' => ['nullable', 'string', 'max:255'],
            'user_id' => ['nullable', 'integer', 'min:1'],
            'module' => ['nullable', Rule::in(['all', ...array_column(AuditModule::cases(), 'value')])],
            'action_category' => ['nullable', Rule::in(['all', ...array_column(AuditActionCategory::cases(), 'value')])],
            'status' => ['nullable', Rule::in(['all', ...array_column(AuditStatus::cases(), 'value')])],
        ]);

        /** @var User $user */
        $user = $request->user();

        $reportData = $reportService->build($validated, $user);

        $pdf = Pdf::loadView('reports.audit-trail-pdf', $reportData)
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
            action: 'report.audit_trail_exported',
            category: AuditActionCategory::Export,
            module: AuditModule::Reports,
            description: $disposition === 'inline'
                ? 'Previewed System Audit Trail Report PDF.'
                : 'Exported System Audit Trail Report PDF.',
            actor: $user,
            subjectType: 'Report',
            subjectLabel: (string) ($validated['title'] ?? 'System Audit Trail Report'),
            metadata: array_filter([
                'report_type' => 'audit_trail',
                'disposition' => $disposition,
                'filename' => $filename,
                'range' => $validated['range'] ?? '30d',
                'start_date' => $validated['start_date'] ?? null,
                'end_date' => $validated['end_date'] ?? null,
                'sections' => $validated['sections'] ?? null,
                'module' => $validated['module'] ?? null,
                'action_category' => $validated['action_category'] ?? null,
                'status' => $validated['status'] ?? null,
            ], fn (mixed $value): bool => $value !== null),
            request: $request,
        );

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => sprintf('%s; filename="%s"', $disposition, $filename),
            'Cache-Control' => 'no-store, private',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function logProps(AuditLog $log, string $timezone): array
    {
        $occurredLocal = $log->occurred_at->toImmutable()->setTimezone($timezone);

        return [
            'id' => $log->id,
            'user_id' => $log->user_id,
            'actor_name' => $log->actor_name,
            'actor_email' => $log->actor_email,
            'actor_role' => $log->actor_role,
            'action' => $log->action,
            'action_category' => $log->action_category->value,
            'action_category_label' => $log->action_category->label(),
            'module' => $log->module->value,
            'module_label' => $log->module->label(),
            'subject_type' => $log->subject_type,
            'subject_id' => $log->subject_id,
            'subject_label' => $log->subject_label,
            'description' => $log->description,
            'status' => $log->status->value,
            'status_label' => $log->status->label(),
            'old_values' => $log->old_values,
            'new_values' => $log->new_values,
            'metadata' => $log->metadata,
            'ip_address' => $log->ip_address,
            'user_agent' => $log->user_agent,
            'occurred_at' => $occurredLocal->toIso8601String(),
            'occurred_at_formatted' => $occurredLocal->format('M j, Y · g:i:s A'),
        ];
    }
}
