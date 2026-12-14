<?php

namespace App\Services;

use App\Enums\DigitalActivityType;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Builds complete, unpaginated, server-side report data for official
 * Digital Resource Usage PDF reports.
 */
class DigitalUsageReportService
{
    public const TIMEZONE = DigitalUsageAnalyticsService::TIMEZONE;

    /** @var list<string> */
    public const SECTIONS = [
        'executive_summary',
        'overview_statistics',
        'activity_trends',
        'most_accessed_books',
        'most_downloaded_books',
        'detailed_records',
        'analytical_insights',
    ];

    public function __construct(
        private readonly DigitalReportChartRenderer $chartRenderer,
    ) {}

    /**
     * @param  array{
     *     title?: string|null,
     *     range?: string|null,
     *     start_date?: string|null,
     *     end_date?: string|null,
     *     type?: string|null,
     *     sections?: list<string>|null
     * }  $options
     * @return array<string, mixed>
     */
    public function build(array $options, User $preparedBy): array
    {
        $now = now()->toImmutable()->setTimezone(self::TIMEZONE);
        $title = trim((string) ($options['title'] ?? ''));
        if ($title === '') {
            $title = 'Digital Resource Usage Report';
        }

        $range = in_array($options['range'] ?? null, DigitalUsageAnalyticsService::PRESET_RANGES, true)
            ? (string) $options['range']
            : '30d';

        $period = $this->resolvePeriod(
            $now,
            $range,
            $options['start_date'] ?? null,
            $options['end_date'] ?? null,
        );

        $activityType = in_array($options['type'] ?? null, ['all', 'view', 'download'], true)
            ? (string) $options['type']
            : 'all';

        $requestedSections = $options['sections'] ?? self::SECTIONS;
        $sections = array_values(array_intersect(self::SECTIONS, $requestedSections));
        if ($sections === []) {
            $sections = self::SECTIONS;
        }
        $sectionFlags = array_fill_keys(self::SECTIONS, false);
        foreach ($sections as $section) {
            $sectionFlags[$section] = true;
        }

        $startUtc = $period['start']->utc();
        $endUtc = $period['end']->utc();
        $prevStartUtc = $period['previousStart']->utc();
        $prevEndUtc = $period['previousEnd']->utc();

        $currentCounts = $this->periodCounts($startUtc, $endUtc, $activityType);
        $previousCounts = $this->periodCounts($prevStartUtc, $prevEndUtc, $activityType);

        $mostAccessedBooks = $activityType === 'download'
            ? []
            : $this->rankedBooks($startUtc, $endUtc, DigitalActivityType::View, 15);
        $mostDownloadedBooks = $activityType === 'view'
            ? []
            : $this->rankedBooks($startUtc, $endUtc, DigitalActivityType::Download, 15);

        $comparisonBooks = $this->viewsVsDownloadsByBook($startUtc, $endUtc, $activityType, 6);
        $interval = $this->defaultInterval($period['start'], $period['end']);
        $trendAndPeak = $this->trendsAndPeakPattern($period['start'], $period['end'], $interval, $activityType);

        $insights = $this->insights(
            $startUtc,
            $endUtc,
            $currentCounts['views'],
            $currentCounts['downloads'],
            $trendAndPeak['peakDay'],
            $trendAndPeak['peakHour'],
            $activityType,
        );

        $totalActivitiesCurrent = $currentCounts['total'];
        $totalActivitiesPrevious = $previousCounts['total'];

        $summary = [
            'totalViews' => $this->kpiMetric($currentCounts['views'], $previousCounts['views']),
            'totalDownloads' => $this->kpiMetric($currentCounts['downloads'], $previousCounts['downloads']),
            'uniqueUsers' => $this->kpiMetric($currentCounts['uniqueUsers'], $previousCounts['uniqueUsers']),
            'totalActivities' => $this->kpiMetric($totalActivitiesCurrent, $totalActivitiesPrevious),
            'mostAccessedBook' => $mostAccessedBooks[0] ?? null,
            'mostDownloadedBook' => $mostDownloadedBooks[0] ?? null,
        ];

        $charts = [
            'trends' => $sectionFlags['activity_trends']
                ? $this->chartRenderer->renderTrendsChart($trendAndPeak['points'], $interval, $activityType)
                : null,
            'viewsVsDownloads' => $sectionFlags['activity_trends']
                ? $this->chartRenderer->renderViewsVsDownloadsChart($comparisonBooks, $activityType)
                : null,
            'distribution' => $sectionFlags['activity_trends']
                ? $this->chartRenderer->renderDistributionChart($currentCounts['views'], $currentCounts['downloads'])
                : null,
        ];

        $records = $sectionFlags['detailed_records']
            ? $this->allMatchingRecords($startUtc, $endUtc, $activityType)
            : [];

        $narrative = $this->buildExecutiveNarrative($period['label'], $activityType, $summary, $insights);
        $analysis = $this->buildInsightsAndRecommendations($period['label'], $activityType, $summary, $insights);

        $referenceNumber = sprintf(
            'PLP-LRC-DUA-%s-%s',
            $now->format('Ymd'),
            strtoupper(Str::random(4)),
        );

        $filename = $period['range'] === 'custom'
            ? sprintf('Digital_Resource_Usage_Report_%s_to_%s.pdf', $period['start']->toDateString(), $period['end']->toDateString())
            : sprintf('Digital_Resource_Usage_Report_%s.pdf', $now->toDateString());

        $activityTypeLabel = match ($activityType) {
            'view' => 'Digital Book Views Only',
            'download' => 'PDF Downloads Only',
            default => 'All Digital Activities (Views & Downloads)',
        };

        $preparedBy->loadMissing('role');

        return [
            'filename' => $filename,
            'meta' => [
                'referenceNumber' => $referenceNumber,
                'title' => $title,
                'institutionName' => 'Pamantasan ng Lungsod ng Pasig',
                'libraryName' => 'Learning Resource Center — University Library',
                'systemName' => config('app.name', 'PLP Library Borrowing System'),
                'periodLabel' => $period['label'],
                'periodRangeText' => $period['start']->format('F j, Y').' to '.$period['end']->format('F j, Y'),
                'previousPeriodText' => $period['previousStart']->format('F j, Y').' to '.$period['previousEnd']->format('F j, Y'),
                'generatedAt' => $now->format('F j, Y · g:i A').' PHT',
                'generatedDateShort' => $now->format('M j, Y'),
                'preparedByName' => $preparedBy->name,
                'preparedByRole' => ucfirst($preparedBy->role !== null ? $preparedBy->role->name : 'Library Staff'),
                'activityType' => $activityType,
                'activityTypeLabel' => $activityTypeLabel,
                'intervalLabel' => ucfirst($interval),
                'confidentiality' => 'Official Institutional Document — For Administrative Use',
                'logo' => $this->imageDataUri(public_path('assets/plp-lrc-logo.png'))
                    ?? $this->imageDataUri(public_path('assets/plp-seal.png')),
            ],
            'sections' => $sectionFlags,
            'summary' => $summary,
            'narrative' => $narrative,
            'charts' => $charts,
            'mostAccessedBooks' => $mostAccessedBooks,
            'mostDownloadedBooks' => $mostDownloadedBooks,
            'records' => $records,
            'insights' => $insights,
            'observations' => $analysis['observations'],
            'recommendations' => $analysis['recommendations'],
        ];
    }

