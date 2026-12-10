<?php

namespace Database\Seeders;

use App\Enums\BookCondition;
use App\Enums\BorrowingRequestStatus;
use App\Enums\BorrowingTransactionStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\PhysicalBookCopy;
use App\Models\User;
use Illuminate\Database\Seeder;

class BorrowingSeeder extends Seeder
{
    public function run(): void
    {
        $librarianId = User::where('email', 'librarian@plp.edu.ph')->value('id');
        $juanId = User::where('email', 'juan.delacruz@plp.edu.ph')->value('id');
        $miaId = User::where('email', 'mia.santos@plp.edu.ph')->value('id');
        $paoloId = User::where('email', 'paolo.reyes@plp.edu.ph')->value('id');

        $cleanCodeId = Book::where('isbn', '978-0132350884')->value('id');
        $dsaId = Book::where('isbn', '978-0262033848')->value('id');
        $phHistoryId = Book::where('isbn', '978-9715840002')->value('id');
        $discreteMathId = Book::where('isbn', '978-1259676512')->value('id');

        $copyCleanCodeBorrowed = PhysicalBookCopy::where('accession_number', 'PLP-0002')->value('id');
        $copyDsaBorrowed = PhysicalBookCopy::where('accession_number', 'PLP-0010')->value('id');
        $copyPhReserved = PhysicalBookCopy::where('accession_number', 'PLP-0042')->value('id');
        $copyPhDamaged = PhysicalBookCopy::where('accession_number', 'PLP-0043')->value('id');
        $copyPhReturned = PhysicalBookCopy::where('accession_number', 'PLP-0044')->value('id');

        $now = now();

        // ---------------------------------------------------------------------
        // 1. Pending Borrowing Requests (Requests page queue)
        // ---------------------------------------------------------------------
        BorrowingRequest::firstOrCreate(
            [
                'user_id' => $miaId,
                'book_id' => $dsaId,
                'status' => BorrowingRequestStatus::Pending,
            ],
            [
                'physical_book_copy_id' => null,
                'requested_at' => $now->copy()->subDay(),
                'reviewed_by' => null,
                'reviewed_at' => null,
                'rejection_reason' => null,
                'pickup_deadline' => null,
                'cancelled_at' => null,
            ],
        );

        BorrowingRequest::firstOrCreate(
            [
                'user_id' => $paoloId,
                'book_id' => $cleanCodeId,
                'status' => BorrowingRequestStatus::Pending,
            ],
            [
                'physical_book_copy_id' => null,
                'requested_at' => $now->copy()->subHours(6),
                'reviewed_by' => null,
                'reviewed_at' => null,
                'rejection_reason' => null,
                'pickup_deadline' => null,
                'cancelled_at' => null,
            ],
        );

        // ---------------------------------------------------------------------
        // 2. Approved Request Awaiting Pickup (Circulation > Release tab)
        //    Copy PLP-0042 is reserved; no BorrowingTransaction exists yet.
        // ---------------------------------------------------------------------
        BorrowingRequest::firstOrCreate(
            [
                'user_id' => $juanId,
                'book_id' => $phHistoryId,
                'status' => BorrowingRequestStatus::Approved,
            ],
            [
                'physical_book_copy_id' => $copyPhReserved,
                'requested_at' => $now->copy()->subDays(2),
                'reviewed_by' => $librarianId,
                'reviewed_at' => $now->copy()->subDay(),
                'rejection_reason' => null,
                'pickup_deadline' => $now->copy()->addDays(2)->toDateString(),
                'cancelled_at' => null,
            ],
        );

        // ---------------------------------------------------------------------
        // 3. Rejected & Cancelled Requests (for borrower history visibility)
        // ---------------------------------------------------------------------
        BorrowingRequest::firstOrCreate(
            [
                'user_id' => $paoloId,
                'book_id' => $phHistoryId,
                'status' => BorrowingRequestStatus::Rejected,
            ],
            [
                'physical_book_copy_id' => null,
                'requested_at' => $now->copy()->subDays(6),
                'reviewed_by' => $librarianId,
                'reviewed_at' => $now->copy()->subDays(5),
                'rejection_reason' => 'No available copies remained at the time of review.',
                'pickup_deadline' => null,
                'cancelled_at' => null,
            ],
        );

        BorrowingRequest::firstOrCreate(
            [
                'user_id' => $miaId,
                'book_id' => $discreteMathId,
                'status' => BorrowingRequestStatus::Cancelled,
            ],
            [
                'physical_book_copy_id' => null,
                'requested_at' => $now->copy()->subDays(4),
                'reviewed_by' => null,
                'reviewed_at' => null,
                'rejection_reason' => null,
                'pickup_deadline' => null,
                'cancelled_at' => $now->copy()->subDays(3),
            ],
        );

        // ---------------------------------------------------------------------
        // 4. Active On-Time Loan (Circulation > Return tab, Not Overdue)
        // ---------------------------------------------------------------------
        $activeRequest = BorrowingRequest::firstOrCreate(
            [
                'user_id' => $juanId,
                'book_id' => $dsaId,
                'physical_book_copy_id' => $copyDsaBorrowed,
                'status' => BorrowingRequestStatus::Released,
            ],
            [
                'requested_at' => $now->copy()->subDays(4),
                'reviewed_by' => $librarianId,
                'reviewed_at' => $now->copy()->subDays(3)->subHours(2),
                'rejection_reason' => null,
                'pickup_deadline' => $now->copy()->toDateString(),
                'cancelled_at' => null,
            ],
        );

        BorrowingTransaction::firstOrCreate(
            ['borrowing_request_id' => $activeRequest->id],
            [
                'physical_book_copy_id' => $copyDsaBorrowed,
                'released_by' => $librarianId,
                'released_at' => $now->copy()->subDays(3),
                'due_at' => $now->copy()->addDays(4),
                'received_by' => null,
                'returned_at' => null,
                'return_condition' => null,
                'return_remarks' => null,
                'status' => BorrowingTransactionStatus::Borrowed,
            ],
        );

        // ---------------------------------------------------------------------
        // 5. Active Overdue Loan (Circulation > Return tab, Overdue filter)
        //    status = 'borrowed' AND due_at < now() -> dynamically overdue
        // ---------------------------------------------------------------------
        $overdueRequest = BorrowingRequest::firstOrCreate(
            [
                'user_id' => $miaId,
                'book_id' => $cleanCodeId,
                'physical_book_copy_id' => $copyCleanCodeBorrowed,
                'status' => BorrowingRequestStatus::Released,
            ],
            [
                'requested_at' => $now->copy()->subDays(12),
                'reviewed_by' => $librarianId,
                'reviewed_at' => $now->copy()->subDays(11)->subHours(3),
                'rejection_reason' => null,
                'pickup_deadline' => $now->copy()->subDays(8)->toDateString(),
                'cancelled_at' => null,
            ],
        );

        BorrowingTransaction::firstOrCreate(
            ['borrowing_request_id' => $overdueRequest->id],
            [
                'physical_book_copy_id' => $copyCleanCodeBorrowed,
                'released_by' => $librarianId,
                'released_at' => $now->copy()->subDays(11),
                'due_at' => $now->copy()->subDays(4),
                'received_by' => null,
                'returned_at' => null,
                'return_condition' => null,
                'return_remarks' => null,
                'status' => BorrowingTransactionStatus::Borrowed,
            ],
        );

        // ---------------------------------------------------------------------
        // 6. Returned Loans (Borrowing History & Reports)
        // ---------------------------------------------------------------------
        $returnedGoodRequest = BorrowingRequest::firstOrCreate(
            [
                'user_id' => $juanId,
                'book_id' => $phHistoryId,
                'physical_book_copy_id' => $copyPhReturned,
                'status' => BorrowingRequestStatus::Released,
            ],
            [
                'requested_at' => $now->copy()->subDays(20),
                'reviewed_by' => $librarianId,
                'reviewed_at' => $now->copy()->subDays(19),
                'rejection_reason' => null,
                'pickup_deadline' => $now->copy()->subDays(16)->toDateString(),
                'cancelled_at' => null,
            ],
        );

        BorrowingTransaction::firstOrCreate(
            ['borrowing_request_id' => $returnedGoodRequest->id],
            [
                'physical_book_copy_id' => $copyPhReturned,
                'released_by' => $librarianId,
                'released_at' => $now->copy()->subDays(18),
                'due_at' => $now->copy()->subDays(11),
                'received_by' => $librarianId,
                'returned_at' => $now->copy()->subDays(12),
                'return_condition' => BookCondition::Good,
                'return_remarks' => 'Returned on time in good condition.',
                'status' => BorrowingTransactionStatus::Returned,
            ],
        );

        $returnedDamagedRequest = BorrowingRequest::firstOrCreate(
            [
                'user_id' => $paoloId,
                'book_id' => $phHistoryId,
                'physical_book_copy_id' => $copyPhDamaged,
                'status' => BorrowingRequestStatus::Released,
            ],
            [
                'requested_at' => $now->copy()->subDays(27),
                'reviewed_by' => $librarianId,
                'reviewed_at' => $now->copy()->subDays(26),
                'rejection_reason' => null,
                'pickup_deadline' => $now->copy()->subDays(23)->toDateString(),
                'cancelled_at' => null,
            ],
        );

        BorrowingTransaction::firstOrCreate(
            ['borrowing_request_id' => $returnedDamagedRequest->id],
            [
                'physical_book_copy_id' => $copyPhDamaged,
                'released_by' => $librarianId,
                'released_at' => $now->copy()->subDays(25),
                'due_at' => $now->copy()->subDays(18),
                'received_by' => $librarianId,
                'returned_at' => $now->copy()->subDays(19),
                'return_condition' => BookCondition::Damaged,
                'return_remarks' => 'Loose spine; moved copy to damaged status for repair.',
                'status' => BorrowingTransactionStatus::Returned,
            ],
        );
    }
}
