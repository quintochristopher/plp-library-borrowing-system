<?php

namespace Tests\Feature;

use App\Enums\BorrowingRequestStatus;
use App\Enums\BorrowingTransactionStatus;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\DigitalBookFile;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BorrowerInterfaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeded_catalog_covers_and_private_pdfs_resolve_from_official_storage_paths(): void
    {
        $this->seed([RoleSeeder::class, UserSeeder::class, CatalogSeeder::class]);

        $books = Book::query()->active()->get();
        $this->assertCount(5, $books);

        foreach ($books as $book) {
            $this->assertNotNull($book->cover_image_path);
            $this->assertStringStartsWith('book-covers/', $book->cover_image_path);
            $this->assertTrue(Storage::disk('public')->exists($book->cover_image_path));
            $this->assertStringEndsWith('/storage/'.$book->cover_image_path, (string) $book->cover_url);
        }

        $digitalFiles = DigitalBookFile::all();
        $this->assertCount(3, $digitalFiles);

        foreach ($digitalFiles as $file) {
            $this->assertStringStartsWith('book-pdfs/', $file->file_path);
            $this->assertTrue($file->existsOnDisk());
            $this->assertTrue(Storage::disk('local')->exists($file->file_path));
            $this->assertFalse(Storage::disk('public')->exists($file->file_path));
        }
    }

    public function test_borrower_catalog_verifies_cover_and_pdf_existence_and_downloads_from_private_disk(): void
    {
        $this->withoutVite();
        Storage::fake('public');
        Storage::fake('local');

        $borrower = User::factory()->create();

        Storage::disk('public')->put('book-covers/real_cover.jpg', 'fake-image-bytes');
        Storage::disk('local')->put('book-pdfs/real-book.pdf', '%PDF-1.4 sample');

        $validBook = Book::query()->create([
            'title' => 'Valid Book',
            'author' => 'Author A',
            'cover_image_path' => 'book-covers/real_cover.jpg',
        ]);
        $validBook->physicalCopies()->create(['accession_number' => 'CAT-001', 'status' => CopyStatus::Available]);
        $validBook->digitalFile()->create([
            'original_name' => 'real-book.pdf',
            'file_path' => 'book-pdfs/real-book.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 15,
        ]);

        // Book whose referenced cover and PDF files do not exist on disk
        // (and a decoy file on public disk that must NOT be served as a private PDF)
        Storage::disk('public')->put('book-pdfs/missing-book.pdf', '%PDF-1.4 public-decoy');
        $missingAssetsBook = Book::query()->create([
            'title' => 'Missing Assets Book',
            'author' => 'Author B',
            'cover_image_path' => 'book-covers/does-not-exist.jpg',
        ]);
        $missingAssetsBook->digitalFile()->create([
            'original_name' => 'missing-book.pdf',
            'file_path' => 'book-pdfs/missing-book.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 100,
        ]);

        $this->actingAs($borrower);

        $this->get(route('books.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('books/index')
                ->where('books.total', 2)
                ->where('books.data.0.title', 'Missing Assets Book')
                ->where('books.data.0.cover_url', null)
                ->where('books.data.0.has_digital_copy', false)
                ->where('books.data.0.digital_file', null)
                ->where('books.data.1.title', 'Valid Book')
                ->where('books.data.1.cover_url', Storage::disk('public')->url('book-covers/real_cover.jpg'))
                ->where('books.data.1.has_digital_copy', true)
                ->where('books.data.1.digital_file.preview_url', route('books.preview', $validBook, absolute: false)));

        // Borrower must be blocked from previewing until an administrator approves a digital borrowing request
        $this->get(route('books.preview', $validBook))->assertForbidden();

        // Must return 404 when private file is missing even if a file exists on public disk
        $this->get(route('books.preview', $missingAssetsBook))->assertNotFound();
    }

    public function test_borrower_request_submission_cancellation_history_and_dashboard_use_database_records(): void
    {
        $this->withoutVite();
        Storage::fake('public');
        Storage::disk('public')->put('book-covers/clean_code.jpg', 'img');

        $borrower = User::factory()->create();
        $otherBorrower = User::factory()->create();

        $book = Book::query()->create([
            'title' => 'Clean Code',
            'author' => 'Robert C. Martin',
            'cover_image_path' => 'book-covers/clean_code.jpg',
        ]);
        $copy1 = $book->physicalCopies()->create(['accession_number' => 'BRW-001', 'status' => CopyStatus::Available]);
        $copy2 = $book->physicalCopies()->create(['accession_number' => 'BRW-002', 'status' => CopyStatus::Available]);

        // Historical returned loan for this borrower
        $pastRequest = BorrowingRequest::query()->create([
            'user_id' => $borrower->id,
            'book_id' => $book->id,
            'physical_book_copy_id' => $copy2->id,
            'status' => BorrowingRequestStatus::Released,
            'requested_at' => now()->subDays(14),
        ]);
        BorrowingTransaction::query()->create([
            'borrowing_request_id' => $pastRequest->id,
            'physical_book_copy_id' => $copy2->id,
            'released_at' => now()->subDays(13),
            'due_at' => now()->subDays(6),
            'returned_at' => now()->subDays(7),
            'status' => BorrowingTransactionStatus::Returned,
        ]);

        // Unrelated borrower's request (must never leak)
        BorrowingRequest::query()->create([
            'user_id' => $otherBorrower->id,
            'book_id' => $book->id,
            'status' => BorrowingRequestStatus::Pending,
            'requested_at' => now(),
        ]);

        $this->actingAs($borrower);

        // Submit borrowing request from book details
        $this->from(route('books.show', $book))
            ->post(route('books.requests.store', $book))
            ->assertRedirect(route('books.show', $book))
            ->assertSessionHasNoErrors();

        $newRequest = $borrower->borrowingRequests()->where('status', BorrowingRequestStatus::Pending)->firstOrFail();
        $this->assertSame($book->id, $newRequest->book_id);

        // Book details now reflects the active request
        $this->get(route('books.show', $book))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('books/show')
                ->where('borrowing.hasActiveRequest', true)
                ->where('borrowing.activeRequestStatus', 'pending')
                ->where('book.cover_url', Storage::disk('public')->url('book-covers/clean_code.jpg')));

        // My Borrowing Requests displays only the authenticated borrower's requests
        $this->get(route('borrower.requests.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('borrower/requests/index')
                ->where('requests.total', 2)
                ->where('requests.data.0.id', $newRequest->id)
                ->where('requests.data.0.request_status', 'pending')
                ->where('requests.data.0.cancel_url', route('borrower.requests.cancel', $newRequest, absolute: false)));

        // Cancel request updates database and removes cancel_url
        $this->from(route('borrower.requests.index'))
            ->patch(route('borrower.requests.cancel', $newRequest))
            ->assertRedirect(route('borrower.requests.index'))
            ->assertSessionHasNoErrors();

        $this->assertSame(BorrowingRequestStatus::Cancelled, $newRequest->fresh()->status);

        $this->get(route('borrower.requests.index', ['status' => 'cancelled']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('requests.total', 1)
                ->where('requests.data.0.id', $newRequest->id)
                ->where('requests.data.0.cancel_url', null));

        // My Borrowing History displays only the authenticated borrower's transactions & summary
        $this->get(route('borrower.history.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('borrower/history/index')
                ->where('transactions.total', 1)
                ->where('summary.total', 1)
                ->where('summary.returned', 1)
                ->where('summary.borrowed', 0)
                ->where('summary.overdue', 0));

        // Student Dashboard aggregates accurate stats from the database
        $this->get(route('student.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('student/dashboard')
                ->where('dashboardData.summary.pending_requests', 0)
                ->where('dashboardData.summary.active_loans', 0)
                ->where('dashboardData.stats.total_loans', 1)
                ->where('dashboardData.stats.returned', 1)
                ->where('dashboardData.stats.total_requests', 2)
                ->where('dashboardData.newArrivals.0.cover_url', Storage::disk('public')->url('book-covers/clean_code.jpg')));
    }
}