    /**
     * @return array{
     *     range: string,
     *     label: string,
     *     start: CarbonImmutable,
     *     end: CarbonImmutable,
     *     previousStart: CarbonImmutable,
     *     previousEnd: CarbonImmutable
     * }
     */
    private function resolvePeriod(
        CarbonImmutable $now,
        string $range,
        ?string $startDate,
        ?string $endDate,
    ): array {
        $today = $now->startOfDay();

        if ($range === 'custom' && ($startDate !== null || $endDate !== null)) {
            $parsedEnd = $endDate !== null
                ? CarbonImmutable::parse($endDate, self::TIMEZONE)->endOfDay()
                : $now;
            $parsedStart = $startDate !== null
                ? CarbonImmutable::parse($startDate, self::TIMEZONE)->startOfDay()
                : $parsedEnd->subDays(29)->startOfDay();

            if ($parsedStart->greaterThan($parsedEnd)) {
                [$parsedStart, $parsedEnd] = [$parsedEnd->startOfDay(), $parsedStart->endOfDay()];
            }

            $start = $parsedStart;
            $end = $parsedEnd;
            $label = $start->format('M j, Y').' – '.$end->format('M j, Y');
        } else {
            if ($range === 'custom') {
                $range = '30d';
            }

            [$start, $end, $label] = match ($range) {
                'today' => [$today, $now, 'Today'],
                '7d' => [$today->subDays(6), $now, 'Last 7 Days'],
                '90d' => [$today->subDays(89), $now, 'Last 90 Days'],
                'year' => [$today->startOfYear(), $now, 'This Year ('.$now->format('Y').')'],
                default => [$today->subDays(29), $now, 'Last 30 Days'],
            };
        }

        $durationSeconds = max(1, (int) $start->diffInSeconds($end));
        $previousEnd = $start->subSecond();
        $previousStart = $previousEnd->subSeconds($durationSeconds);

        return [
            'range' => $range,
            'label' => $label,
            'start' => $start,
            'end' => $end,
            'previousStart' => $previousStart,
            'previousEnd' => $previousEnd,
        ];
    }

