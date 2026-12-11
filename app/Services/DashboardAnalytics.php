<?php

namespace App\Services;

use App\Enums\BookCondition;
use App\Models\Book;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

/**
 * @phpstan-type VolumePoint array{date: string, count: int}
 * @phpstan-type ReturnWeek array{date: string, onTime: int, late: int, averageDays: ?float}
 * @phpstan-type Trends array{volume: array{daily: list<VolumePoint>, weekly: list<VolumePoint>, monthly: list<VolumePoint>}, hours: list<list<int>>, averageDays: ?float, returns: list<ReturnWeek>}
 * @phpstan-type BookLink array{id: int, title: string, href: string}
 * @phpstan-type PopularBook array{id: int, title: string, coverUrl: ?string, checkoutCount: int}
 * @phpstan-type LowStockBook array{id: int, title: string, href: string, availableCopies: int, checkoutCount: int}
 * @phpstan-type InventoryHealth array{activeTitles: int, repairFlagged: int, lostThisMonth: int, damagedThisMonth: int, neverBorrowedCount: int, neverBorrowed: list<BookLink>, lowStock: list<LowStockBook>}
 */
class DashboardAnalytics
{
    private const TIMEZONE = 'Asia/Manila';

    /** @return array{trends: Trends, inventoryHealth: InventoryHealth, mostBorrowed: list<PopularBook>} */
    public function data(): array
    {
        $now = now()->toImmutable()->setTimezone(self::TIMEZONE);
        $popularBooks = $this->popularBooks($now);

        return [
            'trends' => $this->trends($now),
            'inventoryHealth' => $this->inventoryHealth($now, $popularBooks),
            'mostBorrowed' => array_values($popularBooks->take(7)->map(fn (Book $book) => [
                'id' => $book->id,
                'title' => $book->title,
                'coverUrl' => $book->cover_url,
                'checkoutCount' => (int) $book->getAttribute('checkout_count'),
            ])->all()),
        ];
    }

    /** @return Collection<int, Book> */
    private function popularBooks(CarbonImmutable $now): Collection
    {
        $checkoutCounts = BorrowingTransaction::query()
            ->whereBetween('released_at', [$now->subDays(30)->utc(), $now->utc()])
            ->join('physical_book_copies', 'physical_book_copies.id', '=', 'borrowing_transactions.physical_book_copy_id')
            ->select('physical_book_copies.book_id')
            ->selectRaw('count(*) as checkout_count')
            ->groupBy('physical_book_copies.book_id');

        return Book::query()
            ->active()
            ->joinSub($checkoutCounts, 'checkouts', 'checkouts.book_id', '=', 'books.id')
            ->select('books.*', 'checkouts.checkout_count')
            ->withCount('availablePhysicalCopies')
            ->orderByDesc('checkouts.checkout_count')
            ->orderBy('books.title')
            ->orderBy('books.id')
            ->limit(10)
            ->get();
    }

