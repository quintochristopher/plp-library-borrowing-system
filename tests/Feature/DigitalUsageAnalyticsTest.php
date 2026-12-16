<?php

namespace Tests\Feature;

use App\Enums\DigitalActivityType;
use App\Enums\DigitalBorrowingRequestStatus;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\DigitalBookFile;
use App\Models\DigitalBorrowingRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Route;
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

    public function test_borrower_notifications_follow_digital_submission_approval_and_expiry(): void
    {
        $this->freezeSecond();
        Storage::fake('local');
        $borrower = User::factory()->create();
        $admin = User::factory()->administrator()->create();
        $book = $this->createDigitalBook('Digital notifications');
        $feed = route('borrower.notifications.index');

        $this->actingAs($borrower)->post(route('books.digital-requests.store', $book))
            ->assertRedirect()->assertSessionHasNoErrors();
        $request = $borrower->digitalBorrowingRequests()->sole();
        $this->getJson($feed)->assertOk()
            ->assertJsonCount(1, 'events')
            ->assertJsonPath('events.0.key', 'digital_submitted:'.$request->id)
            ->assertJsonPath('events.0.title', $book->title)
            ->assertJsonPath('events.0.href', '/borrower/requests?tab=digital');

        $this->actingAs($admin)
            ->post(route('staff.digital-borrowing.requests.approve', $request), ['duration_days' => 3])
            ->assertRedirect()->assertSessionHasNoErrors();
        $expires = $request->refresh()->expires_at;
        $reminder = ['key' => 'digital_expiring:'.$request->id];
        $expired = ['key' => 'digital_expired:'.$request->id];

        $this->actingAs($borrower)->getJson($feed)->assertOk()
            ->assertJsonPath('events.0.key', 'digital_approved:'.$request->id)
            ->assertJsonPath('events.0.deadline', $expires->toISOString())
            ->assertJsonMissing($reminder)->assertJsonMissing($expired);

        $this->travelTo($expires->copy()->subHours(24)->subSecond());
        $this->getJson($feed)->assertJsonMissing($reminder);

        $this->travelTo($expires->copy()->subHours(24));
        $this->getJson($feed)->assertJsonFragment($reminder)->assertJsonMissing($expired);

        $this->travelTo($expires);
        $this->getJson($feed)->assertJsonFragment($expired)->assertJsonMissing($reminder);

        $this->actingAs(User::factory()->create())->getJson($feed)->assertOk()
            ->assertJsonPath('events', []);
    }

    public function test_pdf_download_route_is_removed_and_borrower_requires_staff_approval_to_view(): void
    {
        $this->withoutVite();
        Storage::fake('local');

        $this->assertFalse(Route::has('books.download'));

        $admin = User::factory()->administrator()->create();
        $student = User::factory()->create();
        $book = $this->createDigitalBook('Clean Architecture');

        // Visiting book details does not record a view and shows no active access yet.
        $this->actingAs($student)
            ->get(route('books.show', $book))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('digitalBorrowing.canRequest', true)
                ->where('digitalBorrowing.hasActiveAccess', false));

        // Direct preview is forbidden before approval.
        $this->actingAs($student)
            ->get(route('books.preview', $book))
            ->assertForbidden();

        // Borrower submits a digital borrowing request.
        $this->actingAs($student)
            ->post(route('books.digital-requests.store', $book))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $digitalRequest = DigitalBorrowingRequest::query()->sole();
        $this->assertSame(DigitalBorrowingRequestStatus::Pending, $digitalRequest->status);

        // Duplicate request while pending is rejected.
        $this->actingAs($student)
            ->post(route('books.digital-requests.store', $book))
            ->assertSessionHasErrors('digital_borrowing');

        // Borrower CANNOT approve or reject digital borrowing requests.
        $this->actingAs($student)
            ->post(route('staff.digital-borrowing.requests.approve', $digitalRequest), ['duration_days' => 5])
            ->assertForbidden();
        $this->actingAs($student)
            ->post(route('staff.digital-borrowing.requests.reject', $digitalRequest), ['reason' => 'No'])
            ->assertForbidden();

        $this->actingAs($admin)->postJson(
            route('staff.digital-borrowing.requests.approve', $digitalRequest),
            ['duration_days' => '+5'],
        )->assertUnprocessable()->assertJsonValidationErrors('duration_days');
        $this->assertSame(DigitalBorrowingRequestStatus::Pending, $digitalRequest->fresh()->status);

        // Administrator approves the request for 5 days.
        $this->actingAs($admin)
            ->post(route('staff.digital-borrowing.requests.approve', $digitalRequest), ['duration_days' => 5])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $digitalRequest->refresh();
        $this->assertSame(DigitalBorrowingRequestStatus::Approved, $digitalRequest->status);
        $this->assertSame(5, $digitalRequest->access_duration_days);
        $this->assertNotNull($digitalRequest->expires_at);
        $this->assertTrue($digitalRequest->isActiveAccess());

        // Borrower can now view the PDF inline and a view activity is recorded.
        $this->actingAs($student)
            ->get(route('books.preview', $book))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        $this->assertDatabaseCount('digital_book_activities', 1);
        $this->assertDatabaseHas('digital_book_activities', [
            'user_id' => $student->id,
            'book_id' => $book->id,
            'digital_book_file_id' => $book->digitalFile->id,
            'activity_type' => DigitalActivityType::View->value,
        ]);

        // Once the viewing window expires, borrower is blocked again and may submit a new request.
        $this->travel(6)->days();
        $this->actingAs($student)
            ->get(route('books.preview', $book))
            ->assertForbidden();

        $this->actingAs($student)
            ->post(route('books.digital-requests.store', $book))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertDatabaseCount('digital_borrowing_requests', 2);
    }

    public function test_admin_can_reject_and_borrower_can_cancel_digital_borrowing_requests(): void
    {
        Storage::fake('local');

        $admin = User::factory()->administrator()->create();
        $studentA = User::factory()->create();
        $studentB = User::factory()->create();
        $book = $this->createDigitalBook('Distributed Systems');

        // Borrower A submits and cancels.
        $this->actingAs($studentA)->post(route('books.digital-requests.store', $book))->assertRedirect();
        $reqA = DigitalBorrowingRequest::query()->where('user_id', $studentA->id)->sole();

        // Borrower B cannot cancel Borrower A's request.
        $this->actingAs($studentB)
            ->patch(route('borrower.digital-requests.cancel', $reqA))
            ->assertForbidden();

        $this->actingAs($studentA)
            ->patch(route('borrower.digital-requests.cancel', $reqA))
            ->assertRedirect();
        $this->assertSame(DigitalBorrowingRequestStatus::Cancelled, $reqA->refresh()->status);

        // Borrower B submits and Admin rejects with a reason.
        $this->actingAs($studentB)->post(route('books.digital-requests.store', $book))->assertRedirect();
        $reqB = DigitalBorrowingRequest::query()->where('user_id', $studentB->id)->sole();

        $this->actingAs($admin)
            ->post(route('staff.digital-borrowing.requests.reject', $reqB), ['reason' => 'License quota reached'])
            ->assertRedirect();

        $reqB->refresh();
        $this->assertSame(DigitalBorrowingRequestStatus::Rejected, $reqB->status);
        $this->assertSame('License quota reached', $reqB->rejection_reason);

        // Rejected borrower still cannot preview PDF.
        $this->actingAs($studentB)->get(route('books.preview', $book))->assertForbidden();
    }

    public function test_librarian_can_approve_and_reject_digital_borrowing_requests(): void
    {
        Storage::fake('local');

        $librarian = User::factory()->librarian()->create();
        $studentA = User::factory()->create();
        $studentB = User::factory()->create();
        $book = $this->createDigitalBook('Software Engineering');

        // Borrower A submits and Librarian approves.
        $this->actingAs($studentA)->post(route('books.digital-requests.store', $book))->assertRedirect();
        $reqA = DigitalBorrowingRequest::query()->where('user_id', $studentA->id)->sole();

        $this->actingAs($librarian)
            ->post(route('staff.digital-borrowing.requests.approve', $reqA), ['duration_days' => 4])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $reqA->refresh();
        $this->assertSame(DigitalBorrowingRequestStatus::Approved, $reqA->status);
        $this->assertSame($librarian->id, $reqA->reviewed_by);
        $this->assertSame(4, $reqA->access_duration_days);
        $this->assertTrue($reqA->isActiveAccess());

        // Approved borrower can preview PDF.
        $this->actingAs($studentA)
            ->get(route('books.preview', $book))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        // Borrower B submits and Librarian rejects with a reason.
        $this->actingAs($studentB)->post(route('books.digital-requests.store', $book))->assertRedirect();
        $reqB = DigitalBorrowingRequest::query()->where('user_id', $studentB->id)->sole();

        $this->actingAs($librarian)
            ->post(route('staff.digital-borrowing.requests.reject', $reqB), ['reason' => 'Not eligible'])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $reqB->refresh();
        $this->assertSame(DigitalBorrowingRequestStatus::Rejected, $reqB->status);
        $this->assertSame($librarian->id, $reqB->reviewed_by);
        $this->assertSame('Not eligible', $reqB->rejection_reason);

        // Rejected borrower cannot preview PDF.
        $this->actingAs($studentB)->get(route('books.preview', $book))->assertForbidden();
    }

    public function test_duplicate_preview_requests_and_range_continuations_are_deduplicated(): void
    {
        Storage::fake('local');
        $this->freezeTime();

        $admin = User::factory()->administrator()->create();
        $student = User::factory()->create();
        $book = $this->createDigitalBook('Design Patterns');

        DigitalBorrowingRequest::query()->create([
            'user_id' => $student->id,
            'book_id' => $book->id,
            'status' => DigitalBorrowingRequestStatus::Approved,
            'requested_at' => now()->subHour(),
            'reviewed_by' => $admin->id,
            'reviewed_at' => now()->subMinutes(30),
            'access_duration_days' => 3,
            'expires_at' => now()->addDays(3),
        ]);

        $this->actingAs($student)->get(route('books.preview', $book))->assertOk();
        $this->assertDatabaseCount('digital_book_activities', 1);

        $this->actingAs($student)->get(route('books.preview', $book))->assertOk();
        $this->assertDatabaseCount('digital_book_activities', 1);

        $this->travel(15)->seconds();
        $this->actingAs($student)
            ->get(route('books.preview', $book), ['Range' => 'bytes=65536-131071'])
            ->assertOk();
        $this->assertDatabaseCount('digital_book_activities', 1);

        $this->actingAs($student)->get(route('books.preview', $book))->assertOk();
        $this->assertDatabaseCount('digital_book_activities', 2);
    }

    public function test_both_staff_roles_can_review_digital_borrowing_requests_and_view_analytics(): void
    {
        $this->withoutVite();

        $url = route('staff.digital-borrowing');

        $this->get($url)->assertRedirect(route('login'));

        $borrower = User::factory()->create();
        $this->actingAs($borrower)->get($url)->assertForbidden();

        // Administrator gets request review queue + analytics.
        $admin = User::factory()->administrator()->create();
        $this->actingAs($admin)
            ->get($url)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/digital-usage-analytics')
                ->where('capabilities.canViewDigitalUsageAnalytics', true)
                ->where('capabilities.canReviewDigitalBorrowingRequests', true)
                ->where('canReviewDigitalRequests', true)
                ->where('digitalUsageAnalyticsUrl', '/staff/digital-borrowing')
                ->where('activeTab', 'requests'));

        // Librarian also gets request review queue + analytics.
        $librarian = User::factory()->librarian()->create();
        $this->actingAs($librarian)
            ->get($url)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/digital-usage-analytics')
                ->where('capabilities.canViewDigitalUsageAnalytics', true)
                ->where('capabilities.canReviewDigitalBorrowingRequests', true)
                ->where('canReviewDigitalRequests', true)
                ->where('digitalUsageAnalyticsUrl', '/staff/digital-borrowing')
                ->where('activeTab', 'requests')
                ->has('digitalRequests.data'));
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
        $bookSecondary = $this->createDigitalBook('Database Internals');
        $this->createDigitalBook('Discrete Mathematics');

        // Current 7d period views: 4 views across 2 unique users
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
            'book_id' => $bookSecondary->id,
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-14 03:00:00', 'UTC'),
        ]);

        // Previous equivalent 7d period: 2 views, 1 unique user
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

        // Digital borrowing requests in current period: 1 approved, 1 rejected -> 50% approval rate
        DigitalBorrowingRequest::query()->create([
            'user_id' => $studentA->id,
            'book_id' => $bookPopular->id,
            'status' => DigitalBorrowingRequestStatus::Approved,
            'requested_at' => Carbon::parse('2026-12-13 01:00:00', 'UTC'),
            'reviewed_by' => $admin->id,
            'reviewed_at' => Carbon::parse('2026-12-13 01:30:00', 'UTC'),
            'access_duration_days' => 3,
            'expires_at' => Carbon::parse('2026-12-16 01:30:00', 'UTC'),
        ]);
        DigitalBorrowingRequest::query()->create([
            'user_id' => $studentB->id,
            'book_id' => $bookSecondary->id,
            'status' => DigitalBorrowingRequestStatus::Rejected,
            'requested_at' => Carbon::parse('2026-12-13 04:00:00', 'UTC'),
            'reviewed_by' => $admin->id,
            'reviewed_at' => Carbon::parse('2026-12-13 04:30:00', 'UTC'),
        ]);

        $this->actingAs($admin)
            ->get(route('staff.digital-borrowing', ['tab' => 'analytics', 'range' => '7d']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/digital-usage-analytics')
                ->where('analytics.summary.totalViews.value', 4)
                ->where('analytics.summary.totalViews.previous', 2)
                ->where('analytics.summary.totalViews.changePercent', 100)
                ->where('analytics.summary.approvedDigitalBorrows.value', 1)
                ->where('analytics.summary.uniqueUsers.value', 2)
                ->where('analytics.summary.uniqueUsers.previous', 1)
                ->where('analytics.summary.mostAccessedBook.title', 'Operating Systems')
                ->where('analytics.summary.mostAccessedBook.count', 3)
                ->where('analytics.charts.requestDistribution.approved', 1)
                ->where('analytics.charts.requestDistribution.rejected', 1)
                ->where('analytics.charts.requestDistribution.total', 2)
                ->where('analytics.insights.approvalRate', 50)
                ->where('analytics.insights.totalDigitalBooks', 3)
                ->where('analytics.insights.engagedDigitalBooks', 2)
                ->where('analytics.insights.zeroEngagementCount', 1)
                ->where('analytics.insights.zeroEngagementBooks.0.title', 'Discrete Mathematics')
                ->where('analytics.activities.total', 4));
    }

    public function test_activity_table_supports_search_custom_dates_sorting_and_pagination(): void
    {
        $this->withoutVite();
        Storage::fake('local');
        $this->travelTo(Carbon::parse('2026-12-14 06:00:00', 'UTC'));

        $librarian = User::factory()->librarian()->create();
        $alice = User::factory()->create(['name' => 'Alice Reyes', 'student_id' => '2026-1001']);
        $bob = User::factory()->create(['name' => 'Bob Lim', 'student_id' => '2026-1002']);

        $alphaBook = $this->createDigitalBook('Alpha Networking');
        $zebraBook = $this->createDigitalBook('Zebra Compilers');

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
            'activity_type' => DigitalActivityType::View,
            'occurred_at' => Carbon::parse('2026-12-12 05:00:00', 'UTC'),
        ]);

        // Search by user student_id
        $this->actingAs($librarian)
            ->get(route('staff.digital-borrowing', [
                'range' => '30d',
                'search' => '2026-1002',
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('analytics.activities.total', 1)
                ->where('analytics.activities.data.0.user.name', 'Bob Lim'));

        // Sort by book_title ascending + pagination page 2
        $this->actingAs($librarian)
            ->get(route('staff.digital-borrowing', [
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