    private function defaultInterval(CarbonImmutable $start, CarbonImmutable $end): string
    {
        $days = (int) $start->diffInDays($end);

        if ($days > 180) {
            return 'monthly';
        }

        if ($days > 45) {
            return 'weekly';
        }

        return 'daily';
    }

    /**
     * @return array{views: int, downloads: int, total: int, uniqueUsers: int}
     */
    private function periodCounts(CarbonImmutable $startUtc, CarbonImmutable $endUtc, string $activityType): array
    {
        $query = DB::table('digital_book_activities')
            ->where('occurred_at', '>=', $startUtc)
            ->where('occurred_at', '<=', $endUtc);

        if ($activityType !== 'all') {
            $query->where('activity_type', $activityType);
        }

        $row = $query
            ->selectRaw('SUM(CASE WHEN activity_type = ? THEN 1 ELSE 0 END) as views_count', [DigitalActivityType::View->value])
            ->selectRaw('SUM(CASE WHEN activity_type = ? THEN 1 ELSE 0 END) as downloads_count', [DigitalActivityType::Download->value])
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('COUNT(DISTINCT user_id) as unique_users_count')
            ->first();

        return [
            'views' => (int) ($row->views_count ?? 0),
            'downloads' => (int) ($row->downloads_count ?? 0),
            'total' => (int) ($row->total_count ?? 0),
            'uniqueUsers' => (int) ($row->unique_users_count ?? 0),
        ];
    }

    /**
     * @return array{value: int, previous: int, changePercent: ?float}
     */
    private function kpiMetric(int $current, int $previous): array
    {
        return [
            'value' => $current,
            'previous' => $previous,
            'changePercent' => $previous > 0
                ? round((($current - $previous) / $previous) * 100, 1)
                : null,
        ];
    }

    /**
     * @return list<array{rank: int, id: int, title: string, author: string, views: int, downloads: int, total: int}>
     */
    private function rankedBooks(
        CarbonImmutable $startUtc,
        CarbonImmutable $endUtc,
        DigitalActivityType $primaryType,
        int $limit,
    ): array {
        $primaryColumn = $primaryType === DigitalActivityType::View ? 'views_count' : 'downloads_count';

        $rows = DB::table('digital_book_activities')
            ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
            ->where('digital_book_activities.occurred_at', '>=', $startUtc)
            ->where('digital_book_activities.occurred_at', '<=', $endUtc)
            ->groupBy('books.id', 'books.title', 'books.author')
            ->select('books.id', 'books.title', 'books.author')
            ->selectRaw('SUM(CASE WHEN digital_book_activities.activity_type = ? THEN 1 ELSE 0 END) as views_count', [DigitalActivityType::View->value])
            ->selectRaw('SUM(CASE WHEN digital_book_activities.activity_type = ? THEN 1 ELSE 0 END) as downloads_count', [DigitalActivityType::Download->value])
            ->selectRaw('COUNT(*) as total_count')
            ->havingRaw('SUM(CASE WHEN digital_book_activities.activity_type = ? THEN 1 ELSE 0 END) > 0', [$primaryType->value])
            ->orderByDesc($primaryColumn)
            ->orderBy('books.title')
            ->orderBy('books.id')
            ->limit($limit)
            ->get();

        $ranked = [];
        foreach ($rows as $index => $row) {
            $ranked[] = [
                'rank' => $index + 1,
                'id' => (int) $row->id,
                'title' => (string) $row->title,
                'author' => (string) ($row->author ?? '—'),
                'views' => (int) $row->views_count,
                'downloads' => (int) $row->downloads_count,
                'total' => (int) $row->total_count,
            ];
        }

        return $ranked;
    }

