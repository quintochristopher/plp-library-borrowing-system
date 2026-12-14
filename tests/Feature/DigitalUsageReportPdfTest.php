<?php

namespace Tests\Feature;

use App\Enums\DigitalActivityType;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\DigitalBookFile;
use App\Models\User;
use App\Services\DigitalUsageReportService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class DigitalUsageReportPdfTest extends TestCase
{
    use RefreshDatabase;

    private function createDigitalBook(string $title, string $author = 'Test Author'): Book
    {
        $book = Book::query()->create([
            'title' => $title,
            'author' => $author,
        ]);

        DigitalBookFile::query()->create([
            'book_id' => $book->id,
            'original_name' => 'book-'.$book->id.'.pdf',
            'file_path' => 'digital-books/book-'.$book->id.'.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 2048,
        ]);

        return $book;
    }

    public function test_only_administrators_and_librarians_can_generate_pdf_reports(): void
    {
        $url = route('staff.digital-usage-analytics.report');

        $this->get($url)->assertRedirect(route('login'));

        $borrower = User::factory()->create();
        $this->actingAs($borrower)->get($url)->assertForbidden();

        $admin = User::factory()->administrator()->create();
        $this->actingAs($admin)
            ->get($url)
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        $librarian = User::factory()->librarian()->create();
        $this->actingAs($librarian)
            ->get($url)
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');
    }

    public function test_default_and_custom_range_pdf_responses_have_valid_pdf_bytes_and_filenames(): void
    {
        $this->travelTo(Carbon::parse('2026-12-14 06:00:00', 'UTC'));

        $admin = User::factory()->administrator()->create(['name' => 'Dr. Elena Cruz']);
        $student = User::factory()->create(['name' => 'Juan Dela Cruz', 'student_id' => '2026-0101']);
        $book = $this->createDigitalBook('Software Engineering');

        DigitalBookActivity::query()->create([
            'user_id' => $student->id,
            'book_id' => $book->id,
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-13 04:00:00', 'UTC'),
        ]);
        DigitalBookActivity::query()->create([
            'user_id' => $student->id,
            'book_id' => $book->id,
            'activity_type' => DigitalActivityType::Download,
            'occurred_at' => Carbon::parse('2026-12-13 04:05:00', 'UTC'),
        ]);

        // Default download filename: Digital_Resource_Usage_Report_YYYY-MM-DD.pdf
        $defaultResponse = $this->actingAs($admin)
            ->get(route('staff.digital-usage-analytics.report'))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('Content-Disposition', 'attachment; filename="Digital_Resource_Usage_Report_2026-12-14.pdf"');

        $this->assertStringStartsWith('%PDF-', (string) $defaultResponse->getContent());
        $this->assertStringContainsString('no-store', (string) $defaultResponse->headers->get('Cache-Control'));

        // Custom date range inline preview filename: Digital_Resource_Usage_Report_YYYY-MM-DD_to_YYYY-MM-DD.pdf
        $customResponse = $this->actingAs($admin)
            ->get(route('staff.digital-usage-analytics.report', [
                'title' => 'Q4 Digital Resource Evaluation',
                'range' => 'custom',
                'start_date' => '2026-12-01',
                'end_date' => '2026-12-14',
                'type' => 'all',
                'disposition' => 'inline',
            ]))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('Content-Disposition', 'inline; filename="Digital_Resource_Usage_Report_2026-12-01_to_2026-12-14.pdf"');

        $this->assertStringStartsWith('%PDF-', (string) $customResponse->getContent());
    }

    public function test_report_service_respects_activity_type_filters_and_includes_all_records_beyond_pagination(): void
    {
        $this->travelTo(Carbon::parse('2026-12-14 06:00:00', 'UTC'));

        $admin = User::factory()->administrator()->create();
        $studentA = User::factory()->create(['name' => 'Student A', 'student_id' => '2026-001']);
        $studentB = User::factory()->create(['name' => 'Student B', 'student_id' => '2026-002']);

        $bookA = $this->createDigitalBook('Distributed Systems');
        $bookB = $this->createDigitalBook('Computer Networks');
        $this->createDigitalBook('Unused Reference');

        // Create 25 views and 10 downloads (35 total > 10-per-page dashboard pagination)
        for ($i = 0; $i < 25; $i++) {
            DigitalBookActivity::query()->create([
                'user_id' => $i % 2 === 0 ? $studentA->id : $studentB->id,
                'book_id' => $i < 20 ? $bookA->id : $bookB->id,
                'activity_type' => DigitalActivityType::View,
                'occurred_at' => Carbon::parse('2026-12-10 02:00:00', 'UTC')->addMinutes($i * 15),
            ]);
        }

        for ($i = 0; $i < 10; $i++) {
            DigitalBookActivity::query()->create([
                'user_id' => $studentB->id,
                'book_id' => $bookB->id,
                'activity_type' => DigitalActivityType::Download,
                'occurred_at' => Carbon::parse('2026-12-12 03:00:00', 'UTC')->addMinutes($i * 15),
            ]);
        }

        $service = app(DigitalUsageReportService::class);

        // All activities
        $all = $service->build(['range' => '30d', 'type' => 'all'], $admin);
        $this->assertSame(25, $all['summary']['totalViews']['value']);
        $this->assertSame(10, $all['summary']['totalDownloads']['value']);
        $this->assertSame(35, $all['summary']['totalActivities']['value']);
        $this->assertSame(2, $all['summary']['uniqueUsers']['value']);
        $this->assertCount(35, $all['records']);
        $this->assertSame('Distributed Systems', $all['summary']['mostAccessedBook']['title']);
        $this->assertSame('Computer Networks', $all['summary']['mostDownloadedBook']['title']);
        $this->assertStringStartsWith('data:image/svg+xml;base64,', (string) $all['charts']['trends']);
        $this->assertStringStartsWith('data:image/svg+xml;base64,', (string) $all['charts']['viewsVsDownloads']);
        $this->assertStringStartsWith('data:image/svg+xml;base64,', (string) $all['charts']['distribution']);
        $this->assertSame(1, $all['insights']['zeroEngagementCount']);

        // Views only
        $viewsOnly = $service->build(['range' => '30d', 'type' => 'view'], $admin);
        $this->assertSame(25, $viewsOnly['summary']['totalViews']['value']);
        $this->assertSame(0, $viewsOnly['summary']['totalDownloads']['value']);
        $this->assertCount(25, $viewsOnly['records']);
        $this->assertSame([], $viewsOnly['mostDownloadedBooks']);

        // Downloads only
        $downloadsOnly = $service->build(['range' => '30d', 'type' => 'download'], $admin);
        $this->assertSame(0, $downloadsOnly['summary']['totalViews']['value']);
        $this->assertSame(10, $downloadsOnly['summary']['totalDownloads']['value']);
        $this->assertSame(1, $downloadsOnly['summary']['uniqueUsers']['value']);
        $this->assertCount(10, $downloadsOnly['records']);
        $this->assertSame([], $downloadsOnly['mostAccessedBooks']);

        // Generate actual multi-page PDF with all 35 records
        $pdfResponse = $this->actingAs($admin)
            ->get(route('staff.digital-usage-analytics.report', ['range' => '30d', 'type' => 'all']))
            ->assertOk();
        $this->assertStringStartsWith('%PDF-', (string) $pdfResponse->getContent());
    }

    public function test_empty_dataset_and_selected_sections_generate_valid_pdf(): void
    {
        $admin = User::factory()->administrator()->create();

        foreach (['today', '7d', '30d', '90d', 'year'] as $range) {
            $response = $this->actingAs($admin)
                ->get(route('staff.digital-usage-analytics.report', [
                    'range' => $range,
                    'sections' => ['executive_summary', 'detailed_records', 'analytical_insights'],
                ]))
                ->assertOk()
                ->assertHeader('Content-Type', 'application/pdf');

            $this->assertStringStartsWith('%PDF-', (string) $response->getContent());
        }
    }

    public function test_invalid_report_parameters_are_rejected(): void
    {
        $admin = User::factory()->administrator()->create();

        $this->actingAs($admin)
            ->get(route('staff.digital-usage-analytics.report', [
                'range' => 'custom',
                'start_date' => '2026-12-20',
                'end_date' => '2026-12-10',
            ]))
            ->assertSessionHasErrors('end_date');

        $this->actingAs($admin)
            ->get(route('staff.digital-usage-analytics.report', [
                'sections' => ['invalid_section'],
            ]))
            ->assertSessionHasErrors('sections.0');
    }
}
