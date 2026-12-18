<?php

namespace App\Services;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\AuditStatus;
use App\Models\AuditLog;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Builds unpaginated, server-side report data for official
 * System Audit Trail PDF reports.
 */
class AuditTrailReportService
{
    public const TIMEZONE = DigitalUsageAnalyticsService::TIMEZONE;

    public const MAX_DETAILED_RECORDS = 500;

    public const MAX_FAILED_RECORDS = 100;

    /** @var list<string> */
    public const PRESET_RANGES = ['today', '7d', '30d', '90d', 'year', 'all', 'custom'];

    /** @var list<string> */
    public const SECTIONS = [
        'executive_summary',
        'module_breakdown',
        'category_breakdown',
        'top_actors',
        'failed_events',
        'detailed_records',
    ];

    /**
     * @param  array{
     *     title?: string|null,
     *     range?: string|null,
     *     start_date?: string|null,
     *     end_date?: string|null,
     *     sections?: list<string>|null,
     *     search?: string|null,
     *     user_id?: int|string|null,
     *     module?: string|null,
     *     action_category?: string|null,
     *     status?: string|null
     * }  $options
     * @return array<string, mixed>
     */
    public function build(array $options, User $preparedBy): array
    {
        $now = now()->toImmutable()->setTimezone(self::TIMEZONE);
        $title = trim((string) ($options['title'] ?? ''));
        if ($title === '') {
            $title = 'System Audit Trail Report';
        }

        $range = in_array($options['range'] ?? null, self::PRESET_RANGES, true)
            ? (string) $options['range']
            : '30d';

        $period = $this->resolvePeriod(
            $now,
            $range,
            isset($options['start_date']) ? (string) $options['start_date'] : null,
            isset($options['end_date']) ? (string) $options['end_date'] : null,
        );

        $requestedSections = $options['sections'] ?? self::SECTIONS;
        $sections = array_values(array_intersect(self::SECTIONS, $requestedSections));
        if ($sections === []) {
            $sections = self::SECTIONS;
        }
        $sectionFlags = array_fill_keys(self::SECTIONS, false);
        foreach ($sections as $section) {
            $sectionFlags[$section] = true;
        }

        $appTimezone = (string) config('app.timezone', 'UTC');
        $startAt = $period['start']?->setTimezone($appTimezone);
        $endAt = $period['end']?->addSecond()->setTimezone($appTimezone);

        $search = trim((string) ($options['search'] ?? ''));
        $userId = isset($options['user_id']) && $options['user_id'] !== '' && $options['user_id'] !== 'all'
            ? (int) $options['user_id']
            : null;
        $module = AuditModule::tryFrom((string) ($options['module'] ?? ''));
        $category = AuditActionCategory::tryFrom((string) ($options['action_category'] ?? ''));
        $status = AuditStatus::tryFrom((string) ($options['status'] ?? ''));

        $baseQuery = AuditLog::query()
            ->search($search !== '' ? $search : null)
            ->when($userId !== null, fn (Builder $q) => $q->forUser($userId))
            ->when($module !== null, fn (Builder $q) => $q->inModule($module))
            ->when($category !== null, fn (Builder $q) => $q->ofCategory($category))
            ->when($status !== null, fn (Builder $q) => $q->withStatus($status))
            ->occurredBetween($startAt, $endAt);

        $totalEvents = (clone $baseQuery)->count();
        $failedEventsCount = (clone $baseQuery)->withStatus(AuditStatus::Failed)->count();
        $successEventsCount = $totalEvents - $failedEventsCount;
        $uniqueActors = (clone $baseQuery)->whereNotNull('user_id')->distinct()->count('user_id');

        $moduleBreakdown = $this->buildModuleBreakdown(clone $baseQuery, $totalEvents);
        $categoryBreakdown = $this->buildCategoryBreakdown(clone $baseQuery, $totalEvents);
        $topActors = $sectionFlags['top_actors']
            ? $this->buildTopActors(clone $baseQuery)
            : [];
        $failedEvents = $sectionFlags['failed_events']
            ? $this->fetchRecords((clone $baseQuery)->withStatus(AuditStatus::Failed), self::MAX_FAILED_RECORDS)
            : [];
        $detailedRecords = $sectionFlags['detailed_records']
            ? $this->fetchRecords(clone $baseQuery, self::MAX_DETAILED_RECORDS)
            : [];

        $appliedFilters = $this->describeAppliedFilters($search, $userId, $module, $category, $status);

        $referenceNumber = sprintf(
            'PLP-LRC-AUD-%s-%s',
            $now->format('Ymd'),
            strtoupper(Str::random(4)),
        );

        $filename = $period['range'] === 'custom' && $period['start'] !== null && $period['end'] !== null
            ? sprintf('Audit_Trail_Report_%s_to_%s.pdf', $period['start']->toDateString(), $period['end']->toDateString())
            : sprintf('Audit_Trail_Report_%s.pdf', $now->toDateString());

        $preparedBy->loadMissing('role');

        $topModule = $moduleBreakdown[0] ?? null;
        $narrative = $this->buildNarrative(
            $period['label'],
            $totalEvents,
            $successEventsCount,
            $failedEventsCount,
            $uniqueActors,
            $topModule,
        );

        return [
            'filename' => $filename,
            'meta' => [
                'referenceNumber' => $referenceNumber,
                'title' => $title,
                'institutionName' => 'Pamantasan ng Lungsod ng Pasig',
                'libraryName' => 'Learning Resource Center — University Library',
                'systemName' => config('app.name', 'PLP Library Borrowing System'),
                'periodLabel' => $period['label'],
                'periodRangeText' => $period['rangeText'],
                'generatedAt' => $now->format('F j, Y · g:i A').' PHT',
                'generatedDateShort' => $now->format('M j, Y'),
                'preparedByName' => $preparedBy->name,
                'preparedByRole' => ucfirst($preparedBy->role !== null ? $preparedBy->role->name : 'Administrator'),
                'confidentiality' => 'Confidential Administrative Record — For Authorized Use Only',
                'appliedFilters' => $appliedFilters,
                'logo' => $this->imageDataUri(public_path('assets/plp-lrc-logo.png'))
                    ?? $this->imageDataUri(public_path('assets/plp-seal.png')),
            ],
            'sections' => $sectionFlags,
            'summary' => [
                'total' => $totalEvents,
                'success' => $successEventsCount,
                'failed' => $failedEventsCount,
                'successRate' => $totalEvents > 0 ? round(($successEventsCount / $totalEvents) * 100, 1) : 100.0,
                'uniqueActors' => $uniqueActors,
            ],
            'narrative' => $narrative,
            'moduleBreakdown' => $moduleBreakdown,
            'categoryBreakdown' => $categoryBreakdown,
            'topActors' => $topActors,
            'failedEvents' => $failedEvents,
            'failedTruncated' => $failedEventsCount > self::MAX_FAILED_RECORDS,
            'detailedRecords' => $detailedRecords,
            'detailedTruncated' => $totalEvents > self::MAX_DETAILED_RECORDS,
            'maxDetailedRecords' => self::MAX_DETAILED_RECORDS,
        ];
    }

