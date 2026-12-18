<?php

namespace Tests\Feature;

use App\Models\Book;
use App\Models\User;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Mockery;
use Tests\TestCase;

class AdminBookManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_rejects_isbn_letters_and_non_digit_publication_years(): void
    {
        $this->actingAs(User::factory()->administrator()->create());
        $fields = ['title' => 'ISBN validation', 'author' => 'Author'];

        $this->postJson(route('librarian.books.store'), [
            ...$fields,
            'isbn' => '0-8044-2957-x',
            'publication_year' => '+2024',
        ])->assertUnprocessable()->assertJsonValidationErrors(['isbn', 'publication_year']);

        $this->post(route('librarian.books.store'), [
            ...$fields,
            'isbn' => '0-8044-2957-X',
            'publication_year' => '2024',
        ])->assertSessionHasNoErrors();

        $book = Book::query()->where('title', $fields['title'])->sole();
        $this->assertSame('0-8044-2957-X', $book->isbn);
        $this->assertSame(2024, $book->publication_year);
        $this->putJson(route('librarian.books.update', $book), [
            ...$fields,
            'isbn' => 'ABC-123',
            'publication_year' => '2e3',
        ])->assertUnprocessable()->assertJsonValidationErrors(['isbn', 'publication_year']);
    }

    public function test_only_admin_can_restore_an_archived_book(): void
    {
        $this->withoutVite();
        Storage::fake('local');
        $administrator = User::factory()->administrator()->create();
        $librarian = User::factory()->librarian()->create();
        $borrower = User::factory()->create();
        $book = Book::query()->create([
            'title' => 'Archived Title',
            'author' => 'Author',
            'archived_at' => now(),
            'cover_image_path' => 'book-covers/dsa.jpg',
        ]);
        $copy = $book->physicalCopies()->create(['accession_number' => 'RESTORE-1']);
        $pdf = $book->digitalFile()->create([
            'original_name' => 'Archived Title.pdf',
            'file_path' => 'book-pdfs/'.$book->id.'/archived.pdf',
        ]);
        Storage::disk('local')->put($pdf->file_path, '%PDF-1.4');
        $restoreUrl = route('librarian.books.restore', $book);
        $archiveUrl = route('librarian.books.index', ['archived' => 1]);

        $this->actingAs($librarian)->get($archiveUrl)->assertInertia(fn (Assert $page) => $page
            ->where('permissions.canRestore', false));
        $this->patchJson($restoreUrl)->assertForbidden();
        $this->actingAs($borrower)->patchJson($restoreUrl)->assertForbidden();
        $this->getJson(route('books.show', $book))->assertNotFound();
        $this->getJson(route('books.preview', $book))->assertNotFound();

        $this->actingAs($administrator)->get($archiveUrl)->assertInertia(fn (Assert $page) => $page
            ->where('permissions.canRestore', true)
            ->where('books.data.0.is_archived', true));
        $this->get(route('librarian.books.edit', $book))->assertInertia(fn (Assert $page) => $page
            ->where('currentPdf.original_name', 'Archived Title.pdf'));
        $this->patch($restoreUrl)->assertRedirect($archiveUrl);
        $this->patch($restoreUrl)->assertRedirect($archiveUrl);
        $this->get($archiveUrl)->assertInertia(fn (Assert $page) => $page->has('books.data', 0));
        $this->assertNull($book->refresh()->archived_at);
        $this->assertSame($copy->id, $book->physicalCopies()->sole()->id);
        $this->assertSame($pdf->id, $book->digitalFile()->sole()->id);
        $this->assertStringEndsWith('/storage/book-covers/dsa.jpg', (string) $book->cover_url);

        $this->actingAs($borrower)->get(route('books.index'))->assertInertia(fn (Assert $page) => $page
            ->where('books.data.0.id', $book->id)
            ->where('books.data.0.available_copies', 1));
        // Borrower cannot preview directly without an approved digital borrowing request; admin can preview.
        $this->get(route('books.preview', $book))->assertForbidden();
        $this->actingAs($administrator)->get(route('books.preview', $book))->assertOk();
    }

    public function test_only_an_admin_can_permanently_delete_an_eligible_archived_book_after_confirming(): void
    {
        $this->withoutVite();
        $public = Storage::fake('public');
        $private = Storage::fake('local');
        $book = Book::query()->create(['title' => 'Eligible', 'author' => 'Author']);
        $copy = $book->physicalCopies()->create(['accession_number' => 'DELETE-1']);
        $cover = 'book-covers/'.$book->id.'/cover.png';
        $pdf = 'book-pdfs/'.$book->id.'/book.pdf';
        $book->update(['cover_image_path' => $cover]);
        $file = $book->digitalFile()->create(['original_name' => 'Book.pdf', 'file_path' => $pdf]);
        $public->put($cover, 'cover');
        $private->put($pdf, '%PDF-1.4');
        $deleteUrl = route('librarian.books.destroy', $book);
        $archiveUrl = route('librarian.books.index', ['archived' => 1]);

        $this->actingAs(User::factory()->administrator()->create())
            ->deleteJson($deleteUrl, ['confirmed' => true])
            ->assertUnprocessable()->assertJsonValidationErrors('book');
        $book->update(['archived_at' => now()]);
        $this->deleteJson($deleteUrl)->assertUnprocessable()->assertJsonValidationErrors('confirmed');
        $this->get($archiveUrl)->assertInertia(fn (Assert $page) => $page
            ->where('permissions.canDeletePermanently', true)
            ->where('deletableBookIds', [$book->id]));
        $this->actingAs(User::factory()->librarian()->create())->get($archiveUrl)
            ->assertInertia(fn (Assert $page) => $page
                ->where('permissions.canDeletePermanently', false)
                ->where('deletableBookIds', []));
        $this->deleteJson($deleteUrl, ['confirmed' => true])->assertForbidden();
        $this->actingAs(User::factory()->create())
            ->deleteJson($deleteUrl, ['confirmed' => true])->assertForbidden();

        $this->actingAs(User::factory()->administrator()->create())
            ->delete($deleteUrl, ['confirmed' => true])
            ->assertRedirect($archiveUrl)->assertSessionHasNoErrors();
        $this->assertModelMissing($book);
        $this->assertModelMissing($copy);
        $this->assertModelMissing($file);
        $public->assertMissing($cover);
        $private->assertMissing($pdf);
    }

    public function test_archived_books_with_physical_borrowing_digital_borrowing_or_usage_history_are_protected(): void
    {
        $this->withoutVite();
        $borrower = User::factory()->create();
        $attributes = ['author' => 'Author', 'archived_at' => now()];
        $physical = Book::query()->create($attributes + ['title' => 'Physical request']);
        $digital = Book::query()->create($attributes + ['title' => 'Digital request']);
        $usage = Book::query()->create($attributes + ['title' => 'Digital usage']);

        $request = $physical->borrowingRequests()->create(['user_id' => $borrower->id]);
        $digitalRequest = $digital->digitalBorrowingRequests()->create(['user_id' => $borrower->id]);
        $pdf = $usage->digitalFile()->create(['original_name' => 'Book.pdf', 'file_path' => 'book-pdfs/usage.pdf']);
        $activity = $usage->digitalActivities()->create([
            'user_id' => $borrower->id,
            'digital_book_file_id' => $pdf->id,
            'activity_type' => 'view',
        ]);

        $this->actingAs(User::factory()->administrator()->create())
            ->get(route('librarian.books.index', ['archived' => 1]))
            ->assertInertia(fn (Assert $page) => $page->where('deletableBookIds', []));

        foreach ([$physical, $digital, $usage] as $book) {
            $this->deleteJson(route('librarian.books.destroy', $book), ['confirmed' => true])
                ->assertUnprocessable()->assertJsonValidationErrors('book');
            $this->assertModelExists($book);
        }

        $this->assertModelExists($request);
        $this->assertModelExists($digitalRequest);
        $this->assertModelExists($activity);
    }

    public function test_admin_can_upload_and_replace_book_files_without_exposing_pdfs(): void
    {
        $this->withoutVite();
        Storage::fake('public');
        Storage::fake('local');
        $administrator = User::factory()->administrator()->create();
        $fields = ['title' => 'Digital Title', 'author' => 'Author'];
        $pdfContents = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n";

        $this->actingAs($administrator)->get(route('librarian.books.create'))
            ->assertInertia(fn (Assert $page) => $page->where('canManageMedia', true));
        $this->post(route('librarian.books.store'), $fields + [
            'cover_image' => UploadedFile::fake()->image('cover.png', 120, 160),
            'digital_pdf' => UploadedFile::fake()->createWithContent('Original.pdf', $pdfContents),
        ])->assertRedirect(route('librarian.books.index'))->assertSessionHasNoErrors();

        $book = Book::query()->sole();
        $originalCover = $book->cover_image_path;
        $originalPdf = $book->digitalFile()->sole();
        $this->assertStringStartsWith('book-covers/'.$book->id.'/', $originalCover);
        $this->assertStringStartsWith('book-pdfs/'.$book->id.'/', $originalPdf->file_path);
        $this->assertSame($administrator->id, $originalPdf->uploaded_by);
        Storage::disk('public')->assertExists($originalCover);
        Storage::disk('public')->assertMissing($originalPdf->file_path);
        Storage::disk('local')->assertExists($originalPdf->file_path);
        $this->get(route('librarian.books.edit', $book))->assertInertia(fn (Assert $page) => $page
            ->where('canManageMedia', true)
            ->where('currentPdf.original_name', 'Original.pdf'));

        $updateUrl = route('librarian.books.update', $book);
        $this->put($updateUrl, $fields)->assertSessionHasNoErrors();
        $this->assertSame($originalCover, $book->refresh()->cover_image_path);
        $this->assertSame($originalPdf->file_path, $book->digitalFile()->sole()->file_path);
        $this->post($updateUrl, $fields + [
            '_method' => 'put',
            'cover_image' => UploadedFile::fake()->image('new-cover.png', 120, 160),
            'digital_pdf' => UploadedFile::fake()->createWithContent('Replacement.pdf', $pdfContents),
        ])->assertRedirect(route('librarian.books.index'))->assertSessionHasNoErrors();

        $newPdf = $book->digitalFile()->sole();
        $this->assertSame($originalPdf->id, $newPdf->id);
        $this->assertNotSame($originalPdf->file_path, $newPdf->file_path);
        $this->assertNotSame($originalCover, $book->refresh()->cover_image_path);
        Storage::disk('public')->assertExists($book->cover_image_path);
        Storage::disk('public')->assertMissing($originalCover);
        Storage::disk('local')->assertMissing($originalPdf->file_path);

        $this->actingAs(User::factory()->create())->get(route('books.show', $book))
            ->assertInertia(fn (Assert $page) => $page
                ->where('book.cover_url', $book->cover_url)
                ->where('book.digital_file.original_name', 'Replacement.pdf'));
        $this->actingAs($administrator)->get(route('books.preview', $book))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');
    }

    public function test_only_admin_can_remove_saved_book_files_on_update(): void
    {
        $this->withoutVite();
        $public = Storage::fake('public');
        $private = Storage::fake('local');
        $book = Book::query()->create(['title' => 'Existing Title', 'author' => 'Author']);
        $copy = $book->physicalCopies()->create(['accession_number' => 'REMOVAL-1']);
        $cover = 'book-covers/'.$book->id.'/cover.png';
        $pdf = 'book-pdfs/'.$book->id.'/book.pdf';
        $book->update(['cover_image_path' => $cover]);
        $book->digitalFile()->create(['original_name' => 'Book.pdf', 'file_path' => $pdf]);
        $public->put($cover, 'cover');
        $private->put($pdf, '%PDF-1.4');
        $fields = ['title' => $book->title, 'author' => $book->author];
        $updateUrl = route('librarian.books.update', $book);
        $editUrl = route('librarian.books.edit', $book);

        $this->actingAs(User::factory()->librarian()->create())->getJson($editUrl)->assertForbidden();
        $this->getJson(route('librarian.books.create'))->assertForbidden();
        $this->postJson(route('librarian.books.store'), $fields)->assertForbidden();
        $this->putJson($updateUrl, $fields + ['remove_cover' => true])->assertForbidden();
        $this->putJson($updateUrl, $fields + ['remove_pdf' => true])->assertForbidden();
        $this->putJson($updateUrl, ['title' => 'Unauthorized title', 'author' => $book->author])->assertForbidden();
        $this->assertSame('Existing Title', $book->refresh()->title);
        $this->assertSame($pdf, $book->digitalFile()->sole()->file_path);
        $public->assertExists($cover);
        $private->assertExists($pdf);

        $this->actingAs(User::factory()->administrator()->create())->get($editUrl)
            ->assertInertia(fn (Assert $page) => $page
                ->where('hasUploadedCover', true)
                ->where('currentPdf.original_name', 'Book.pdf'));
        $this->postJson(route('librarian.books.store'), $fields + ['remove_cover' => true])
            ->assertUnprocessable()->assertJsonValidationErrors('remove_cover');
        $this->from($editUrl)->post($updateUrl, $fields + [
            '_method' => 'put',
            'cover_image' => UploadedFile::fake()->image('replacement.png'),
            'remove_cover' => '1',
        ])->assertRedirect($editUrl)->assertSessionHasErrors('remove_cover');
        $this->put($updateUrl, $fields + [
            'remove_cover' => false,
            'remove_pdf' => false,
        ])->assertSessionHasNoErrors();
        $public->assertExists($cover);
        $private->assertExists($pdf);

        $this->put($updateUrl, $fields + ['remove_cover' => true, 'remove_pdf' => true])
            ->assertRedirect(route('librarian.books.index'))->assertSessionHasNoErrors();
        $this->assertNull($book->refresh()->cover_url);
        $this->assertFalse($book->digitalFile()->exists());
        $public->assertMissing($cover);
        $private->assertMissing($pdf);
        $this->assertSame($copy->id, $book->physicalCopies()->sole()->id);
        $this->get(route('books.preview', $book))->assertNotFound();
        $this->get($editUrl)->assertInertia(fn (Assert $page) => $page
            ->where('hasUploadedCover', false)
            ->where('currentPdf', null));

        $public->put('book-covers/dsa.jpg', 'seeded cover');
        $book->update(['cover_image_path' => 'book-covers/dsa.jpg']);
        $this->put($updateUrl, $fields + ['remove_cover' => true])->assertSessionHasNoErrors();
        $this->assertStringEndsWith('/storage/book-covers/dsa.jpg', (string) $book->refresh()->cover_url);
    }

    public function test_invalid_uploads_and_storage_failures_preserve_existing_catalog_data(): void
    {
        $this->withoutVite();
        $public = Storage::fake('public');
        $private = Storage::fake('local');
        $book = Book::query()->create(['title' => 'Existing Title', 'author' => 'Author']);
        $originalCover = 'book-covers/'.$book->id.'/original.png';
        $originalPdf = 'book-pdfs/'.$book->id.'/original.pdf';
        $book->update(['cover_image_path' => $originalCover]);
        $book->digitalFile()->create(['original_name' => 'Original.pdf', 'file_path' => $originalPdf]);
        $public->put($originalCover, 'original cover');
        $private->put($originalPdf, '%PDF-1.4');
        $updateUrl = route('librarian.books.update', $book);
        $editUrl = route('librarian.books.edit', $book);
        $fields = ['title' => 'Changed Title', 'author' => 'Author'];
        $cover = UploadedFile::fake()->image('cover.png');
        $pdf = UploadedFile::fake()->createWithContent('book.pdf', '%PDF-1.4');

        $this->actingAs(User::factory()->librarian()->create())->post($updateUrl, $fields + [
            '_method' => 'put',
            'cover_image' => $cover,
            'digital_pdf' => $pdf,
        ])->assertForbidden();
        $this->putJson($updateUrl, $fields + ['cover_image' => $cover])->assertForbidden();
        $this->postJson(route('librarian.books.store'), $fields + ['digital_pdf' => $pdf])->assertForbidden();

        $invalidCover = UploadedFile::fake()->createWithContent('cover.png', 'Text');
        $invalidPdf = UploadedFile::fake()->createWithContent('book.pdf', 'Text');
        $this->actingAs(User::factory()->administrator()->create())->from($editUrl)->post($updateUrl, $fields + [
            '_method' => 'put',
            'cover_image' => new UploadedFile($invalidCover->getPathname(), 'cover.png', 'image/png', null, true),
            'digital_pdf' => new UploadedFile($invalidPdf->getPathname(), 'book.pdf', 'application/pdf', null, true),
        ])->assertRedirect($editUrl)->assertSessionHasErrors(['cover_image', 'digital_pdf']);

        $this->from($editUrl)->post($updateUrl, $fields + [
            '_method' => 'put',
            'cover_image' => UploadedFile::fake()->image('cover.png')->size(5121),
            'digital_pdf' => UploadedFile::fake()->createWithContent('book.pdf', '%PDF-1.4')->size(25601),
        ])->assertRedirect($editUrl)->assertSessionHasErrors(['cover_image', 'digital_pdf']);

        $local = Mockery::mock(FilesystemAdapter::class);
        $local->shouldReceive('putFileAs')->twice()->andReturn(false);
        Storage::set('local', $local);
        $this->from($editUrl)->post($updateUrl, $fields + [
            '_method' => 'put',
            'cover_image' => $cover,
            'digital_pdf' => $pdf,
        ])->assertRedirect($editUrl)->assertSessionHasErrors('digital_pdf');
        $this->from($editUrl)->post($updateUrl, $fields + [
            '_method' => 'put',
            'remove_cover' => '1',
            'digital_pdf' => $pdf,
        ])->assertRedirect($editUrl)->assertSessionHasErrors('digital_pdf');

        $this->assertSame('Existing Title', $book->refresh()->title);
        $this->assertSame($originalCover, $book->cover_image_path);
        $this->assertSame($originalPdf, $book->digitalFile()->sole()->file_path);
        $this->assertSame([$originalCover], $public->allFiles());
        $private->assertExists($originalPdf);
    }
}
