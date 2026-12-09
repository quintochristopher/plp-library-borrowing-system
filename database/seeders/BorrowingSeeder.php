<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class BorrowingSeeder extends Seeder
{
    public function run(): void
    {
        // Look up existing IDs seeded by UserSeeder and CatalogSeeder
        $librarianId = DB::table('users')->where('email', 'librarian@plp.edu.ph')->value('user_id');
        $juanId = DB::table('users')->where('email', 'juan.delacruz@plp.edu.ph')->value('user_id');
        $miaId = DB::table('users')->where('email', 'mia.santos@plp.edu.ph')->value('user_id');

        $cleanCodeId = DB::table('books')->where('title', 'Clean Code')->value('book_id');
        $dsaId = DB::table('books')->where('title', 'Data Structures and Algorithms')->value('book_id');
        $phHistoryId = DB::table('books')->where('title', 'Philippine History')->value('book_id');

        $copyCleanCode = DB::table('physical_book_copies')->where('accession_number', 'PLP-0002')->value('copy_id');
        $copyDsa = DB::table('physical_book_copies')->where('accession_number', 'PLP-0010')->value('copy_id');
        $copyPhHistory = DB::table('physical_book_copies')->where('accession_number', 'PLP-0042')->value('copy_id');

        $psychDigitalId = DB::table('digital_book_files')
            ->where('file_name', 'introduction-to-psychology.pdf')
            ->value('digital_file_id');

        // 1. Borrowing Requests
        // Case A: Pending request (not yet reviewed by a librarian)
        DB::table('borrowing_requests')->insert([
            'borrower_id' => $miaId,
            'book_id' => $cleanCodeId,
            'reviewed_by' => null,
            'request_status' => 'pending',
            'request_date' => now()->subDay(),
            'reviewed_at' => null,
        ]);

        // Case B: Approved request ready for pickup (no transaction yet — Business Rule R9)
        DB::table('borrowing_requests')->insert([
            'borrower_id' => $juanId,
            'book_id' => $phHistoryId,
            'reviewed_by' => $librarianId,
            'request_status' => 'approved',
            'request_date' => now()->subDays(2),
            'reviewed_at' => now()->subDay(),
        ]);

        // Case C: Approved request -> Active borrowed transaction (not yet due)
        $activeRequestId = DB::table('borrowing_requests')->insertGetId([
            'borrower_id' => $juanId,
            'book_id' => $dsaId,
            'reviewed_by' => $librarianId,
            'request_status' => 'approved',
            'request_date' => now()->subDays(5),
            'reviewed_at' => now()->subDays(4),
        ], 'request_id');

        // Case D: Approved request -> Overdue transaction (due date already passed)
        $overdueRequestId = DB::table('borrowing_requests')->insertGetId([
            'borrower_id' => $miaId,
            'book_id' => $cleanCodeId,
            'reviewed_by' => $librarianId,
            'request_status' => 'approved',
            'request_date' => now()->subDays(12),
            'reviewed_at' => now()->subDays(11),
        ], 'request_id');

        // Case E: Approved request -> Returned transaction (completed)
        $returnedRequestId = DB::table('borrowing_requests')->insertGetId([
            'borrower_id' => $juanId,
            'book_id' => $phHistoryId,
            'reviewed_by' => $librarianId,
            'request_status' => 'approved',
            'request_date' => now()->subDays(20),
            'reviewed_at' => now()->subDays(19),
        ], 'request_id');

        // 2. Borrowing Transactions (linked to Cases C, D, and E)
        DB::table('borrowing_transactions')->insert([
            'request_id' => $activeRequestId,
            'borrower_id' => $juanId,
            'copy_id' => $copyDsa,
            'borrow_date' => now()->subDays(4),
            'due_date' => now()->addDays(3), // Due in 3 days
            'transaction_status' => 'borrowed',
        ]);

        DB::table('borrowing_transactions')->insert([
            'request_id' => $overdueRequestId,
            'borrower_id' => $miaId,
            'copy_id' => $copyCleanCode,
            'borrow_date' => now()->subDays(11),
            'due_date' => now()->subDays(4), // 4 days overdue
            'transaction_status' => 'overdue',
        ]);

        $returnedTxId = DB::table('borrowing_transactions')->insertGetId([
            'request_id' => $returnedRequestId,
            'borrower_id' => $juanId,
            'copy_id' => $copyPhHistory,
            'borrow_date' => now()->subDays(18),
            'due_date' => now()->subDays(11),
            'transaction_status' => 'returned',
        ], 'transaction_id');

        // 3. Book Returns (completes Case E)
        DB::table('book_returns')->insert([
            'transaction_id' => $returnedTxId,
            'received_by' => $librarianId,
            'return_date' => now()->subDays(12),
            'book_condition' => 'good',
            'remarks' => 'Returned on time in good condition.',
        ]);

        // 4. Digital Access Records (borrowers reading digital PDFs)
        DB::table('digital_access_records')->insert([
            [
                'borrower_id' => $juanId,
                'digital_file_id' => $psychDigitalId,
                'accessed_at' => now()->subHours(5),
            ],
            [
                'borrower_id' => $miaId,
                'digital_file_id' => $psychDigitalId,
                'accessed_at' => now()->subDay(),
            ],
        ]);
    }
}