    /**
     * @return array{
     *     range: string,
     *     label: string,
     *     rangeText: string,
     *     start: CarbonImmutable|null,
     *     end: CarbonImmutable|null
     * }
     */
    private function resolvePeriod(
        CarbonImmutable $now,
        string $range,
        ?string $startDate,
        ?string $endDate,
    ): array {
        if ($range === 'all') {
            return [
                'range' => 'all',
                'label' => 'All Recorded Activity',
                'rangeText' => 'All time through '.$now->format('F j, Y'),
                'start' => null,
                'end' => null,
            ];
        }

        if ($range === 'custom' && $startDate !== null && $startDate !== '' && $endDate !== null && $endDate !== '') {
            $start = CarbonImmutable::createFromFormat('Y-m-d', $startDate, self::TIMEZONE)->startOfDay();
            $end = CarbonImmutable::createFromFormat('Y-m-d', $endDate, self::TIMEZONE)->endOfDay();

            return [
                'range' => 'custom',
                'label' => 'Custom Date Range',
                'rangeText' => $start->format('F j, Y').' to '.$end->format('F j, Y'),
                'start' => $start,
                'end' => $end,
            ];
        }

        [$label, $start, $end] = match ($range) {
            'today' => ['Today', $now->startOfDay(), $now->endOfDay()],
            '7d' => ['Last 7 Days', $now->subDays(6)->startOfDay(), $now->endOfDay()],
            '90d' => ['Last 90 Days', $now->subDays(89)->startOfDay(), $now->endOfDay()],
            'year' => ['This Year ('.$now->year.')', $now->startOfYear(), $now->endOfDay()],
            default => ['Last 30 Days', $now->subDays(29)->startOfDay(), $now->endOfDay()],
        };

        return [
            'range' => $range,
            'label' => $label,
            'rangeText' => $start->format('F j, Y').' to '.$end->format('F j, Y'),
            'start' => $start,
            'end' => $end,
        ];
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return list<array{module: string, label: string, total: int, success: int, failed: int, share: float}>
     */
    private function buildModuleBreakdown(Builder $query, int $totalEvents): array
    {
        $rows = $query->toBase()
            ->select([
                'module',
                DB::raw('COUNT(*) as total_count'),
                DB::raw("SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count"),
            ])
            ->groupBy('module')
            ->orderByDesc('total_count')
            ->get();

        $result = [];
        foreach ($rows as $row) {
            $total = (int) $row->total_count;
            $failed = (int) $row->failed_count;
            $moduleEnum = AuditModule::tryFrom((string) $row->module);

            $result[] = [
                'module' => (string) $row->module,
                'label' => $moduleEnum !== null ? $moduleEnum->label() : (string) $row->module,
                'total' => $total,
                'success' => $total - $failed,
                'failed' => $failed,
                'share' => $totalEvents > 0 ? round(($total / $totalEvents) * 100, 1) : 0.0,
            ];
        }

        return $result;
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return list<array{category: string, label: string, total: int, share: float}>
     */
    private function buildCategoryBreakdown(Builder $query, int $totalEvents): array
    {
        $rows = $query->toBase()
            ->select([
                'action_category',
                DB::raw('COUNT(*) as total_count'),
            ])
            ->groupBy('action_category')
            ->orderByDesc('total_count')
            ->get();

        $result = [];
        foreach ($rows as $row) {
            $total = (int) $row->total_count;
            $categoryEnum = AuditActionCategory::tryFrom((string) $row->action_category);

            $result[] = [
                'category' => (string) $row->action_category,
                'label' => $categoryEnum !== null ? $categoryEnum->label() : (string) $row->action_category,
                'total' => $total,
                'share' => $totalEvents > 0 ? round(($total / $totalEvents) * 100, 1) : 0.0,
            ];
        }

        return $result;
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return list<array{name: string, email: string, role: string, total: int, failed: int}>
     */
    private function buildTopActors(Builder $query): array
    {
        $rows = $query->toBase()
            ->select([
                'actor_name',
                'actor_email',
                'actor_role',
                DB::raw('COUNT(*) as total_count'),
                DB::raw("SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count"),
            ])
            ->groupBy('actor_name', 'actor_email', 'actor_role')
            ->orderByDesc('total_count')
            ->limit(15)
            ->get();

        $result = [];
        foreach ($rows as $row) {
            $result[] = [
                'name' => $row->actor_name !== null && $row->actor_name !== '' ? (string) $row->actor_name : 'System / Unauthenticated',
                'email' => $row->actor_email !== null && $row->actor_email !== '' ? (string) $row->actor_email : '—',
                'role' => $row->actor_role !== null && $row->actor_role !== '' ? ucfirst((string) $row->actor_role) : '—',
                'total' => (int) $row->total_count,
                'failed' => (int) $row->failed_count,
            ];
        }

        return $result;
    }

    /**
     * @param  Builder<AuditLog>  $query
     * @return list<array{
     *     id: int,
     *     occurred_at: string,
     *     actor_name: string,
     *     actor_email: string,
     *     actor_role: string,
     *     action: string,
     *     category_label: string,
     *     module_label: string,
     *     subject: string,
     *     description: string,
     *     status: string,
     *     status_label: string,
     *     ip_address: string
     * }>
     */
    private function fetchRecords(Builder $query, int $limit): array
    {
        return array_values($query
            ->latest('occurred_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get()
            ->map(function (AuditLog $log): array {
                $local = $log->occurred_at->toImmutable()->setTimezone(self::TIMEZONE);
                $subject = $log->subject_label
                    ?? ($log->subject_type !== null
                        ? $log->subject_type.($log->subject_id !== null ? ' #'.$log->subject_id : '')
                        : '—');

                return [
                    'id' => $log->id,
                    'occurred_at' => $local->format('M j, Y · g:i A'),
                    'actor_name' => $log->actor_name ?? 'System / Unauthenticated',
                    'actor_email' => $log->actor_email ?? '—',
                    'actor_role' => $log->actor_role !== null ? ucfirst($log->actor_role) : '—',
                    'action' => $log->action,
                    'category_label' => $log->action_category->label(),
                    'module_label' => $log->module->label(),
                    'subject' => $subject,
                    'description' => $log->description,
                    'status' => $log->status->value,
                    'status_label' => $log->status->label(),
                    'ip_address' => $log->ip_address ?? '—',
                ];
            })
            ->all());
    }

    /**
     * @return list<string>
     */
    private function describeAppliedFilters(
        string $search,
        ?int $userId,
        ?AuditModule $module,
        ?AuditActionCategory $category,
        ?AuditStatus $status,
    ): array {
        $filters = [];

        if ($search !== '') {
            $filters[] = 'Search: "'.$search.'"';
        }
        if ($userId !== null) {
            $actor = User::query()->find($userId, ['name', 'email']);
            $filters[] = 'User: '.($actor !== null ? $actor->name.' ('.$actor->email.')' : '#'.$userId);
        }
        if ($module !== null) {
            $filters[] = 'Module: '.$module->label();
        }
        if ($category !== null) {
            $filters[] = 'Activity Type: '.$category->label();
        }
        if ($status !== null) {
            $filters[] = 'Outcome: '.$status->label();
        }

        return $filters;
    }

    /**
     * @param  array{module: string, label: string, total: int, success: int, failed: int, share: float}|null  $topModule
     */
    private function buildNarrative(
        string $periodLabel,
        int $total,
        int $success,
        int $failed,
        int $uniqueActors,
        ?array $topModule,
    ): string {
        if ($total === 0) {
            return sprintf(
                'No audit trail events were recorded during %s matching the selected criteria.',
                mb_strtolower($periodLabel),
            );
        }

        $parts = [
            sprintf(
                'During %s, the system recorded %s auditable %s across %s distinct authenticated %s (%s succeeded, %s failed).',
                mb_strtolower($periodLabel),
                number_format($total),
                $total === 1 ? 'event' : 'events',
                number_format($uniqueActors),
                $uniqueActors === 1 ? 'user' : 'users',
                number_format($success),
                number_format($failed),
            ),
        ];

        if ($topModule !== null) {
            $parts[] = sprintf(
                'The most active module was %s, accounting for %s events (%.1f%% of total activity).',
                $topModule['label'],
                number_format($topModule['total']),
                $topModule['share'],
            );
        }

        return implode(' ', $parts);
    }

    private function imageDataUri(string $path): ?string
    {
        if (! is_file($path)) {
            return null;
        }

        $contents = file_get_contents($path);
        if ($contents === false) {
            return null;
        }

        return 'data:image/png;base64,'.base64_encode($contents);
    }
}