    /**
     * @return list<array{bookId: int, title: string, shortTitle: string, views: int, downloads: int, total: int}>
     */
    private function viewsVsDownloadsByBook(
        CarbonImmutable $startUtc,
        CarbonImmutable $endUtc,
        string $activityType,
        int $limit,
    ): array {
        $query = DB::table('digital_book_activities')
            ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
            ->where('digital_book_activities.occurred_at', '>=', $startUtc)
            ->where('digital_book_activities.occurred_at', '<=', $endUtc);

        if ($activityType !== 'all') {
            $query->where('digital_book_activities.activity_type', $activityType);
        }

        $rows = $query
            ->groupBy('books.id', 'books.title')
            ->select('books.id', 'books.title')
            ->selectRaw('SUM(CASE WHEN digital_book_activities.activity_type = ? THEN 1 ELSE 0 END) as views_count', [DigitalActivityType::View->value])
            ->selectRaw('SUM(CASE WHEN digital_book_activities.activity_type = ? THEN 1 ELSE 0 END) as downloads_count', [DigitalActivityType::Download->value])
            ->selectRaw('COUNT(*) as total_count')
            ->orderByDesc('total_count')
            ->orderBy('books.title')
            ->orderBy('books.id')
            ->limit($limit)
            ->get();

        return array_values($rows->map(fn (object $row): array => [
            'bookId' => (int) $row->id,
            'title' => (string) $row->title,
            'shortTitle' => Str::limit((string) $row->title, 24),
            'views' => (int) $row->views_count,
            'downloads' => (int) $row->downloads_count,
            'total' => (int) $row->total_count,
        ])->all());
    }

    /**
     * @return array{points: list<array{date: string, views: int, downloads: int, total: int}>, peakDay: ?string, peakHour: ?int}
     */
    private function trendsAndPeakPattern(
        CarbonImmutable $startLocal,
        CarbonImmutable $endLocal,
        string $interval,
        string $activityType,
    ): array {
        /** @var array<string, array{views: int, downloads: int}> $buckets */
        $buckets = [];

        $cursor = match ($interval) {
            'weekly' => $startLocal->startOfWeek(CarbonImmutable::MONDAY),
            'monthly' => $startLocal->startOfMonth(),
            default => $startLocal->startOfDay(),
        };

        $endCursor = match ($interval) {
            'weekly' => $endLocal->startOfWeek(CarbonImmutable::MONDAY),
            'monthly' => $endLocal->startOfMonth(),
            default => $endLocal->startOfDay(),
        };

        while ($cursor->lessThanOrEqualTo($endCursor)) {
            $buckets[$cursor->toDateString()] = ['views' => 0, 'downloads' => 0];
            $cursor = match ($interval) {
                'weekly' => $cursor->addWeek(),
                'monthly' => $cursor->addMonth(),
                default => $cursor->addDay(),
            };
        }

        $weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        $dayCounts = array_fill(0, 7, 0);
        $hourCounts = array_fill(0, 24, 0);
        $totalEvents = 0;

        $query = DigitalBookActivity::query()
            ->occurredBetween($startLocal->utc(), $endLocal->utc())
            ->select('id', 'activity_type', 'occurred_at');

        if ($activityType !== 'all') {
            $query->ofType($activityType);
        }

        foreach ($query->lazyById() as $activity) {
            $local = $activity->occurred_at->toImmutable()->setTimezone(self::TIMEZONE);
            $bucketKey = match ($interval) {
                'weekly' => $local->startOfWeek(CarbonImmutable::MONDAY)->toDateString(),
                'monthly' => $local->startOfMonth()->toDateString(),
                default => $local->toDateString(),
            };

            if (isset($buckets[$bucketKey])) {
                if ($activity->activity_type === DigitalActivityType::View) {
                    $buckets[$bucketKey]['views']++;
                } else {
                    $buckets[$bucketKey]['downloads']++;
                }
            }

            $dayCounts[$local->dayOfWeekIso - 1]++;
            $hourCounts[$local->hour]++;
            $totalEvents++;
        }

        $points = [];
        foreach ($buckets as $date => $counts) {
            $points[] = [
                'date' => $date,
                'views' => $counts['views'],
                'downloads' => $counts['downloads'],
                'total' => $counts['views'] + $counts['downloads'],
            ];
        }

        $peakDay = null;
        $peakHour = null;
        if ($totalEvents > 0) {
            $maxDay = max($dayCounts);
            $dayIdx = array_search($maxDay, $dayCounts, true);
            if ($dayIdx !== false) {
                $peakDay = $weekdays[$dayIdx];
            }

            $maxHour = max($hourCounts);
            $hourIdx = array_search($maxHour, $hourCounts, true);
            if ($hourIdx !== false) {
                $peakHour = (int) $hourIdx;
            }
        }

        return [
            'points' => $points,
            'peakDay' => $peakDay,
            'peakHour' => $peakHour,
        ];
    }

