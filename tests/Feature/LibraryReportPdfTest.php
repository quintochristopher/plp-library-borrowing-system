<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Book;
use App\Models\BookCategory;
use App\Models\BorrowingTransaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;
use Tests\TestCase;

class LibraryReportPdfTest extends TestCase
{
    use RefreshDatabase;

    public function test_report_exports_require_an_administrator(): void
    {
        foreach (['borrowing', 'inventory'] as $report) {
            $this->get(route("admin.reports.{$report}.pdf"))->assertRedirect(route('login'));
        }

        foreach ([User::factory()->create(), User::factory()->librarian()->create()] as $user) {
            $this->actingAs($user);
            foreach (['borrowing', 'inventory'] as $report) {
                $this->get(route("admin.reports.{$report}.pdf"))->assertForbidden();
            }
        }
    }

    public function test_borrowing_preview_uses_period_events_and_current_loan_totals(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 15)->setTime(12, 0));
        $admin = User::factory()->administrator()->create();
        $borrower = User::factory()->create();
        foreach (['Returned in period', 'Overdue from before period'] as $title) {
            $book = Book::query()->create(['title' => $title, 'author' => 'Author']);
            $copy = $book->physicalCopies()->create(['accession_number' => 'PDF-'.$book->id]);
            $loanRequest = $borrower->borrowingRequests()->create([
                'book_id' => $book->id,
                'physical_book_copy_id' => $copy->id,
                'status' => 'released',
                'requested_at' => '2026-12-09 09:00:00',
                'reviewed_at' => '2026-12-09 10:00:00',
            ]);
            BorrowingTransaction::query()->create([
                'borrowing_request_id' => $loanRequest->id,
                'physical_book_copy_id' => $copy->id,
                'released_at' => '2026-12-10 09:00:00',
                'due_at' => '2026-12-13 09:00:00',
                ...($title === 'Returned in period' ? [
                    'status' => 'returned',
                    'returned_at' => '2026-12-14 23:59:59',
                    'return_condition' => 'good',
                ] : []),
            ]);
        }

        $data = [];
        View::composer('reports.library-report-pdf', function ($view) use (&$data): void {
            $data = $view->getData();
        });

        $response = $this->actingAs($admin)->get(route('admin.reports.borrowing.pdf', [
            'start_date' => '2026-12-14',
            'end_date' => '2026-12-14',
            'disposition' => 'inline',
        ]))->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('Content-Disposition', 'inline; filename="borrowing-report-2026-12-15.pdf"');

        $this->assertStringStartsWith('%PDF-', $response->getContent());
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        $this->assertSame(['released' => 0, 'returned' => 1, 'current_outstanding' => 1, 'current_overdue' => 1], $data['totals']);
        $this->assertSame(['Returned in period'], $data['rows']->pluck('book.title')->all());
    }

    public function test_inventory_download_includes_all_matching_titles_and_copy_statuses(): void
    {
        $admin = User::factory()->administrator()->create();
        $category = BookCategory::query()->create(['name' => 'Reference', 'slug' => 'reference']);
        for ($number = 1; $number <= 43; $number++) {
            $book = Book::query()->create([
                'title' => sprintf('Handbook %02d', $number),
                'author' => 'Author',
                'category_id' => $category->id,
                'archived_at' => $number === 1 ? now() : null,
            ]);
            $book->physicalCopies()->create(['accession_number' => "PDF-A-{$number}"]);
            $book->physicalCopies()->create(['accession_number' => "PDF-L-{$number}", 'status' => 'lost']);
        }
        $otherBook = Book::query()->create(['title' => 'Handbook outside category', 'author' => 'Author']);
        $otherBook->physicalCopies()->create(['accession_number' => 'PDF-OTHER']);
        $lostOnly = Book::query()->create([
            'title' => 'Handbook with no available copy',
            'author' => 'Author',
            'category_id' => $category->id,
        ]);
        $lostOnly->physicalCopies()->create(['accession_number' => 'PDF-LOST', 'status' => 'lost']);

        $data = [];
        View::composer('reports.library-report-pdf', function ($view) use (&$data): void {
            $data = $view->getData();
        });

        $response = $this->actingAs($admin)->get(route('admin.reports.inventory.pdf', [
            'search' => 'Handbook',
            'category' => $category->id,
            'status' => 'available',
            'page' => 2,
        ]))->assertOk()->assertHeader('Content-Type', 'application/pdf');

        $this->assertStringStartsWith('attachment; filename="inventory-report-', $response->headers->get('Content-Disposition'));
        $this->assertStringStartsWith('%PDF-', $response->getContent());
        $this->assertGreaterThan(1, preg_match_all('/\/Type\s*\/Page\b/', $response->getContent()));
        $this->assertSame('Reference', $data['categoryName']);
        $this->assertCount(43, $data['rows']);
        $this->assertSame('Handbook 43', $data['rows']->last()['book']['title']);
        $this->assertSame(86, $data['summary']['total']);
        $this->assertSame(43, $data['summary']['lost']);
        $this->assertSame(0, $data['rows']->first()['borrowable_copies']);
    }

    public function test_empty_reports_generate_pdfs_and_invalid_filters_are_rejected(): void
    {
        $this->actingAs(User::factory()->administrator()->create());

        foreach (['borrowing', 'inventory'] as $report) {
            $response = $this->get(route("admin.reports.{$report}.pdf"))
                ->assertOk()->assertHeader('Content-Type', 'application/pdf');
            $this->assertStringStartsWith('%PDF-', $response->getContent());
        }

        $this->getJson(route('admin.reports.borrowing.pdf', ['start_date' => 'invalid']))
            ->assertUnprocessable()->assertJsonValidationErrors('start_date');
        $this->getJson(route('admin.reports.inventory.pdf', ['status' => 'invalid']))
            ->assertUnprocessable()->assertJsonValidationErrors('status');
    }

    public function test_report_pages_link_to_exports_with_only_the_applied_filters(): void
    {
        $this->actingAs(User::factory()->administrator()->create());

        foreach ([
            'borrowing' => ['start_date' => '2026-12-01'],
            'inventory' => ['search' => 'A & B', 'status' => 'available'],
        ] as $report => $filters) {
            $pageRoute = "admin.reports.{$report}";
            $url = route($pageRoute, [...$filters, 'page' => 2]);
            $version = app(HandleInertiaRequests::class)->version(Request::create($url));
            $headers = ['X-Inertia' => 'true', 'X-Inertia-Version' => $version ?? ''];

            $this->get($url, $headers)->assertOk()
                ->assertJsonPath('props.pdfUrl', route($pageRoute.'.pdf', $filters, absolute: false));
            $this->get(route($pageRoute), $headers)->assertOk()
                ->assertJsonPath('props.pdfUrl', route($pageRoute.'.pdf', absolute: false));
        }
    }
}
