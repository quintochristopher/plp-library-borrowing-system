<?php

namespace Tests\Feature;

use App\Enums\DigitalActivityType;
use App\Enums\DigitalBorrowingRequestStatus;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\DigitalBookFile;
use App\Models\DigitalBorrowingRequest;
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
        $url = route('staff.digital-borrowing.report');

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

        $defaultResponse = $this->actingAs($admin)
            ->get(route('staff.digital-borrowing.report'))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('Content-Disposition', 'attachment; filename="Digital_Resource_Usage_Report_2026-12-14.pdf"');

        $this->assertStringStartsWith('%PDF-', (string) $defaultResponse->getContent());
        $this->assertStringContainsString('no-store', (string) $defaultResponse->headers->get('Cache-Control'));

        $customResponse = $this->actingAs($admin)
            ->get(route('staff.digital-borrowing.report', [
                'title' => 'Q4 Digital Resource Evaluation',
                'range' => 'custom',
                'start_date' => '2026-12-01',
                'end_date' => '2026-12-14',
                'disposition' => 'inline',
            ]))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('Content-Disposition', 'inline; filename="Digital_Resource_Usage_Report_2026-12-01_to_2026-12-14.pdf"');

        $this->assertStringStartsWith('%PDF-', (string) $customResponse->getContent());
    }

    public function test_report_service_includes_all_view_records_and_digital_borrowing_metrics(): void
    {
        $this->travelTo(Carbon::parse('2026-12-14 06:00:00', 'UTC'));

        $admin = User::factory()->administrator()->create();
        $studentA = User::factory()->create(['name' => 'Student A', 'student_id' => '2026-001']);
        $studentB = User::factory()->create(['name' => 'Student B', 'student_id' => '2026-002']);

        $bookA = $this->createDigitalBook('Distributed Systems');
        $bookB = $this->createDigitalBook('Computer Networks');
        $this->createDigitalBook('Unused Reference');

        for ($i = 0; $i < 25; $i++) {
            DigitalBookActivity::query()->create([
                'user_id' => $i % 2 === 0 ? $studentA->id : $studentB->id,
                'book_id' => $i < 20 ? $bookA->id : $bookB->id,
                'activity_type' => DigitalActivityType::View,
                'occurred_at' => Carbon::parse('2026-12-10 02:00:00', 'UTC')->addMinutes($i * 15),
            ]);
        }

        DigitalBorrowingRequest::query()->create([
            'user_id' => $studentA->id,
            'book_id' => $bookA->id,
            'status' => DigitalBorrowingRequestStatus::Approved,
            'requested_at' => Carbon::parse('2026-12-10 01:00:00', 'UTC'),
            'reviewed_by' => $admin->id,
            'reviewed_at' => Carbon::parse('2026-12-10 01:30:00', 'UTC'),
            'access_duration_days' => 3,
            'expires_at' => Carbon::parse('2026-12-13 01:30:00', 'UTC'),
        ]);

        $service = app(DigitalUsageReportService::class);
        $report = $service->build(['range' => '30d'], $admin);

        $this->assertSame(25, $report['summary']['totalViews']['value']);
        $this->assertSame(1, $report['summary']['approvedDigitalBorrows']['value']);
        $this->assertSame(2, $report['summary']['uniqueUsers']['value']);
        $this->assertCount(25, $report['records']);
        $this->assertSame('Distributed Systems', $report['summary']['mostAccessedBook']['title']);
        $this->assertStringStartsWith('data:image/svg+xml;base64,', (string) $report['charts']['trends']);
        $this->assertStringStartsWith('data:image/svg+xml;base64,', (string) $report['charts']['mostAccessed']);
        $this->assertStringStartsWith('data:image/svg+xml;base64,', (string) $report['charts']['requestDistribution']);
        $this->assertSame(1, $report['insights']['zeroEngagementCount']);

        $pdfResponse = $this->actingAs($admin)
            ->get(route('staff.digital-borrowing.report', ['range' => '30d']))
            ->assertOk();
        $this->assertStringStartsWith('%PDF-', (string) $pdfResponse->getContent());
    }

    public function test_empty_dataset_and_selected_sections_generate_valid_pdf(): void
    {
        $admin = User::factory()->administrator()->create();

        foreach (['today', '7d', '30d', '90d', 'year'] as $range) {
            $response = $this->actingAs($admin)
                ->get(route('staff.digital-borrowing.report', [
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
            ->get(route('staff.digital-borrowing.report', [
                'range' => 'custom',
                'start_date' => '2026-12-20',
                'end_date' => '2026-12-10',
            ]))
            ->assertSessionHasErrors('end_date');

        $this->actingAs($admin)
            ->get(route('staff.digital-borrowing.report', [
                'sections' => ['invalid_section'],
            ]))
            ->assertSessionHasErrors('sections.0');
    }
}