    /**
     * @return array{
     *     downloadConversionRate: ?float,
     *     totalDigitalBooks: int,
     *     engagedDigitalBooks: int,
     *     engagementRate: ?float,
     *     peakDay: ?string,
     *     peakHour: ?int,
     *     peakHourFormatted: ?string,
     *     highViewsLowDownloads: list<array{title: string, author: string, views: int, downloads: int, downloadRate: float}>,
     *     zeroEngagementCount: int,
     *     zeroEngagementBooks: list<array{title: string, author: string}>
     * }
     */
    private function insights(
        CarbonImmutable $startUtc,
        CarbonImmutable $endUtc,
        int $totalViews,
        int $totalDownloads,
        ?string $peakDay,
        ?int $peakHour,
        string $activityType,
    ): array {
        $totalDigitalBooks = Book::query()->active()->hasDigitalFormat()->count();

        $engagedQuery = DB::table('digital_book_activities')
            ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
            ->join('digital_book_files', 'digital_book_files.book_id', '=', 'books.id')
            ->whereNull('books.archived_at')
            ->where('digital_book_activities.occurred_at', '>=', $startUtc)
            ->where('digital_book_activities.occurred_at', '<=', $endUtc);

        if ($activityType !== 'all') {
            $engagedQuery->where('digital_book_activities.activity_type', $activityType);
        }

        $engagedBookIds = $engagedQuery->distinct()->pluck('books.id');
        $engagedCount = $engagedBookIds->count();

        $zeroEngagementQuery = Book::query()
            ->active()
            ->hasDigitalFormat()
            ->when($engagedCount > 0, fn (Builder $query) => $query->whereNotIn('books.id', $engagedBookIds));

        $zeroEngagementCount = (clone $zeroEngagementQuery)->count();
        $zeroEngagementBooks = array_values(
            $zeroEngagementQuery
                ->orderBy('title')
                ->orderBy('id')
                ->limit(8)
                ->get(['title', 'author'])
                ->map(fn (Book $book): array => [
                    'title' => $book->title,
                    'author' => $book->author,
                ])->all(),
        );

        $highViewsLowDownloads = [];
        if ($activityType === 'all') {
            $rows = DB::table('digital_book_activities')
                ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
                ->where('digital_book_activities.occurred_at', '>=', $startUtc)
                ->where('digital_book_activities.occurred_at', '<=', $endUtc)
                ->groupBy('books.id', 'books.title', 'books.author')
                ->select('books.title', 'books.author')
                ->selectRaw('SUM(CASE WHEN digital_book_activities.activity_type = ? THEN 1 ELSE 0 END) as views_count', [DigitalActivityType::View->value])
                ->selectRaw('SUM(CASE WHEN digital_book_activities.activity_type = ? THEN 1 ELSE 0 END) as downloads_count', [DigitalActivityType::Download->value])
                ->havingRaw('SUM(CASE WHEN digital_book_activities.activity_type = ? THEN 1 ELSE 0 END) >= 2', [DigitalActivityType::View->value])
                ->orderByDesc('views_count')
                ->orderBy('books.title')
                ->limit(25)
                ->get();

            $highViewsLowDownloads = array_values(
                $rows
                    ->filter(fn (object $row): bool => (int) $row->views_count > 0 && ((int) $row->downloads_count / (int) $row->views_count) < 0.4)
                    ->take(5)
                    ->map(function (object $row): array {
                        $views = (int) $row->views_count;
                        $downloads = (int) $row->downloads_count;

                        return [
                            'title' => (string) $row->title,
                            'author' => (string) ($row->author ?? '—'),
                            'views' => $views,
                            'downloads' => $downloads,
                            'downloadRate' => round(($downloads / $views) * 100, 1),
                        ];
                    })->all(),
            );
        }

        $peakHourFormatted = $peakHour !== null
            ? CarbonImmutable::createFromTime($peakHour, 0, 0, 'UTC')->format('g:00 A')
            : null;

        return [
            'downloadConversionRate' => $totalViews > 0 ? round(($totalDownloads / $totalViews) * 100, 1) : null,
            'totalDigitalBooks' => $totalDigitalBooks,
            'engagedDigitalBooks' => $engagedCount,
            'engagementRate' => $totalDigitalBooks > 0 ? round(($engagedCount / $totalDigitalBooks) * 100, 1) : null,
            'peakDay' => $peakDay,
            'peakHour' => $peakHour,
            'peakHourFormatted' => $peakHourFormatted,
            'highViewsLowDownloads' => $highViewsLowDownloads,
            'zeroEngagementCount' => $zeroEngagementCount,
            'zeroEngagementBooks' => $zeroEngagementBooks,
        ];
    }

