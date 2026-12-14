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

        // Deterministic schedule spanning 0..55 days ago so:
        // - Today, 7d, 30d, 90d, and This Year filters all show real trends
        // - Previous-period percentage comparisons have a real baseline
        // - Activity table pagination (10/page) spans multiple pages
        // Tuple: [daysAgo, hourPht, minute, bookSlot, userSlot, activityType]
        $events = [
            // Today
            [0, 9, 15, 0, 2, DigitalActivityType::View],
            [0, 9, 42, 0, 2, DigitalActivityType::Download],
            [0, 10, 20, 1, 3, DigitalActivityType::View],
            [0, 11, 5, 0, 4, DigitalActivityType::View],

            // Last 7 days (days 1..6)
            [1, 10, 12, 0, 2, DigitalActivityType::View],
            [1, 10, 35, 0, 2, DigitalActivityType::Download],
            [1, 13, 18, 1, 3, DigitalActivityType::View],
            [1, 14, 45, 2, 4, DigitalActivityType::View],
            [1, 15, 10, 2, 4, DigitalActivityType::Download],
            [2, 9, 50, 0, 3, DigitalActivityType::View],
            [2, 11, 22, 1, 2, DigitalActivityType::View],
            [2, 14, 5, 0, 4, DigitalActivityType::View],
            [2, 14, 15, 0, 4, DigitalActivityType::Download],
            [3, 10, 30, 1, 3, DigitalActivityType::View],
            [3, 11, 40, 2, 2, DigitalActivityType::View],
            [3, 15, 25, 2, 2, DigitalActivityType::Download],
            [4, 9, 10, 0, 2, DigitalActivityType::View],
            [4, 10, 55, 1, 4, DigitalActivityType::View],
            [4, 13, 40, 0, 3, DigitalActivityType::Download],
            [5, 11, 15, 0, 4, DigitalActivityType::View],
            [5, 14, 30, 1, 2, DigitalActivityType::View],
            [6, 10, 5, 2, 3, DigitalActivityType::View],
            [6, 10, 18, 2, 3, DigitalActivityType::Download],

            // Days 7..29 (within Last 30 days)
            [8, 9, 30, 0, 2, DigitalActivityType::View],
            [8, 14, 12, 1, 3, DigitalActivityType::View],
            [9, 10, 45, 0, 4, DigitalActivityType::Download],
            [10, 11, 20, 2, 2, DigitalActivityType::View],
            [11, 13, 50, 0, 3, DigitalActivityType::View],
            [12, 15, 15, 1, 4, DigitalActivityType::View],
            [13, 10, 25, 0, 2, DigitalActivityType::View],
            [14, 11, 10, 0, 2, DigitalActivityType::Download],
            [15, 14, 5, 2, 3, DigitalActivityType::View],
            [16, 14, 22, 2, 3, DigitalActivityType::Download],
            [18, 9, 40, 1, 2, DigitalActivityType::View],
            [19, 10, 15, 0, 4, DigitalActivityType::View],
            [21, 13, 30, 0, 3, DigitalActivityType::View],
            [22, 15, 45, 1, 4, DigitalActivityType::View],
            [24, 10, 50, 2, 2, DigitalActivityType::Download],
            [26, 11, 35, 0, 2, DigitalActivityType::View],
            [28, 14, 20, 1, 3, DigitalActivityType::View],

            // Prior 30-day window (days 32..55) for period-over-period KPI comparisons
            [32, 10, 15, 0, 2, DigitalActivityType::View],
            [34, 11, 30, 0, 3, DigitalActivityType::Download],
            [36, 14, 10, 1, 4, DigitalActivityType::View],
            [38, 9, 45, 2, 2, DigitalActivityType::View],
            [40, 13, 20, 0, 3, DigitalActivityType::View],
            [42, 15, 5, 0, 4, DigitalActivityType::Download],
            [45, 10, 35, 1, 2, DigitalActivityType::View],
            [48, 11, 50, 2, 3, DigitalActivityType::Download],
            [51, 14, 15, 0, 2, DigitalActivityType::View],
            [54, 10, 25, 1, 4, DigitalActivityType::View],
        ];

        $rows = [];
        foreach ($events as [$daysAgo, $hour, $minute, $bookSlot, $userSlot, $type]) {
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
                'activity_type' => $type->value,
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
