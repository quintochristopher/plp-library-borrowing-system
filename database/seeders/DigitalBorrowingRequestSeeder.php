<?php

namespace Database\Seeders;

use App\Enums\AccountStatus;
use App\Enums\DigitalBorrowingRequestStatus;
use App\Enums\RoleName;
use App\Models\Book;
use App\Models\DigitalBorrowingRequest;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

class DigitalBorrowingRequestSeeder extends Seeder
{
    public function run(): void
    {
        if (DigitalBorrowingRequest::query()->exists()) {
            return;
        }

        $digitalBooks = Book::query()
            ->active()
            ->hasDigitalFormat()
            ->orderBy('id')
            ->get();

        $borrowers = User::query()
            ->borrowers()
            ->where('account_status', AccountStatus::Active->value)
            ->orderBy('id')
            ->get();

        $admin = User::query()
            ->withRole(RoleName::Administrator)
            ->where('account_status', AccountStatus::Active->value)
            ->orderBy('id')
            ->first();

        if ($digitalBooks->isEmpty() || $borrowers->isEmpty()) {
            return;
        }

        $now = CarbonImmutable::now('Asia/Manila');
        $bookCount = $digitalBooks->count();
        $borrowerCount = $borrowers->count();

        $records = [
            // Pending requests waiting for administrator review
            [
                'borrowerSlot' => 0,
                'bookSlot' => 0,
                'status' => DigitalBorrowingRequestStatus::Pending,
                'requestedAt' => $now->subHours(3),
                'reviewedAt' => null,
                'durationDays' => null,
                'expiresAt' => null,
                'rejectionReason' => null,
            ],
            [
                'borrowerSlot' => 1,
                'bookSlot' => 1,
                'status' => DigitalBorrowingRequestStatus::Pending,
                'requestedAt' => $now->subHours(8),
                'reviewedAt' => null,
                'durationDays' => null,
                'expiresAt' => null,
                'rejectionReason' => null,
            ],
            // Active approved digital loans (unexpired)
            [
                'borrowerSlot' => 0,
                'bookSlot' => 1,
                'status' => DigitalBorrowingRequestStatus::Approved,
                'requestedAt' => $now->subDays(2),
                'reviewedAt' => $now->subDays(2)->addHours(1),
                'durationDays' => 7,
                'expiresAt' => $now->addDays(5),
                'rejectionReason' => null,
            ],
            [
                'borrowerSlot' => 1,
                'bookSlot' => 2,
                'status' => DigitalBorrowingRequestStatus::Approved,
                'requestedAt' => $now->subDays(1),
                'reviewedAt' => $now->subDays(1)->addHours(2),
                'durationDays' => 3,
                'expiresAt' => $now->addDays(2),
                'rejectionReason' => null,
            ],
            // Expired approved digital loan
            [
                'borrowerSlot' => 2,
                'bookSlot' => 0,
                'status' => DigitalBorrowingRequestStatus::Approved,
                'requestedAt' => $now->subDays(12),
                'reviewedAt' => $now->subDays(12)->addHours(2),
                'durationDays' => 3,
                'expiresAt' => $now->subDays(9),
                'rejectionReason' => null,
            ],
            // Rejected request
            [
                'borrowerSlot' => 2,
                'bookSlot' => 2,
                'status' => DigitalBorrowingRequestStatus::Rejected,
                'requestedAt' => $now->subDays(5),
                'reviewedAt' => $now->subDays(5)->addHours(3),
                'durationDays' => null,
                'expiresAt' => null,
                'rejectionReason' => 'Digital license limit reached for the current term.',
            ],
        ];

        foreach ($records as $item) {
            $borrower = $borrowers[$item['borrowerSlot'] % $borrowerCount];
            $book = $digitalBooks[$item['bookSlot'] % $bookCount];

            DigitalBorrowingRequest::query()->create([
                'user_id' => $borrower->id,
                'book_id' => $book->id,
                'status' => $item['status'],
                'requested_at' => $item['requestedAt']->utc(),
                'reviewed_by' => $item['reviewedAt'] !== null ? $admin?->id : null,
                'reviewed_at' => $item['reviewedAt']?->utc(),
                'access_duration_days' => $item['durationDays'],
                'expires_at' => $item['expiresAt']?->utc(),
                'rejection_reason' => $item['rejectionReason'],
            ]);
        }
    }
}