    /**
     * Fetch ALL matching activity records for the report (no pagination limit).
     *
     * @return list<array{no: int, book_title: string, book_author: string, user_name: string, user_meta: string, activity_type: string, occurred_at: string}>
     */
    private function allMatchingRecords(
        CarbonImmutable $startUtc,
        CarbonImmutable $endUtc,
        string $activityType,
    ): array {
        $query = DigitalBookActivity::query()
            ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
            ->join('users', 'users.id', '=', 'digital_book_activities.user_id')
            ->leftJoin('roles', 'roles.id', '=', 'users.role_id')
            ->where('digital_book_activities.occurred_at', '>=', $startUtc)
            ->where('digital_book_activities.occurred_at', '<=', $endUtc)
            ->select([
                'digital_book_activities.id',
                'digital_book_activities.activity_type',
                'digital_book_activities.occurred_at',
                'books.title as book_title',
                'books.author as book_author',
                'users.name as user_name',
                'users.student_id as user_student_id',
                'roles.name as user_role',
            ])
            ->orderByDesc('digital_book_activities.occurred_at')
            ->orderByDesc('digital_book_activities.id');

        if ($activityType !== 'all') {
            $query->where('digital_book_activities.activity_type', $activityType);
        }

        $records = [];
        $number = 1;
        foreach ($query->cursor() as $row) {
            $localTime = $row->occurred_at->toImmutable()->setTimezone(self::TIMEZONE);
            $studentId = $row->getAttribute('user_student_id');
            $role = $row->getAttribute('user_role');

            $records[] = [
                'no' => $number++,
                'book_title' => (string) $row->getAttribute('book_title'),
                'book_author' => (string) ($row->getAttribute('book_author') ?? ''),
                'user_name' => (string) $row->getAttribute('user_name'),
                'user_meta' => $studentId !== null ? 'ID: '.$studentId : ucfirst((string) ($role ?? 'User')),
                'activity_type' => $row->activity_type->label(),
                'occurred_at' => $localTime->format('M j, Y · g:i A'),
            ];
        }

        return $records;
    }

