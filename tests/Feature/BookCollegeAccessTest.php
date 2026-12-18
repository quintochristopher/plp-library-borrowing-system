<?php

namespace Tests\Feature;

use App\Enums\College;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\DigitalBookFile;
use App\Models\PhysicalBookCopy;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BookCollegeAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_catalog_filters_books_by_borrower_college_and_hides_confidential_books(): void
    {
        $publicBook = Book::query()->create([
            'title' => 'General Reference',
            'author' => 'General Author',
            'allowed_colleges' => null,
            'is_confidential' => false,
        ]);

        $ccsBook = Book::query()->create([
            'title' => 'Systems Analysis and Design',
            'author' => 'Dennis et al.',
            'allowed_colleges' => [College::CCS->value],
            'is_confidential' => false,
        ]);

        $sharedTechBook = Book::query()->create([
            'title' => 'Shared Computing and Circuits',
            'author' => 'Joint Author',
            'allowed_colleges' => [College::CCS->value, College::COE->value],
            'is_confidential' => false,
        ]);

        $cbaBook = Book::query()->create([
            'title' => 'Financial Accounting',
            'author' => 'Weygandt et al.',
            'allowed_colleges' => [College::CBA->value],
            'is_confidential' => false,
        ]);

        $confidentialBook = Book::query()->create([
            'title' => 'Institutional Financial Records',
            'author' => 'Administration',
            'allowed_colleges' => null,
            'is_confidential' => true,
        ]);

        $ccsStudent = User::factory()->create(['college' => College::CCS, 'program' => 'BSIT']);
        $cbaStudent = User::factory()->create(['college' => College::CBA, 'program' => 'BSA']);
        $unassignedStudent = User::factory()->create(['college' => null, 'program' => null]);
        $admin = User::factory()->administrator()->create();

        // CCS student sees public + CCS + shared CCS/COE books only
        $this->actingAs($ccsStudent)
            ->get(route('books.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('books.data', 3)
                ->where('books.data', fn ($items) => collect($items)->pluck('id')->sort()->values()->all() === collect([$publicBook->id, $ccsBook->id, $sharedTechBook->id])->sort()->values()->all())
            );

        // CBA student sees public + CBA books only
        $this->actingAs($cbaStudent)
            ->get(route('books.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('books.data', 2)
                ->where('books.data', fn ($items) => collect($items)->pluck('id')->sort()->values()->all() === collect([$publicBook->id, $cbaBook->id])->sort()->values()->all())
            );

        // Student without a college assigned sees only general public books
        $this->actingAs($unassignedStudent)
            ->get(route('books.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('books.data', 1)
                ->where('books.data.0.id', $publicBook->id)
            );

        // Staff (administrator) sees all 5 active books including confidential
        $this->actingAs($admin)
            ->get(route('books.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('books.data', 5)
                ->where('books.data', fn ($items) => collect($items)->pluck('id')->contains($confidentialBook->id))
            );
    }

    public function test_borrowers_cannot_view_preview_or_borrow_other_college_or_confidential_books(): void
    {
        Storage::fake('local');

        $admin = User::factory()->administrator()->create();
        $ccsStudent = User::factory()->create(['college' => College::CCS, 'program' => 'BSCS']);
        $conStudent = User::factory()->create(['college' => College::CON, 'program' => 'BSN']);

        $ccsBook = Book::query()->create([
            'title' => 'Introduction to Algorithms',
            'author' => 'Cormen et al.',
            'allowed_colleges' => [College::CCS->value],
            'is_confidential' => false,
        ]);
        PhysicalBookCopy::query()->create([
            'book_id' => $ccsBook->id,
            'accession_number' => 'CCS-001',
            'status' => CopyStatus::Available,
        ]);
        Storage::disk('local')->put('book-pdfs/alg.pdf', '%PDF-1.4 test');
        DigitalBookFile::query()->create([
            'book_id' => $ccsBook->id,
            'original_name' => 'alg.pdf',
            'file_path' => 'book-pdfs/alg.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 13,
            'uploaded_by' => $admin->id,
        ]);

        $confidentialBook = Book::query()->create([
            'title' => 'Confidential Case Records',
            'author' => 'Guidance Office',
            'allowed_colleges' => null,
            'is_confidential' => true,
        ]);
        PhysicalBookCopy::query()->create([
            'book_id' => $confidentialBook->id,
            'accession_number' => 'CONF-001',
            'status' => CopyStatus::Available,
        ]);
        Storage::disk('local')->put('book-pdfs/conf.pdf', '%PDF-1.4 secret');
        DigitalBookFile::query()->create([
            'book_id' => $confidentialBook->id,
            'original_name' => 'conf.pdf',
            'file_path' => 'book-pdfs/conf.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 15,
            'uploaded_by' => $admin->id,
        ]);

        // Nursing student blocked from CCS book (show, preview, physical borrow, digital borrow)
        $this->actingAs($conStudent)->get(route('books.show', $ccsBook))->assertNotFound();
        $this->actingAs($conStudent)->get(route('books.preview', $ccsBook))->assertForbidden();
        $this->actingAs($conStudent)
            ->post(route('books.requests.store', $ccsBook))
            ->assertSessionHasErrors('request');
        $this->actingAs($conStudent)
            ->post(route('books.digital-requests.store', $ccsBook))
            ->assertSessionHasErrors('digital_borrowing');

        // CCS student allowed on CCS book, but blocked from confidential book
        $this->actingAs($ccsStudent)->get(route('books.show', $ccsBook))->assertOk();
        $this->actingAs($ccsStudent)
            ->post(route('books.requests.store', $ccsBook))
            ->assertSessionHasNoErrors();
        $this->actingAs($ccsStudent)
            ->post(route('books.digital-requests.store', $ccsBook))
            ->assertSessionHasNoErrors();

        $this->actingAs($ccsStudent)->get(route('books.show', $confidentialBook))->assertNotFound();
        $this->actingAs($ccsStudent)->get(route('books.preview', $confidentialBook))->assertForbidden();
        $this->actingAs($ccsStudent)
            ->post(route('books.requests.store', $confidentialBook))
            ->assertSessionHasErrors('request');
        $this->actingAs($ccsStudent)
            ->post(route('books.digital-requests.store', $confidentialBook))
            ->assertSessionHasErrors('digital_borrowing');

        // Administrator can view and preview confidential book
        $this->actingAs($admin)->get(route('books.show', $confidentialBook))->assertOk();
        $this->actingAs($admin)->get(route('books.preview', $confidentialBook))->assertOk();
    }
}
