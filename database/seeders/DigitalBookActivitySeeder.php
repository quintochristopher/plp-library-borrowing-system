<?php

namespace Database\Seeders;

use App\Enums\AccountStatus;
use App\Enums\DigitalActivityType;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

class DigitalBookActivitySeeder extends Seeder
{
    public function run(): void
    {
        if (DigitalBookActivity::query()->where('user_agent', 'PLBS Seeded Session')->exists()) {
            return;
        }

        $digitalBooks = Book::query()
            ->active()
            ->hasDigitalFormat()
            ->with('digitalFile')
            ->orderBy('id')
            ->get();

        $users = User::query()
            ->where('account_status', AccountStatus::Active->value)
            ->orderBy('id')
            ->get();

        if ($digitalBooks->isEmpty() || $users->isEmpty()) {
            return;
        }

        $now = CarbonImmutable::now('Asia/Manila');
        $bookCount = $digitalBooks->count();
        $userCount = $users->count();

        // Deterministic schedule of view events spanning 0..55 days ago so:
        // - Today, 7d, 30d, 90d, and This Year filters all show real trends
        // - Previous-period percentage comparisons have a real baseline
        // - Activity table pagination (10/page) spans multiple pages
        // Tuple: [daysAgo, hourPht, minute, bookSlot, userSlot]
        $events = [
            // Today
            [0, 9, 15, 0, 2],
            [0, 10, 20, 1, 3],
            [0, 11, 5, 0, 4],

            // Last 7 days (days 1..6)
            [1, 10, 12, 0, 2],
            [1, 13, 18, 1, 3],
            [1, 14, 45, 2, 4],
            [2, 9, 50, 0, 3],
            [2, 11, 22, 1, 2],
            [2, 14, 5, 0, 4],
            [3, 10, 30, 1, 3],
            [3, 11, 40, 2, 2],
            [4, 9, 10, 0, 2],
            [4, 10, 55, 1, 4],
            [5, 11, 15, 0, 4],
            [5, 14, 30, 1, 2],
            [6, 10, 5, 2, 3],

            // Days 7..29 (within Last 30 days)
            [8, 9, 30, 0, 2],
            [8, 14, 12, 1, 3],
            [10, 11, 20, 2, 2],
            [11, 13, 50, 0, 3],
            [12, 15, 15, 1, 4],
            [13, 10, 25, 0, 2],
            [15, 14, 5, 2, 3],
            [18, 9, 40, 1, 2],
            [19, 10, 15, 0, 4],
            [21, 13, 30, 0, 3],
            [22, 15, 45, 1, 4],
            [26, 11, 35, 0, 2],
            [28, 14, 20, 1, 3],

            // Prior 30-day window (days 32..55) for period-over-period KPI comparisons
            [32, 10, 15, 0, 2],
            [36, 14, 10, 1, 4],
            [38, 9, 45, 2, 2],
            [40, 13, 20, 0, 3],
            [45, 10, 35, 1, 2],
            [51, 14, 15, 0, 2],
            [54, 10, 25, 1, 4],
        ];

        $rows = [];
        foreach ($events as [$daysAgo, $hour, $minute, $bookSlot, $userSlot]) {
            $occurredAt = $now
                ->subDays($daysAgo)
                ->setTime($hour, $minute, 0);

            if ($occurredAt->greaterThan($now)) {
                $occurredAt = $now->subMinutes(15);
            }

            $book = $digitalBooks[$bookSlot % $bookCount];
            $user = $users[$userSlot % $userCount];
            $utcTimestamp = $occurredAt->utc()->toDateTimeString();

            $rows[] = [
                'user_id' => $user->id,
                'book_id' => $book->id,
                'digital_book_file_id' => $book->digitalFile?->id,
                'activity_type' => DigitalActivityType::View->value,
                'occurred_at' => $utcTimestamp,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'PLBS Seeded Session',
                'created_at' => $utcTimestamp,
                'updated_at' => $utcTimestamp,
            ];
        }

        DigitalBookActivity::query()->insert($rows);
    }
}
