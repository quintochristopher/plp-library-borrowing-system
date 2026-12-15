<?php

namespace App\Services;

use App\Enums\DigitalActivityType;
use App\Enums\DigitalBorrowingRequestStatus;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\DigitalBorrowingRequest;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Server-side analytics aggregation for digital book PDF views and digital borrowing requests.
 *
 * @phpstan-type KpiMetric array{value: int, previous: int, changePercent: ?float}
 * @phpstan-type RankedBook array{id: int, title: string, author: string, count: int, href: string}
 * @phpstan-type TrendPoint array{date: string, views: int}
 * @phpstan-type RankedChartPoint array{bookId: int, title: string, shortTitle: string, author: string, count: int, href: string}
 * @phpstan-type ActivityRow array{
 *     id: int,
 *     activity_type: string,
 *     occurred_at: string,
 *     occurred_at_formatted: string,
 *     book: array{id: int, title: string, author: string, href: string},
 *     user: array{id: int, name: string, student_id: ?string, role: ?string}
 * }
 */
class DigitalUsageAnalyticsService
{
    public const TIMEZONE = 'Asia/Manila';

    /** @var list<string> */
    public const PRESET_RANGES = ['today', '7d', '30d', '90d', 'year', 'custom'];

    /** @var list<string> */
    public const INTERVALS = ['daily', 'weekly', 'monthly'];

    /** @var list<string> */
    public const SORT_COLUMNS = ['occurred_at', 'book_title', 'user_name'];