    /** @return Trends */
    private function trends(CarbonImmutable $now): array
    {
        $today = $now->startOfDay();
        $dailyStart = $today->subDays(29);
        $weeklyStart = $today->startOfWeek(CarbonImmutable::MONDAY)->subWeeks(11);
        $monthlyStart = $today->startOfMonth()->subMonths(11);
        $daily = array_fill_keys($this->periodDates($dailyStart, 30, 'day'), 0);
        $weekly = array_fill_keys($this->periodDates($weeklyStart, 12, 'week'), 0);
        $monthly = array_fill_keys($this->periodDates($monthlyStart, 12, 'month'), 0);
        $hours = array_fill(0, 7, array_fill(0, 24, 0));
        $until = $now->utc();

        foreach (BorrowingTransaction::query()
            ->whereBetween('released_at', [$monthlyStart->utc(), $until])
            ->select('id', 'released_at')->lazyById() as $checkout) {
            $released = $checkout->released_at->toImmutable()->setTimezone(self::TIMEZONE);
            $day = $released->toDateString();
            $week = $released->startOfWeek(CarbonImmutable::MONDAY)->toDateString();
            $month = $released->startOfMonth()->toDateString();
            $monthly[$month]++;

            if (isset($weekly[$week])) {
                $weekly[$week]++;
            }
            if (isset($daily[$day])) {
                $daily[$day]++;
                $hours[$released->dayOfWeekIso - 1][$released->hour]++;
            }
        }

        $onTime = array_fill_keys(array_keys($weekly), 0);
        $late = $onTime;
        $elapsedDays = array_fill_keys(array_keys($weekly), 0.0);
        foreach (BorrowingTransaction::query()
            ->whereBetween('returned_at', [$weeklyStart->utc(), $until])
            ->select('id', 'released_at', 'due_at', 'returned_at')->lazyById() as $loan) {
            $returned = $loan->returned_at;
            if ($returned === null) {
                continue;
            }

            $week = $returned->toImmutable()->setTimezone(self::TIMEZONE)->startOfWeek(CarbonImmutable::MONDAY)->toDateString();
            if ($returned->greaterThan($loan->due_at)) {
                $late[$week]++;
            } else {
                $onTime[$week]++;
            }
            $elapsedDays[$week] += $loan->released_at->diffInSeconds($returned) / 86400;
        }

        $completed = array_sum($onTime) + array_sum($late);

        return [
            'volume' => [
                'daily' => $this->volumePoints($daily),
                'weekly' => $this->volumePoints($weekly),
                'monthly' => $this->volumePoints($monthly),
            ],
            'hours' => array_map(array_values(...), array_values($hours)),
            'averageDays' => $completed > 0 ? round(array_sum($elapsedDays) / $completed, 1) : null,
            'returns' => array_map(function (string $date) use ($onTime, $late, $elapsedDays) {
                $total = $onTime[$date] + $late[$date];

                return [
                    'date' => $date,
                    'onTime' => $onTime[$date],
                    'late' => $late[$date],
                    'averageDays' => $total > 0 ? round($elapsedDays[$date] / $total, 1) : null,
                ];
            }, array_keys($weekly)),
        ];
    }

    /** @return list<string> */
    private function periodDates(CarbonImmutable $start, int $count, string $unit): array
    {
        return array_map(
            fn (int $offset) => $start->add($unit, $offset)->toDateString(),
            range(0, $count - 1),
        );
    }

    /**
     * @param  array<string, int>  $counts
     * @return list<VolumePoint>
     */
    private function volumePoints(array $counts): array
    {
        return array_map(
            fn (string $date, int $count) => ['date' => $date, 'count' => $count],
            array_keys($counts),
            array_values($counts),
        );
    }

    /**
     * @param  Collection<int, Book>  $popularBooks
     * @return InventoryHealth
     */
    private function inventoryHealth(CarbonImmutable $now, Collection $popularBooks): array
    {
        $activeBooks = Book::query()->active();
        $neverBorrowed = (clone $activeBooks)->hasPhysicalFormat()->doesntHave('borrowingTransactions');
        $monthConditions = BorrowingTransaction::query()
            ->whereBetween('returned_at', [$now->startOfMonth()->utc(), $now->utc()])
            ->whereIn('return_condition', [BookCondition::Damaged->value, BookCondition::Lost->value])
            ->selectRaw('return_condition, count(distinct physical_book_copy_id) as copy_count')
            ->groupBy('return_condition')
            ->toBase()
            ->pluck('copy_count', 'return_condition');

        return [
            'activeTitles' => $activeBooks->count(),
            'repairFlagged' => PhysicalBookCopy::query()->where('repair_flagged', true)
                ->whereHas('book', fn ($query) => $query->active())->count(),
            'lostThisMonth' => (int) $monthConditions->get(BookCondition::Lost->value, 0),
            'damagedThisMonth' => (int) $monthConditions->get(BookCondition::Damaged->value, 0),
            'neverBorrowedCount' => (clone $neverBorrowed)->count(),
            'neverBorrowed' => array_values($neverBorrowed->orderBy('title')->orderBy('id')->limit(5)->get()
                ->map($this->bookLink(...))->all()),
            'lowStock' => array_values($popularBooks
                ->filter(fn (Book $book) => $book->getAttribute('available_physical_copies_count') <= 1)
                ->map(fn (Book $book) => [
                    ...$this->bookLink($book),
                    'availableCopies' => (int) $book->getAttribute('available_physical_copies_count'),
                    'checkoutCount' => (int) $book->getAttribute('checkout_count'),
                ])->all()),
        ];
    }

    /** @return BookLink */
    private function bookLink(Book $book): array
    {
        return [
            'id' => $book->id,
            'title' => $book->title,
            'href' => route('books.show', $book, absolute: false),
        ];
    }
}
