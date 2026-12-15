<?php

namespace App\Services;

use App\Enums\DigitalActivityType;
use App\Enums\DigitalBorrowingRequestStatus;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\DigitalBorrowingRequest;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Builds complete, unpaginated, server-side report data for official
 * Digital Borrowing & Resource Usage PDF reports.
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
     *     sections?: list<string>|null
     * }  $options
     * @return array<string, mixed>
     */
    public function build(array $options, User $preparedBy): array
    {
        $now = now()->toImmutable()->setTimezone(self::TIMEZONE);
        $title = trim((string) ($options['title'] ?? ''));
        if ($title === '') {
            $title = 'Digital Borrowing & Usage Report';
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

        $currentCounts = $this->periodCounts($startUtc, $endUtc);
        $previousCounts = $this->periodCounts($prevStartUtc, $prevEndUtc);

        $currentApprovedBorrows = $this->approvedBorrowsCount($startUtc, $endUtc);
        $previousApprovedBorrows = $this->approvedBorrowsCount($prevStartUtc, $prevEndUtc);
        $requestDistribution = $this->requestStatusDistribution($startUtc, $endUtc);

        $mostAccessedBooks = $this->rankedViewedBooks($startUtc, $endUtc, 15);

        $interval = $this->defaultInterval($period['start'], $period['end']);
        $trendAndPeak = $this->trendsAndPeakPattern($period['start'], $period['end'], $interval);

        $insights = $this->insights(
            $startUtc,
            $endUtc,
            $requestDistribution,
            $trendAndPeak['peakDay'],
            $trendAndPeak['peakHour'],
        );

        $summary = [
            'totalViews' => $this->kpiMetric($currentCounts['views'], $previousCounts['views']),
            'approvedDigitalBorrows' => $this->kpiMetric($currentApprovedBorrows, $previousApprovedBorrows),
            'uniqueUsers' => $this->kpiMetric($currentCounts['uniqueUsers'], $previousCounts['uniqueUsers']),
            'mostAccessedBook' => $mostAccessedBooks[0] ?? null,
        ];

        $charts = [
            'trends' => $sectionFlags['activity_trends']
                ? $this->chartRenderer->renderTrendsChart($trendAndPeak['points'], $interval)
                : null,
            'mostAccessed' => $sectionFlags['activity_trends']
                ? $this->chartRenderer->renderMostAccessedBooksChart($mostAccessedBooks)
                : null,
            'requestDistribution' => $sectionFlags['activity_trends']
                ? $this->chartRenderer->renderRequestDistributionChart($requestDistribution)
                : null,
        ];

        $records = $sectionFlags['detailed_records']
            ? $this->allMatchingRecords($startUtc, $endUtc)
            : [];

        $narrative = $this->buildExecutiveNarrative($period['label'], $summary, $insights);
        $analysis = $this->buildInsightsAndRecommendations($period['label'], $summary, $insights);

        $referenceNumber = sprintf(
            'PLP-LRC-DBA-%s-%s',
            $now->format('Ymd'),
            strtoupper(Str::random(4)),
        );

        $filename = $period['range'] === 'custom'
            ? sprintf('Digital_Resource_Usage_Report_%s_to_%s.pdf', $period['start']->toDateString(), $period['end']->toDateString())
            : sprintf('Digital_Resource_Usage_Report_%s.pdf', $now->toDateString());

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
                'intervalLabel' => ucfirst($interval),
                'confidentiality' => 'Official Institutional Document — For Administrative Use',
                'logo' => $this->imageDataUri(public_path('assets/plp-lrc-logo.png'))
                    ?? $this->imageDataUri(public_path('assets/plp-seal.png')),
            ],
            'sections' => $sectionFlags,
            'summary' => $summary,
            'requestDistribution' => $requestDistribution,
            'narrative' => $narrative,
            'charts' => $charts,
            'mostAccessedBooks' => $mostAccessedBooks,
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
     * @return array{views: int, uniqueUsers: int}
     */
    private function periodCounts(CarbonImmutable $startUtc, CarbonImmutable $endUtc): array
    {
        $row = DB::table('digital_book_activities')
            ->where('activity_type', DigitalActivityType::View->value)
            ->where('occurred_at', '>=', $startUtc)
            ->where('occurred_at', '<=', $endUtc)
            ->selectRaw('COUNT(*) as views_count')
            ->selectRaw('COUNT(DISTINCT user_id) as unique_users_count')
            ->first();

        return [
            'views' => (int) ($row->views_count ?? 0),
            'uniqueUsers' => (int) ($row->unique_users_count ?? 0),
        ];
    }

    private function approvedBorrowsCount(CarbonImmutable $startUtc, CarbonImmutable $endUtc): int
    {
        return DigitalBorrowingRequest::query()
            ->where('status', DigitalBorrowingRequestStatus::Approved->value)
            ->whereNotNull('reviewed_at')
            ->where('reviewed_at', '>=', $startUtc)
            ->where('reviewed_at', '<=', $endUtc)
            ->count();
    }

    /**
     * @return array{approved: int, pending: int, rejected: int, cancelled: int, total: int}
     */
    private function requestStatusDistribution(CarbonImmutable $startUtc, CarbonImmutable $endUtc): array
    {
        $row = DB::table('digital_borrowing_requests')
            ->where('requested_at', '>=', $startUtc)
            ->where('requested_at', '<=', $endUtc)
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as approved_count', [DigitalBorrowingRequestStatus::Approved->value])
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as pending_count', [DigitalBorrowingRequestStatus::Pending->value])
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as rejected_count', [DigitalBorrowingRequestStatus::Rejected->value])
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as cancelled_count', [DigitalBorrowingRequestStatus::Cancelled->value])
            ->selectRaw('COUNT(*) as total_count')
            ->first();

        return [
            'approved' => (int) ($row->approved_count ?? 0),
            'pending' => (int) ($row->pending_count ?? 0),
            'rejected' => (int) ($row->rejected_count ?? 0),
            'cancelled' => (int) ($row->cancelled_count ?? 0),
            'total' => (int) ($row->total_count ?? 0),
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
     * @return list<array{rank: int, id: int, title: string, author: string, views: int}>
     */
    private function rankedViewedBooks(
        CarbonImmutable $startUtc,
        CarbonImmutable $endUtc,
        int $limit,
    ): array {
        $rows = DB::table('digital_book_activities')
            ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
            ->where('digital_book_activities.activity_type', DigitalActivityType::View->value)
            ->where('digital_book_activities.occurred_at', '>=', $startUtc)
            ->where('digital_book_activities.occurred_at', '<=', $endUtc)
            ->groupBy('books.id', 'books.title', 'books.author')
            ->select('books.id', 'books.title', 'books.author')
            ->selectRaw('COUNT(*) as views_count')
            ->orderByDesc('views_count')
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
            ];
        }

        return $ranked;
    }

    /**
     * @return array{points: list<array{date: string, views: int}>, peakDay: ?string, peakHour: ?int}
     */
    private function trendsAndPeakPattern(
        CarbonImmutable $startLocal,
        CarbonImmutable $endLocal,
        string $interval,
    ): array {
        /** @var array<string, int> $buckets */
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
            $buckets[$cursor->toDateString()] = 0;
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

        foreach (DigitalBookActivity::query()
            ->views()
            ->occurredBetween($startLocal->utc(), $endLocal->utc())
            ->select('id', 'occurred_at')
            ->lazyById() as $activity) {
            $local = $activity->occurred_at->toImmutable()->setTimezone(self::TIMEZONE);
            $bucketKey = match ($interval) {
                'weekly' => $local->startOfWeek(CarbonImmutable::MONDAY)->toDateString(),
                'monthly' => $local->startOfMonth()->toDateString(),
                default => $local->toDateString(),
            };

            if (isset($buckets[$bucketKey])) {
                $buckets[$bucketKey]++;
            }

            $dayCounts[$local->dayOfWeekIso - 1]++;
            $hourCounts[$local->hour]++;
            $totalEvents++;
        }

        $points = [];
        foreach ($buckets as $date => $views) {
            $points[] = [
                'date' => $date,
                'views' => $views,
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
     * @param  array{approved: int, pending: int, rejected: int, cancelled: int, total: int}  $requestDistribution
     * @return array{
     *     approvalRate: ?float,
     *     totalDigitalBooks: int,
     *     engagedDigitalBooks: int,
     *     engagementRate: ?float,
     *     peakDay: ?string,
     *     peakHour: ?int,
     *     peakHourFormatted: ?string,
     *     zeroEngagementCount: int,
     *     zeroEngagementBooks: list<array{title: string, author: string}>
     * }
     */
    private function insights(
        CarbonImmutable $startUtc,
        CarbonImmutable $endUtc,
        array $requestDistribution,
        ?string $peakDay,
        ?int $peakHour,
    ): array {
        $totalDigitalBooks = Book::query()->active()->hasDigitalFormat()->count();

        $engagedBookIds = DB::table('digital_book_activities')
            ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
            ->join('digital_book_files', 'digital_book_files.book_id', '=', 'books.id')
            ->whereNull('books.archived_at')
            ->where('digital_book_activities.activity_type', DigitalActivityType::View->value)
            ->where('digital_book_activities.occurred_at', '>=', $startUtc)
            ->where('digital_book_activities.occurred_at', '<=', $endUtc)
            ->distinct()
            ->pluck('books.id');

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

        $reviewedTotal = $requestDistribution['approved'] + $requestDistribution['rejected'];
        $approvalRate = $reviewedTotal > 0
            ? round(($requestDistribution['approved'] / $reviewedTotal) * 100, 1)
            : null;

        $peakHourFormatted = $peakHour !== null
            ? CarbonImmutable::createFromTime($peakHour, 0, 0, 'UTC')->format('g:00 A')
            : null;

        return [
            'approvalRate' => $approvalRate,
            'totalDigitalBooks' => $totalDigitalBooks,
            'engagedDigitalBooks' => $engagedCount,
            'engagementRate' => $totalDigitalBooks > 0 ? round(($engagedCount / $totalDigitalBooks) * 100, 1) : null,
            'peakDay' => $peakDay,
            'peakHour' => $peakHour,
            'peakHourFormatted' => $peakHourFormatted,
            'zeroEngagementCount' => $zeroEngagementCount,
            'zeroEngagementBooks' => $zeroEngagementBooks,
        ];
    }

    /**
     * Fetch ALL matching view records for the report (no pagination limit).
     *
     * @return list<array{no: int, book_title: string, book_author: string, user_name: string, user_meta: string, activity_type: string, occurred_at: string}>
     */
    private function allMatchingRecords(
        CarbonImmutable $startUtc,
        CarbonImmutable $endUtc,
    ): array {
        $query = DigitalBookActivity::query()
            ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
            ->join('users', 'users.id', '=', 'digital_book_activities.user_id')
            ->leftJoin('roles', 'roles.id', '=', 'users.role_id')
            ->where('digital_book_activities.activity_type', DigitalActivityType::View->value)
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
     * @param  array<string, mixed>  $summary
     * @param  array<string, mixed>  $insights
     * @return list<string>
     */
    private function buildExecutiveNarrative(
        string $periodLabel,
        array $summary,
        array $insights,
    ): array {
        $views = (int) $summary['totalViews']['value'];
        $approvedBorrows = (int) $summary['approvedDigitalBorrows']['value'];
        $uniqueUsers = (int) $summary['uniqueUsers']['value'];

        if ($views === 0 && $approvedBorrows === 0) {
            return [
                sprintf(
                    'During the %s reporting period, no digital book viewing activities or approved digital borrows were recorded in the library system.',
                    strtolower($periodLabel),
                ),
                sprintf(
                    'The digital catalog currently maintains %d active digital %s available for administrator-approved viewing access.',
                    (int) $insights['totalDigitalBooks'],
                    (int) $insights['totalDigitalBooks'] === 1 ? 'title' : 'titles',
                ),
            ];
        }

        $paragraphs = [];

        $delta = $summary['totalViews']['changePercent'];
        $deltaSentence = '';
        if ($delta !== null) {
            $direction = $delta > 0 ? 'an increase' : ($delta < 0 ? 'a decrease' : 'no change');
            $deltaSentence = $delta === 0.0
                ? ' Overall digital viewing activity remained unchanged compared to the prior equivalent period.'
                : sprintf(
                    ' This represents %s of %.1f%% compared to the previous equivalent period (%s views recorded).',
                    $direction,
                    abs((float) $delta),
                    number_format((int) $summary['totalViews']['previous']),
                );
        }

        $paragraphs[] = sprintf(
            'During the %s reporting period, the Learning Resource Center recorded %s digital book %s across %s distinct %s, with %s approved digital borrowing %s.%s',
            strtolower($periodLabel),
            number_format($views),
            $views === 1 ? 'view' : 'views',
            number_format($uniqueUsers),
            $uniqueUsers === 1 ? 'user' : 'users',
            number_format($approvedBorrows),
            $approvedBorrows === 1 ? 'request' : 'requests',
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
        if ($insights['engagementRate'] !== null) {
            $highlights[] = sprintf(
                '%.1f%% of the active digital collection (%d of %d titles) recorded views during this window',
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
     * @param  array<string, mixed>  $summary
     * @param  array<string, mixed>  $insights
     * @return array{observations: list<string>, recommendations: list<string>}
     */
    private function buildInsightsAndRecommendations(
        string $periodLabel,
        array $summary,
        array $insights,
    ): array {
        $observations = [];
        $recommendations = [];

        $views = (int) $summary['totalViews']['value'];

        if ($views === 0) {
            $observations[] = sprintf(
                'No digital book PDF views were logged during the %s period.',
                strtolower($periodLabel),
            );
            if ((int) $insights['totalDigitalBooks'] > 0) {
                $recommendations[] = sprintf(
                    'Promote the %d active digital titles through student orientations, course syllabi, and catalog announcements to encourage digital borrowing.',
                    (int) $insights['totalDigitalBooks'],
                );
            } else {
                $recommendations[] = 'Upload digital PDF copies for high-demand catalog titles so students can request remote viewing access.';
            }

            return ['observations' => $observations, 'recommendations' => $recommendations];
        }

        if ($insights['peakDay'] !== null && $insights['peakHourFormatted'] !== null) {
            $observations[] = sprintf(
                'Peak digital viewing activity occurred on %s around %s (Philippine time).',
                $insights['peakDay'],
                $insights['peakHourFormatted'],
            );
        }

        if ($insights['approvalRate'] !== null) {
            $observations[] = sprintf(
                'Administrator digital borrowing approval rate stood at %.1f%% for reviewed requests in this period.',
                (float) $insights['approvalRate'],
            );
        }

        if ($insights['engagementRate'] !== null) {
            $observations[] = sprintf(
                '%d of %d active digital titles (%.1f%%) were viewed during the reporting window.',
                (int) $insights['engagedDigitalBooks'],
                (int) $insights['totalDigitalBooks'],
                (float) $insights['engagementRate'],
            );
        }

        if ((int) $insights['zeroEngagementCount'] > 0) {
            $recommendations[] = sprintf(
                'Review visibility and cataloging metadata for the %d digital %s with zero recorded views.',
                (int) $insights['zeroEngagementCount'],
                (int) $insights['zeroEngagementCount'] === 1 ? 'title' : 'titles',
            );
        }

        if ($summary['mostAccessedBook'] !== null) {
            $recommendations[] = sprintf(
                'Prioritize additional physical or digital study materials aligned with high-demand titles such as "%s".',
                $summary['mostAccessedBook']['title'],
            );
        }

        if ($recommendations === []) {
            $recommendations[] = 'Continue monitoring digital viewing trends and administrator turnaround times to maintain high borrower satisfaction.';
        }

        return [
            'observations' => $observations,
            'recommendations' => $recommendations,
        ];
    }

    private function imageDataUri(string $path): ?string
    {
        if (! is_file($path)) {
            return null;
        }

        $bytes = @file_get_contents($path);
        if ($bytes === false || $bytes === '') {
            return null;
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $mime = match ($extension) {
            'jpg', 'jpeg' => 'image/jpeg',
            'svg' => 'image/svg+xml',
            'webp' => 'image/webp',
            default => 'image/png',
        };

        return sprintf('data:%s;base64,%s', $mime, base64_encode($bytes));
    }
}