    /**
     * Generate a factual, data-driven executive narrative from actual metrics.
     *
     * @param  array<string, mixed>  $summary
     * @param  array<string, mixed>  $insights
     * @return list<string>
     */
    private function buildExecutiveNarrative(
        string $periodLabel,
        string $activityType,
        array $summary,
        array $insights,
    ): array {
        $total = (int) $summary['totalActivities']['value'];
        $views = (int) $summary['totalViews']['value'];
        $downloads = (int) $summary['totalDownloads']['value'];
        $uniqueUsers = (int) $summary['uniqueUsers']['value'];

        if ($total === 0) {
            return [
                sprintf(
                    'During the %s reporting period, no matching digital resource activities were recorded in the library system.',
                    strtolower($periodLabel),
                ),
                sprintf(
                    'The digital catalog currently maintains %d active digital %s available for student and staff access.',
                    (int) $insights['totalDigitalBooks'],
                    (int) $insights['totalDigitalBooks'] === 1 ? 'title' : 'titles',
                ),
            ];
        }

        $paragraphs = [];

        $scopePhrase = match ($activityType) {
            'view' => sprintf('%s digital book %s', number_format($views), $views === 1 ? 'view' : 'views'),
            'download' => sprintf('%s PDF %s', number_format($downloads), $downloads === 1 ? 'download' : 'downloads'),
            default => sprintf(
                '%s total digital resource %s (%s %s and %s %s)',
                number_format($total),
                $total === 1 ? 'interaction' : 'interactions',
                number_format($views),
                $views === 1 ? 'view' : 'views',
                number_format($downloads),
                $downloads === 1 ? 'download' : 'downloads',
            ),
        };

        $delta = $summary['totalActivities']['changePercent'];
        $deltaSentence = '';
        if ($delta !== null) {
            $direction = $delta > 0 ? 'an increase' : ($delta < 0 ? 'a decrease' : 'no change');
            $deltaSentence = $delta === 0.0
                ? ' Overall activity remained unchanged compared to the prior equivalent period.'
                : sprintf(
                    ' This represents %s of %.1f%% compared to the previous equivalent period (%s recorded).',
                    $direction,
                    abs((float) $delta),
                    number_format((int) $summary['totalActivities']['previous']),
                );
        }

        $paragraphs[] = sprintf(
            'During the %s reporting period, the Learning Resource Center recorded %s across %s distinct %s.%s',
            strtolower($periodLabel),
            $scopePhrase,
            number_format($uniqueUsers),
            $uniqueUsers === 1 ? 'user' : 'users',
            $deltaSentence,
        );

        $highlights = [];
        if ($summary['mostAccessedBook'] !== null) {
            $topViewed = $summary['mostAccessedBook'];
            $highlights[] = sprintf(
                '"%s" was the most accessed digital title with %s %s',
                $topViewed['title'],
                number_format((int) $topViewed['views']),
                (int) $topViewed['views'] === 1 ? 'view' : 'views',
            );
        }
        if ($summary['mostDownloadedBook'] !== null) {
            $topDownloaded = $summary['mostDownloadedBook'];
            $highlights[] = sprintf(
                '"%s" led PDF downloads with %s %s',
                $topDownloaded['title'],
                number_format((int) $topDownloaded['downloads']),
                (int) $topDownloaded['downloads'] === 1 ? 'download' : 'downloads',
            );
        }
        if ($insights['engagementRate'] !== null) {
            $highlights[] = sprintf(
                '%.1f%% of the active digital collection (%d of %d titles) recorded engagement during this window',
                (float) $insights['engagementRate'],
                (int) $insights['engagedDigitalBooks'],
                (int) $insights['totalDigitalBooks'],
            );
        }

        if ($highlights !== []) {
            $paragraphs[] = ucfirst(implode('; ', $highlights)).'.';
        }

        return $paragraphs;
    }