    /** @var list<string> */
    private const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    /**
     * Build the full Digital Usage Analytics payload for the given validated filters.
     *
     * @param  array{
     *     range?: string|null,
     *     start_date?: string|null,
     *     end_date?: string|null,
     *     interval?: string|null,
     *     search?: string|null,
     *     sort?: string|null,
     *     direction?: string|null
     * }  $filters
     * @return array<string, mixed>
     */
    public function build(array $filters): array
    {
        $now = now()->toImmutable()->setTimezone(self::TIMEZONE);
        $range = in_array($filters['range'] ?? null, self::PRESET_RANGES, true)
            ? (string) $filters['range']
            : '30d';

        $period = $this->resolvePeriod(
            $now,
            $range,
            $filters['start_date'] ?? null,
            $filters['end_date'] ?? null,
        );

        $interval = in_array($filters['interval'] ?? null, self::INTERVALS, true)
            ? (string) $filters['interval']
            : $this->defaultInterval($period['start'], $period['end']);

        $startUtc = $period['start']->utc();
        $endUtc = $period['end']->utc();
        $prevStartUtc = $period['previousStart']->utc();
        $prevEndUtc = $period['previousEnd']->utc();

        $currentCounts = $this->periodCounts($startUtc, $endUtc);
        $previousCounts = $this->periodCounts($prevStartUtc, $prevEndUtc);

        $currentApprovedBorrows = $this->approvedBorrowsCount($startUtc, $endUtc);
        $previousApprovedBorrows = $this->approvedBorrowsCount($prevStartUtc, $prevEndUtc);
        $pendingDigitalRequests = DigitalBorrowingRequest::query()->pending()->count();

        $mostAccessedBooks = $this->rankedViewedBooks($startUtc, $endUtc, 8);
        $requestDistribution = $this->requestStatusDistribution($startUtc, $endUtc);

        $trendAndPattern = $this->trendsAndPeakPattern($period['start'], $period['end'], $interval);
        $insights = $this->insights(
            $startUtc,
            $endUtc,
            $requestDistribution,
            $trendAndPattern['peakDay'],
            $trendAndPattern['peakHour'],
        );

        $search = trim((string) ($filters['search'] ?? ''));
        $sort = in_array($filters['sort'] ?? null, self::SORT_COLUMNS, true)
            ? (string) $filters['sort']
            : 'occurred_at';
        $direction = ($filters['direction'] ?? 'desc') === 'asc' ? 'asc' : 'desc';

        $activities = $this->paginatedActivities($startUtc, $endUtc, $search, $sort, $direction);

        return [
            'filters' => [
                'range' => $period['range'],
                'start_date' => $period['start']->toDateString(),
                'end_date' => $period['end']->toDateString(),
                'interval' => $interval,
                'search' => $search,
                'sort' => $sort,
                'direction' => $direction,
            ],
            'period' => [
                'label' => $period['label'],
                'start' => $period['start']->toDateString(),
                'end' => $period['end']->toDateString(),
                'previousStart' => $period['previousStart']->toDateString(),
                'previousEnd' => $period['previousEnd']->toDateString(),
                'asOf' => $now->format('M j, Y · g:i A').' PHT',
            ],
            'summary' => [
                'totalViews' => $this->kpiMetric($currentCounts['views'], $previousCounts['views']),
                'uniqueUsers' => $this->kpiMetric($currentCounts['uniqueUsers'], $previousCounts['uniqueUsers']),
                'approvedDigitalBorrows' => $this->kpiMetric($currentApprovedBorrows, $previousApprovedBorrows),
                'pendingDigitalRequests' => $pendingDigitalRequests,
                'mostAccessedBook' => $mostAccessedBooks !== [] ? $this->toRankedBookSummary($mostAccessedBooks[0]) : null,
            ],
            'charts' => [
                'trends' => $trendAndPattern['points'],
                'mostAccessedBooks' => $mostAccessedBooks,
                'requestDistribution' => $requestDistribution,
            ],
            'insights' => $insights,
            'activities' => $activities,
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
                '7d' => [$today->subDays(6), $now, 'Last 7 days'],
                '90d' => [$today->subDays(89), $now, 'Last 90 days'],
                'year' => [$today->startOfYear(), $now, 'This year'],
                default => [$today->subDays(29), $now, 'Last 30 days'],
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
     * @return KpiMetric
     */
    private function kpiMetric(int $current, int $previous): array
    {
        $changePercent = $previous > 0
            ? round((($current - $previous) / $previous) * 100, 1)
            : null;

        return [
            'value' => $current,
            'previous' => $previous,
            'changePercent' => $changePercent,
        ];
    }

    /**
     * @return list<RankedChartPoint>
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
            ->selectRaw('COUNT(*) as activity_count')
            ->orderByDesc('activity_count')
            ->orderBy('books.title')
            ->orderBy('books.id')
            ->limit($limit)
            ->get();

        return array_values($rows->map(fn (object $row): array => [
            'bookId' => (int) $row->id,
            'title' => (string) $row->title,
            'shortTitle' => Str::limit((string) $row->title, 28),
            'author' => (string) $row->author,
            'count' => (int) $row->activity_count,
            'href' => route('books.show', (int) $row->id, absolute: false),
        ])->all());
    }

    /**
     * @param  RankedChartPoint  $item
     * @return RankedBook
     */
    private function toRankedBookSummary(array $item): array
    {
        return [
            'id' => $item['bookId'],
            'title' => $item['title'],
            'author' => $item['author'],
            'count' => $item['count'],
            'href' => $item['href'],
        ];
    }

    /**
     * @return array{points: list<TrendPoint>, peakDay: ?string, peakHour: ?int}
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
            $maxDayCount = max($dayCounts);
            $dayIndex = array_search($maxDayCount, $dayCounts, true);
            if ($dayIndex !== false) {
                $peakDay = self::WEEKDAYS[$dayIndex];
            }

            $maxHourCount = max($hourCounts);
            $hourIndex = array_search($maxHourCount, $hourCounts, true);
            if ($hourIndex !== false) {
                $peakHour = (int) $hourIndex;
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
     *     zeroEngagementCount: int,
     *     zeroEngagementBooks: list<array{id: int, title: string, author: string, href: string}>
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
                ->limit(5)
                ->get(['id', 'title', 'author'])
                ->map(fn (Book $book): array => [
                    'id' => $book->id,
                    'title' => $book->title,
                    'author' => $book->author,
                    'href' => route('books.show', $book, absolute: false),
                ])->all(),
        );

        $reviewedTotal = $requestDistribution['approved'] + $requestDistribution['rejected'];
        $approvalRate = $reviewedTotal > 0
            ? round(($requestDistribution['approved'] / $reviewedTotal) * 100, 1)
            : null;

        return [
            'approvalRate' => $approvalRate,
            'totalDigitalBooks' => $totalDigitalBooks,
            'engagedDigitalBooks' => $engagedCount,
            'engagementRate' => $totalDigitalBooks > 0 ? round(($engagedCount / $totalDigitalBooks) * 100, 1) : null,
            'peakDay' => $peakDay,
            'peakHour' => $peakHour,
            'zeroEngagementCount' => $zeroEngagementCount,
            'zeroEngagementBooks' => $zeroEngagementBooks,
        ];
    }

    /**
     * @param  'asc'|'desc'  $direction
     * @return LengthAwarePaginator<int, ActivityRow>
     */
    private function paginatedActivities(
        CarbonImmutable $startUtc,
        CarbonImmutable $endUtc,
        string $search,
        string $sort,
        string $direction,
    ): LengthAwarePaginator {
        $query = DigitalBookActivity::query()
            ->join('books', 'books.id', '=', 'digital_book_activities.book_id')
            ->join('users', 'users.id', '=', 'digital_book_activities.user_id')
            ->leftJoin('roles', 'roles.id', '=', 'users.role_id')
            ->where('digital_book_activities.activity_type', DigitalActivityType::View->value)
            ->where('digital_book_activities.occurred_at', '>=', $startUtc)
            ->where('digital_book_activities.occurred_at', '<=', $endUtc)
            ->select([
                'digital_book_activities.id',
                'digital_book_activities.book_id',
                'digital_book_activities.user_id',
                'digital_book_activities.activity_type',
                'digital_book_activities.occurred_at',
                'books.title as book_title',
                'books.author as book_author',
                'users.name as user_name',
                'users.student_id as user_student_id',
                'roles.name as user_role',
            ]);

        if ($search !== '') {
            $like = '%'.mb_strtolower($search).'%';
            $query->where(function (Builder $match) use ($like): void {
                $match->whereRaw('LOWER(books.title) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(books.author) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(users.name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(users.student_id) LIKE ?', [$like]);
            });
        }

        match ($sort) {
            'book_title' => $query->orderBy('books.title', $direction)->orderByDesc('digital_book_activities.id'),
            'user_name' => $query->orderBy('users.name', $direction)->orderByDesc('digital_book_activities.id'),
            default => $query->orderBy('digital_book_activities.occurred_at', $direction)->orderBy('digital_book_activities.id', $direction),
        };

        /** @var LengthAwarePaginator<int, ActivityRow> $paginator */
        $paginator = $query->paginate(10)->withQueryString()->through(function (DigitalBookActivity $activity): array {
            $localTime = $activity->occurred_at->toImmutable()->setTimezone(self::TIMEZONE);
            $bookId = (int) $activity->book_id;

            return [
                'id' => $activity->id,
                'activity_type' => $activity->activity_type->value,
                'occurred_at' => $localTime->toIso8601String(),
                'occurred_at_formatted' => $localTime->format('M j, Y · g:i A'),
                'book' => [
                    'id' => $bookId,
                    'title' => (string) $activity->getAttribute('book_title'),
                    'author' => (string) $activity->getAttribute('book_author'),
                    'href' => route('books.show', $bookId, absolute: false),
                ],
                'user' => [
                    'id' => (int) $activity->user_id,
                    'name' => (string) $activity->getAttribute('user_name'),
                    'student_id' => $activity->getAttribute('user_student_id') !== null
                        ? (string) $activity->getAttribute('user_student_id')
                        : null,
                    'role' => $activity->getAttribute('user_role') !== null
                        ? (string) $activity->getAttribute('user_role')
                        : null,
                ],
            ];
        });

        return $paginator;
    }
}
