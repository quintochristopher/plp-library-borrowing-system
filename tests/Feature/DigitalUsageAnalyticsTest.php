<?php

namespace Tests\Feature;

use App\Enums\DigitalActivityType;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\DigitalBookFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DigitalUsageAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    private function createDigitalBook(string $title, string $author = 'Test Author', bool $putOnDisk = true): Book
    {
        $book = Book::query()->create([
            'title' => $title,
            'author' => $author,
        ]);

        $path = 'digital-books/book-'.$book->id.'.pdf';
        if ($putOnDisk) {
            Storage::disk('local')->put($path, '%PDF-1.4 sample pdf content');
        }

        DigitalBookFile::query()->create([
            'book_id' => $book->id,
            'original_name' => 'book-'.$book->id.'.pdf',
            'file_path' => $path,
            'mime_type' => 'application/pdf',
            'file_size' => 1024,
        ]);

        return $book->load('digitalFile');
    }

    public function test_viewing_catalog_details_does_not_record_view_until_pdf_is_opened(): void
    {
        $this->withoutVite();
        Storage::fake('local');

        $student = User::factory()->create();
        $book = $this->createDigitalBook('Clean Architecture');

        // Visiting the book details page must not record a PDF view.
        $this->actingAs($student)
            ->get(route('books.show', $book))
            ->assertOk();

        $this->assertDatabaseCount('digital_book_activities', 0);

        // Opening the PDF preview records a view activity.
        $this->actingAs($student)
            ->get(route('books.preview', $book))
            ->assertOk();

        $this->assertDatabaseCount('digital_book_activities', 1);
        $this->assertDatabaseHas('digital_book_activities', [
            'user_id' => $student->id,
            'book_id' => $book->id,
            'digital_book_file_id' => $book->digitalFile->id,
            'activity_type' => DigitalActivityType::View->value,
        ]);
    }

    public function test_duplicate_preview_requests_and_range_continuations_are_deduplicated(): void
    {
        Storage::fake('local');
        $this->freezeTime();

        $student = User::factory()->create();
        $book = $this->createDigitalBook('Design Patterns');

        // First preview logs a view.
        $this->actingAs($student)->get(route('books.preview', $book))->assertOk();
        $this->assertDatabaseCount('digital_book_activities', 1);

        // Immediate duplicate request (e.g. re-render/double fetch) is ignored.
        $this->actingAs($student)->get(route('books.preview', $book))->assertOk();
        $this->assertDatabaseCount('digital_book_activities', 1);

        // Non-zero byte range continuation request after the dedup window is also ignored.
        $this->travel(15)->seconds();
        $this->actingAs($student)
            ->get(route('books.preview', $book), ['Range' => 'bytes=65536-131071'])
            ->assertOk();
        $this->assertDatabaseCount('digital_book_activities', 1);

        // Fresh view request after the dedup window logs a second view.
        $this->actingAs($student)->get(route('books.preview', $book))->assertOk();
        $this->assertDatabaseCount('digital_book_activities', 2);
    }

    public function test_downloading_pdf_records_download_activity_and_failed_attempts_are_not_counted(): void
    {
        Storage::fake('local');

        $student = User::factory()->create();
        $validBook = $this->createDigitalBook('Algorithms Illuminated');
        $missingFileBook = $this->createDigitalBook('Missing PDF Book', putOnDisk: false);

        // Successful download records a download event.
        $this->actingAs($student)
            ->get(route('books.download', $validBook))
            ->assertOk();

        $this->assertDatabaseCount('digital_book_activities', 1);
        $this->assertDatabaseHas('digital_book_activities', [
            'user_id' => $student->id,
            'book_id' => $validBook->id,
            'activity_type' => DigitalActivityType::Download->value,
        ]);

        // Missing file returns 404 and does not record any activity.
        $this->actingAs($student)
            ->get(route('books.download', $missingFileBook))
            ->assertNotFound();

        $this->actingAs($student)
            ->get(route('books.preview', $missingFileBook))
            ->assertNotFound();

        $this->assertDatabaseCount('digital_book_activities', 1);
    }

    public function test_only_administrators_and_librarians_can_access_digital_usage_analytics(): void
    {
        $this->withoutVite();

        $url = route('staff.digital-usage-analytics');

        // Guest redirected to login.
        $this->get($url)->assertRedirect(route('login'));

        // Borrower forbidden.
        $borrower = User::factory()->create();
        $this->actingAs($borrower)->get($url)->assertForbidden();

        // Administrator allowed.
        $admin = User::factory()->administrator()->create();
        $this->actingAs($admin)
            ->get($url)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/digital-usage-analytics')
                ->where('capabilities.canViewDigitalUsageAnalytics', true)
                ->where('digitalUsageAnalyticsUrl', '/staff/digital-usage-analytics'));

        // Librarian allowed.
        $librarian = User::factory()->librarian()->create();
        $this->actingAs($librarian)
            ->get($url)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/digital-usage-analytics')
                ->where('capabilities.canViewDigitalUsageAnalytics', true));
    }

    public function test_analytics_dashboard_aggregates_kpis_charts_insights_and_deltas_accurately(): void
    {
        $this->withoutVite();
        Storage::fake('local');
        $this->travelTo(Carbon::parse('2026-12-14 06:00:00', 'UTC'));

        $admin = User::factory()->administrator()->create();
        $studentA = User::factory()->create(['name' => 'Alice Santos', 'student_id' => '2026-0001']);
        $studentB = User::factory()->create(['name' => 'Ben Cruz', 'student_id' => '2026-0002']);

        $bookPopular = $this->createDigitalBook('Operating Systems');
        $bookDownloadHeavy = $this->createDigitalBook('Database Internals');
        $bookUnused = $this->createDigitalBook('Discrete Mathematics');

        // Current 7d period activities (2026-12-08 to 2026-12-14 PHT):
        // Operating Systems: 3 views, 0 downloads (high views, low downloads)
        // Database Internals: 1 view, 2 downloads (most downloaded)
        DigitalBookActivity::query()->create([
            'user_id' => $studentA->id,
            'book_id' => $bookPopular->id,
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-13 02:00:00', 'UTC'),
        ]);
        DigitalBookActivity::query()->create([
            'user_id' => $studentA->id,
            'book_id' => $bookPopular->id,
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-13 03:00:00', 'UTC'),
        ]);
        DigitalBookActivity::query()->create([
            'user_id' => $studentB->id,
            'book_id' => $bookPopular->id,
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-14 02:00:00', 'UTC'),
        ]);
        DigitalBookActivity::query()->create([
            'user_id' => $studentB->id,
            'book_id' => $bookDownloadHeavy->id,
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-14 03:00:00', 'UTC'),
        ]);
        DigitalBookActivity::query()->create([
            'user_id' => $studentA->id,
            'book_id' => $bookDownloadHeavy->id,
            'activity_type' => DigitalActivityType::Download,
            'occurred_at' => Carbon::parse('2026-12-14 04:00:00', 'UTC'),
        ]);
        DigitalBookActivity::query()->create([
            'user_id' => $studentB->id,
            'book_id' => $bookDownloadHeavy->id,
            'activity_type' => DigitalActivityType::Download,
            'occurred_at' => Carbon::parse('2026-12-14 05:00:00', 'UTC'),
        ]);

        // Previous equivalent 7d period: 2 views, 1 download, 1 unique user
        DigitalBookActivity::query()->create([
            'user_id' => $studentA->id,
            'book_id' => $bookPopular->id,
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-04 02:00:00', 'UTC'),
        ]);
        DigitalBookActivity::query()->create([
            'user_id' => $studentA->id,
            'book_id' => $bookPopular->id,
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-05 02:00:00', 'UTC'),
        ]);
        DigitalBookActivity::query()->create([
            'user_id' => $studentA->id,
            'book_id' => $bookDownloadHeavy->id,
            'activity_type' => DigitalActivityType::Download,
            'occurred_at' => Carbon::parse('2026-12-05 03:00:00', 'UTC'),
        ]);

        $this->actingAs($admin)
            ->get(route('staff.digital-usage-analytics', ['range' => '7d']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/digital-usage-analytics')
                ->where('analytics.summary.totalViews.value', 4)
                ->where('analytics.summary.totalViews.previous', 2)
                ->where('analytics.summary.totalViews.changePercent', 100)
                ->where('analytics.summary.totalDownloads.value', 2)
                ->where('analytics.summary.totalDownloads.previous', 1)
                ->where('analytics.summary.totalDownloads.changePercent', 100)
                ->where('analytics.summary.uniqueUsers.value', 2)
                ->where('analytics.summary.uniqueUsers.previous', 1)
                ->where('analytics.summary.mostAccessedBook.title', 'Operating Systems')
                ->where('analytics.summary.mostAccessedBook.count', 3)
                ->where('analytics.summary.mostDownloadedBook.title', 'Database Internals')
                ->where('analytics.summary.mostDownloadedBook.count', 2)
                ->where('analytics.charts.distribution.views', 4)
                ->where('analytics.charts.distribution.downloads', 2)
                ->where('analytics.charts.distribution.total', 6)
                ->where('analytics.insights.downloadConversionRate', 50)
                ->where('analytics.insights.totalDigitalBooks', 3)
                ->where('analytics.insights.engagedDigitalBooks', 2)
                ->where('analytics.insights.zeroEngagementCount', 1)
                ->where('analytics.insights.zeroEngagementBooks.0.title', 'Discrete Mathematics')
                ->where('analytics.insights.highViewsLowDownloads.0.title', 'Operating Systems')
                ->where('analytics.activities.total', 6));
    }

    public function test_activity_table_supports_search_type_filter_custom_dates_sorting_and_pagination(): void
    {
        $this->withoutVite();
        Storage::fake('local');
        $this->travelTo(Carbon::parse('2026-12-14 06:00:00', 'UTC'));

        $librarian = User::factory()->librarian()->create();
        $alice = User::factory()->create(['name' => 'Alice Reyes', 'student_id' => '2026-1001']);
        $bob = User::factory()->create(['name' => 'Bob Lim', 'student_id' => '2026-1002']);

        $alphaBook = $this->createDigitalBook('Alpha Networking');
        $zebraBook = $this->createDigitalBook('Zebra Compilers');

        // Create 11 activities in Dec 10-14 so pagination (10 per page) spans 2 pages.
        for ($i = 0; $i < 10; $i++) {
            DigitalBookActivity::query()->create([
                'user_id' => $alice->id,
                'book_id' => $alphaBook->id,
                'activity_type' => DigitalActivityType::View,
                'occurred_at' => Carbon::parse('2026-12-11 02:00:00', 'UTC')->addMinutes($i),
            ]);
        }

        DigitalBookActivity::query()->create([
            'user_id' => $bob->id,
            'book_id' => $zebraBook->id,
            'activity_type' => DigitalActivityType::Download,
            'occurred_at' => Carbon::parse('2026-12-12 05:00:00', 'UTC'),
        ]);

        // Filter by type=download
        $this->actingAs($librarian)
            ->get(route('staff.digital-usage-analytics', [
                'range' => 'custom',
                'start_date' => '2026-12-10',
                'end_date' => '2026-12-14',
                'type' => 'download',
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('analytics.activities.total', 1)
                ->where('analytics.activities.data.0.book.title', 'Zebra Compilers')
                ->where('analytics.activities.data.0.user.name', 'Bob Lim')
                ->where('analytics.activities.data.0.activity_type', 'download'));

        // Search by user student_id
        $this->actingAs($librarian)
            ->get(route('staff.digital-usage-analytics', [
                'range' => '30d',
                'search' => '2026-1002',
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('analytics.activities.total', 1)
                ->where('analytics.activities.data.0.user.name', 'Bob Lim'));

        // Sort by book_title ascending + pagination page 2
        $this->actingAs($librarian)
            ->get(route('staff.digital-usage-analytics', [
                'range' => '30d',
                'sort' => 'book_title',
                'direction' => 'asc',
                'page' => 2,
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('analytics.activities.current_page', 2)
                ->where('analytics.activities.last_page', 2)
                ->where('analytics.activities.data.0.book.title', 'Zebra Compilers'));
    }
}