    /**
     * Separate factual observations from grounded, actionable recommendations.
     *
     * @param  array<string, mixed>  $summary
     * @param  array<string, mixed>  $insights
     * @return array{observations: list<string>, recommendations: list<string>}
     */
    private function buildInsightsAndRecommendations(
        string $periodLabel,
        string $activityType,
        array $summary,
        array $insights,
    ): array {
        $observations = [];
        $recommendations = [];

        $total = (int) $summary['totalActivities']['value'];
        $views = (int) $summary['totalViews']['value'];
        $downloads = (int) $summary['totalDownloads']['value'];

        if ($total === 0) {
            $observations[] = sprintf(
                'No digital book views or downloads were logged during the %s period.',
                strtolower($periodLabel),
            );
            if ((int) $insights['totalDigitalBooks'] > 0) {
                $recommendations[] = sprintf(
                    'Promote the %d active digital titles through student orientations, course syllabi, and catalog announcements to encourage adoption.',
                    (int) $insights['totalDigitalBooks'],
                );
            } else {
                $recommendations[] = 'Upload digital PDF copies for high-demand catalog titles so students can access references remotely.';
            }

            return ['observations' => $observations, 'recommendations' => $recommendations];
        }

        if ($summary['mostAccessedBook'] !== null) {
            $top = $summary['mostAccessedBook'];
            $observations[] = sprintf(
                'Most frequently accessed title: "%s" by %s (%s views, %s downloads).',
                $top['title'],
                $top['author'],
                number_format((int) $top['views']),
                number_format((int) $top['downloads']),
            );
        }

        if ($activityType === 'all' && $insights['downloadConversionRate'] !== null) {
            $observations[] = sprintf(
                'Download-to-view conversion rate stood at %.1f%% (%s downloads from %s views).',
                (float) $insights['downloadConversionRate'],
                number_format($downloads),
                number_format($views),
            );
        }

        if ($insights['peakDay'] !== null && $insights['peakHourFormatted'] !== null) {
            $observations[] = sprintf(
                'Peak digital usage occurred on %ss around %s (Philippine Time).',
                $insights['peakDay'],
                $insights['peakHourFormatted'],
            );
            $recommendations[] = sprintf(
                'Schedule digital catalog maintenance and bulk PDF uploads outside %s %s peak hours to minimize user disruption.',
                $insights['peakDay'],
                $insights['peakHourFormatted'],
            );
        }

        $delta = $summary['totalActivities']['changePercent'];
        if ($delta !== null) {
            if ($delta > 0) {
                $observations[] = sprintf(
                    'Total digital resource activity grew by %.1f%% compared to the immediately preceding period.',
                    (float) $delta,
                );
                $recommendations[] = 'Maintain acquisition momentum in top-performing subject categories where digital demand is rising.';
            } elseif ($delta < 0) {
                $observations[] = sprintf(
                    'Total digital resource activity declined by %.1f%% compared to the immediately preceding period.',
                    abs((float) $delta),
                );
                $recommendations[] = 'Review whether the dip aligns with academic calendar breaks or indicates a need for renewed digital resource outreach.';
            }
        }

        if ($insights['highViewsLowDownloads'] !== []) {
            $titles = array_map(fn (array $item): string => '"'.$item['title'].'"', array_slice($insights['highViewsLowDownloads'], 0, 3));
            $observations[] = sprintf(
                '%d digital %s received high online views with comparatively low downloads (<40%%): %s.',
                count($insights['highViewsLowDownloads']),
                count($insights['highViewsLowDownloads']) === 1 ? 'title' : 'titles',
                implode(', ', $titles),
            );
            $recommendations[] = 'Review high-view, low-download titles to confirm PDF file sizes, formatting, and download clarity meet student needs for offline study.';
        }

        if ((int) $insights['zeroEngagementCount'] > 0) {
            $observations[] = sprintf(
                '%d of %d active digital %s recorded zero engagement during this period.',
                (int) $insights['zeroEngagementCount'],
                (int) $insights['totalDigitalBooks'],
                (int) $insights['totalDigitalBooks'] === 1 ? 'title' : 'titles',
            );
            $recommendations[] = 'Feature zero-engagement digital titles in library bulletins or faculty reading lists to improve discoverability.';
        }

        if ($recommendations === []) {
            $recommendations[] = 'Continue monitoring monthly digital engagement trends to guide future digital collection acquisitions and renewals.';
        }

        return [
            'observations' => $observations,
            'recommendations' => $recommendations,
        ];
    }

    private function imageDataUri(string $path): ?string
    {
        if (! is_file($path) || ! is_readable($path)) {
            return null;
        }

        $contents = file_get_contents($path);
        if ($contents === false) {
            return null;
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $mime = match ($extension) {
            'jpg', 'jpeg' => 'image/jpeg',
            'svg' => 'image/svg+xml',
            default => 'image/png',
        };

        return 'data:'.$mime.';base64,'.base64_encode($contents);
    }
}
