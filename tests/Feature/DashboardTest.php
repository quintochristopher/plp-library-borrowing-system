<?php

namespace Tests\Feature;

use App\Enums\AccountStatus;
use App\Enums\BookCondition;
use App\Enums\BorrowingRequestStatus;
use App\Enums\BorrowingTransactionStatus;
use App\Enums\College;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\User;
use App\Services\BorrowingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('student.dashboard'));
    }

    public function test_student_cannot_visit_the_staff_dashboard()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->get(route('staff.dashboard'))->assertForbidden();
    }

    public function test_new_arrivals_follow_catalog_college_access_before_limiting_results(): void
    {
        $this->withoutVite();
        $this->freezeSecond();

        $createBook = fn (string $title, array $attributes = []) => Book::query()->create([
            'title' => $title,
            'author' => 'Test Author',
            ...$attributes,
        ])->id;

        $createBook('Older CCS title', ['allowed_colleges' => [College::CCS->value]]);
        $open = $createBook('Open with no restrictions');
        $openWithEmptyList = $createBook('Open with empty allow list', ['allowed_colleges' => []]);
        $ccs = $createBook('CCS only', ['allowed_colleges' => [College::CCS->value]]);
        $shared = $createBook('Shared by CCS and CBA', ['allowed_colleges' => [College::CCS->value, College::CBA->value]]);
        $newestCcs = $createBook('Newest CCS title', ['allowed_colleges' => [College::CCS->value]]);
        $cba = $createBook('CBA only', ['allowed_colleges' => [College::CBA->value]]);
        $createBook('Confidential title', ['is_confidential' => true]);
        $createBook('Archived title', ['archived_at' => now()]);

        foreach ([
            [College::CCS, [$newestCcs, $shared, $ccs, $openWithEmptyList, $open]],
            [College::CBA, [$cba, $shared, $openWithEmptyList, $open]],
            [null, [$openWithEmptyList, $open]],
        ] as [$college, $expected]) {
            $borrower = User::factory()->create(['college' => $college]);
            $this->actingAs($borrower)->get(route('student.dashboard'))
                ->assertInertia(fn (Assert $page) => $page
                    ->where('dashboardData.newArrivals', fn ($items) => collect($items)->pluck('id')->all() === $expected));
        }
    }

    public function test_administrator_and_librarian_share_the_staff_dashboard()
    {
        $this->withoutVite();

        $administrator = User::factory()->administrator()->create();
        $librarian = User::factory()->librarian()->create();
        $book = Book::query()->create(['title' => 'Library Operations', 'author' => 'Test Author']);
        $book->physicalCopies()->createMany([
            ['accession_number' => 'STAFF-1'],
            ['accession_number' => 'STAFF-2'],
            ['accession_number' => 'STAFF-3'],
        ]);

        $borrowing = app(BorrowingService::class);
        $releasedRequest = $borrowing->submitRequest(User::factory()->create(), $book);
        $borrowing->approveRequest($releasedRequest, $librarian);
        $borrowing->releaseBook($releasedRequest, $librarian);
        $this->travel(8)->days();
        $approvedRequest = $borrowing->submitRequest(User::factory()->create(), $book);
        $borrowing->approveRequest($approvedRequest, $librarian);
        $borrowing->submitRequest(User::factory()->create(), $book);

        $overdueUrl = '/librarian/circulation?tab=return&timing=overdue';

        foreach ([$administrator, $librarian] as $staff) {
            $this->actingAs($staff)->get(route('dashboard'))->assertRedirect(route('staff.dashboard'));
            $this->get(route('staff.dashboard'))->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
                ->component('staff/dashboard')
                ->where('dashboardData.summary.pending_requests', 1)
                ->where('dashboardData.summary.approved_unreleased', 1)
                ->where('dashboardData.summary.active_loans', 1)
                ->where('dashboardData.summary.overdue_loans', 1)
                ->where('dashboardData.inventory.total', 3)
                ->where('dashboardData.inventory.borrowed', 1)
                ->where('dashboardData.links.requests', '/librarian/requests')
                ->where('dashboardData.links.circulation', '/librarian/circulation')
                ->where('dashboardData.links.activeLoans', '/librarian/circulation?tab=return')
                ->where('dashboardData.links.overdue', $overdueUrl));
            $this->get(route('librarian.overdue.index'))->assertRedirect($overdueUrl);
            $this->get($overdueUrl)->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
                ->component('librarian/circulation/index')
                ->where('tab', 'return')
                ->where('timing', 'overdue')
                ->where('activeTransactions.0.transaction_status', 'overdue'));
        }
    }

    public function test_admin_dashboard_ranks_up_to_seven_catalog_books_by_recent_checkouts(): void
    {
        $this->withoutVite();
        $this->freezeSecond();
        $admin = User::factory()->administrator()->create();
        $borrower = User::factory()->create();
        $books = collect(['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'Older', 'Archived'])
            ->mapWithKeys(fn (string $title) => [$title => Book::query()->create([
                'title' => $title,
                'author' => 'Test Author',
                'archived_at' => $title === 'Archived' ? now() : null,
            ])]);

        $this->actingAs($admin)->get(route('staff.dashboard'))->assertInertia(fn (Assert $page) => $page
            ->has('dashboardData.admin.mostBorrowed', 0));

        $checkout = function (Book $book, int $daysAgo, bool $returned = false) use ($borrower): void {
            $copy = $book->physicalCopies()->create([
                'accession_number' => fake()->unique()->uuid(),
                'status' => $returned ? CopyStatus::Available : CopyStatus::Borrowed,
            ]);
            $releasedAt = now()->subDays($daysAgo);
            $request = BorrowingRequest::query()->create([
                'user_id' => $borrower->id,
                'book_id' => $book->id,
                'physical_book_copy_id' => $copy->id,
                'status' => BorrowingRequestStatus::Released,
                'requested_at' => $releasedAt,
            ]);
            BorrowingTransaction::query()->create([
                'borrowing_request_id' => $request->id,
                'physical_book_copy_id' => $copy->id,
                'released_at' => $releasedAt,
                'due_at' => $releasedAt->copy()->addWeek(),
                'returned_at' => $returned ? $releasedAt->copy()->addDay() : null,
                'status' => $returned ? BorrowingTransactionStatus::Returned : BorrowingTransactionStatus::Borrowed,
            ]);
        };

        $checkout($books['Delta'], 30, true);
        $checkout($books['Delta'], 1);
        $checkout($books['Delta'], 31);
        $checkout($books['Echo'], 1);
        $checkout($books['Foxtrot'], 1);
        $checkout($books['Hotel'], 1);
        $checkout($books['Golf'], 1);
        $checkout($books['Charlie'], 1);
        $checkout($books['Bravo'], 1);
        $checkout($books['Alpha'], 1);
        $checkout($books['Older'], 31);
        $checkout($books['Archived'], 1);
        BorrowingRequest::query()->create([
            'user_id' => $borrower->id,
            'book_id' => $books['Echo']->id,
            'status' => BorrowingRequestStatus::Pending,
            'requested_at' => now(),
        ]);

        $this->get(route('staff.dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
            ->has('dashboardData.admin.mostBorrowed', 7)
            ->where('dashboardData.admin.mostBorrowed.0.title', 'Delta')
            ->where('dashboardData.admin.mostBorrowed.0.checkoutCount', 2)
            ->missing('dashboardData.admin.mostBorrowed.0.href')
            ->where('dashboardData.admin.mostBorrowed.1.title', 'Alpha')
            ->where('dashboardData.admin.mostBorrowed.2.title', 'Bravo')
            ->where('dashboardData.admin.mostBorrowed.3.title', 'Charlie')
            ->where('dashboardData.admin.mostBorrowed.4.title', 'Echo')
            ->where('dashboardData.admin.mostBorrowed.5.title', 'Foxtrot')
            ->where('dashboardData.admin.mostBorrowed.6.title', 'Golf'));

        $this->actingAs(User::factory()->librarian()->create())->get(route('staff.dashboard'))
            ->assertInertia(fn (Assert $page) => $page->missing('dashboardData.admin'));
    }

    public function test_admin_analytics_use_philippine_dates_completed_loans_and_current_copy_health(): void
    {
        $this->withoutVite();
        $this->travelTo(Carbon::parse('2026-12-10 04:00:00', 'UTC'));
        $book = Book::query()->create(['title' => 'Borrowed Title', 'author' => 'Test Author']);
        $unborrowed = Book::query()->create(['title' => 'Unused Title', 'author' => 'Test Author']);
        $flaggedCopy = $unborrowed->physicalCopies()->create(['accession_number' => 'HEALTH-4']);
        $borrower = User::factory()->create();
        $librarian = User::factory()->librarian()->create();

        $this->actingAs($librarian)->patch(route('librarian.books.copies.update', [$unborrowed, $flaggedCopy]), [
            'accession_number' => $flaggedCopy->accession_number,
            'repair_flagged' => true,
        ])->assertRedirect(route('librarian.books.copies.index', $unborrowed));
        $this->assertTrue($flaggedCopy->refresh()->repair_flagged);

        foreach ([
            ['2026-11-30 16:30:00', '2026-12-01 16:30:00', BookCondition::Damaged],
            ['2026-12-08 01:00:00', '2026-12-10 01:00:00', BookCondition::Lost],
            ['2026-11-30 15:00:00', null, null],
        ] as $index => [$releasedAt, $returnedAt, $condition]) {
            $copy = $book->physicalCopies()->create([
                'accession_number' => 'HEALTH-'.$index,
                'status' => $condition?->toCopyStatus() ?? CopyStatus::Borrowed,
            ]);
            $request = BorrowingRequest::query()->create([
                'user_id' => $borrower->id,
                'book_id' => $book->id,
                'physical_book_copy_id' => $copy->id,
                'status' => BorrowingRequestStatus::Released,
                'requested_at' => $releasedAt,
            ]);
            BorrowingTransaction::query()->create([
                'borrowing_request_id' => $request->id,
                'physical_book_copy_id' => $copy->id,
                'released_at' => $releasedAt,
                'due_at' => Carbon::parse($releasedAt, 'UTC')->addDay(),
                'returned_at' => $returnedAt,
                'return_condition' => $condition,
                'status' => $returnedAt === null ? BorrowingTransactionStatus::Borrowed : BorrowingTransactionStatus::Returned,
            ]);
        }

        $this->actingAs(User::factory()->administrator()->create())
            ->get(route('staff.dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
            ->has('dashboardData.admin.trends.volume.daily', 30)
            ->where('dashboardData.admin.trends.volume.daily.20', ['date' => '2026-12-01', 'count' => 1])
            ->where('dashboardData.admin.trends.volume.weekly.11.count', 1)
            ->where('dashboardData.admin.trends.volume.monthly.11.count', 2)
            ->where('dashboardData.admin.trends.hours.0.23', 1)
            ->where('dashboardData.admin.trends.hours.1.0', 1)
            ->where('dashboardData.admin.trends.averageDays', 1.5)
            ->where('dashboardData.admin.trends.returns.10.onTime', 1)
            ->where('dashboardData.admin.trends.returns.11.late', 1)
            ->where('dashboardData.admin.inventoryHealth.activeTitles', 2)
            ->where('dashboardData.admin.inventoryHealth.repairFlagged', 1)
            ->where('dashboardData.admin.inventoryHealth.lostThisMonth', 1)
            ->where('dashboardData.admin.inventoryHealth.damagedThisMonth', 1)
            ->where('dashboardData.admin.inventoryHealth.neverBorrowedCount', 1)
            ->where('dashboardData.admin.inventoryHealth.neverBorrowed.0.title', 'Unused Title')
            ->where('dashboardData.admin.inventoryHealth.lowStock.0.availableCopies', 0)
            ->where('dashboardData.admin.inventoryHealth.lowStock.0.checkoutCount', 3));
    }

    public function test_staff_cannot_visit_the_student_dashboard()
    {
        $librarian = User::factory()->librarian()->create();
        $this->actingAs($librarian);

        $this->get(route('student.dashboard'))->assertForbidden();
    }

    public function test_student_dashboard_displays_scoped_database_metrics_and_lists(): void
    {
        $student = User::factory()->create();
        $otherStudent = User::factory()->create();

        $borrowedBook = Book::query()->create(['title' => 'Data Structures and Algorithms', 'author' => 'A. Author']);
        $borrowedCopy = $borrowedBook->physicalCopies()->create([
            'accession_number' => 'PLP-0010',
            'status' => CopyStatus::Borrowed,
        ]);

        $pickupBook = Book::query()->create(['title' => 'Philippine History', 'author' => 'B. Author']);
        $pickupCopy = $pickupBook->physicalCopies()->create([
            'accession_number' => 'PLP-0042',
            'status' => CopyStatus::Reserved,
        ]);

        $pendingBook = Book::query()->create(['title' => 'Operating Systems', 'author' => 'C. Author']);

        // Student's active loan
        $releasedRequest = BorrowingRequest::query()->create([
            'user_id' => $student->id,
            'book_id' => $borrowedBook->id,
            'physical_book_copy_id' => $borrowedCopy->id,
            'status' => BorrowingRequestStatus::Released,
            'requested_at' => now()->subDays(3),
        ]);
        BorrowingTransaction::query()->create([
            'borrowing_request_id' => $releasedRequest->id,
            'physical_book_copy_id' => $borrowedCopy->id,
            'released_at' => now()->subDays(2),
            'due_at' => now()->addDays(5),
            'status' => BorrowingTransactionStatus::Borrowed,
        ]);

        // Student's ready-for-pickup request
        BorrowingRequest::query()->create([
            'user_id' => $student->id,
            'book_id' => $pickupBook->id,
            'physical_book_copy_id' => $pickupCopy->id,
            'status' => BorrowingRequestStatus::Approved,
            'requested_at' => now()->subDay(),
            'reviewed_at' => now(),
            'pickup_deadline' => now()->addDays(2)->toDateString(),
        ]);

        // Student's pending request
        BorrowingRequest::query()->create([
            'user_id' => $student->id,
            'book_id' => $pendingBook->id,
            'status' => BorrowingRequestStatus::Pending,
            'requested_at' => now(),
        ]);

        // Another student's pending request (must not be counted)
        BorrowingRequest::query()->create([
            'user_id' => $otherStudent->id,
            'book_id' => $pendingBook->id,
            'status' => BorrowingRequestStatus::Pending,
            'requested_at' => now(),
        ]);

        $this->actingAs($student)
            ->get(route('student.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('student/dashboard')
                ->where('dashboardData.variant', 'borrower')
                ->where('dashboardData.summary.active_loans', 1)
                ->where('dashboardData.summary.overdue_loans', 0)
                ->where('dashboardData.summary.pending_requests', 1)
                ->where('dashboardData.summary.approved_unreleased', 1)
                ->has('dashboardData.dueLoans', 1)
                ->where('dashboardData.dueLoans.0.book.title', 'Data Structures and Algorithms')
                ->where('dashboardData.dueLoans.0.copy.accession_number', 'PLP-0010')
                ->where('dashboardData.dueLoans.0.borrow_date', now()->subDays(2)->toDateString())
                ->has('dashboardData.readyForPickup', 1)
                ->where('dashboardData.readyForPickup.0.book.title', 'Philippine History')
                ->where('dashboardData.readyForPickup.0.copy.accession_number', 'PLP-0042')
            );
    }

    public function test_borrower_notifications_show_only_current_updates_for_the_signed_in_borrower(): void
    {
        $this->freezeTime();
        $borrower = User::factory()->create();
        $otherBorrower = User::factory()->create();
        $url = route('borrower.notifications.index');

        $this->getJson($url)->assertUnauthorized();
        $this->actingAs(User::factory()->administrator()->create())->getJson($url)->assertForbidden();
        $this->actingAs(User::factory()->librarian()->create())->getJson($url)->assertForbidden();
        $this->actingAs($otherBorrower)->getJson($url)
            ->assertOk()
            ->assertJsonPath('overdueLoans.items', [])
            ->assertJsonPath('upcomingLoans.items', [])
            ->assertJsonPath('events', [])
            ->assertJsonPath('requests', [])
            ->assertJsonPath('activity', ['reviewed' => null, 'released' => null, 'overdue' => null]);

        $createLoan = function (User $owner, string $title, int $dueInDays, bool $returned = false): BorrowingTransaction {
            $book = Book::query()->create(['title' => $title, 'author' => 'Author']);
            $copy = $book->physicalCopies()->create(['accession_number' => 'BELL-'.$book->id]);
            $request = $owner->borrowingRequests()->create([
                'book_id' => $book->id,
                'physical_book_copy_id' => $copy->id,
                'status' => BorrowingRequestStatus::Released,
                'requested_at' => now()->subDays(9),
                'updated_at' => now()->subDays(8),
            ]);

            return BorrowingTransaction::query()->create([
                'borrowing_request_id' => $request->id,
                'physical_book_copy_id' => $copy->id,
                'released_at' => now()->subDays(8),
                'due_at' => now()->addDays($dueInDays),
                'status' => $returned ? BorrowingTransactionStatus::Returned : BorrowingTransactionStatus::Borrowed,
                'returned_at' => $returned ? now()->subDay() : null,
            ]);
        };

        $due = $createLoan($borrower, 'Due tomorrow', 1);
        $createLoan($borrower, 'Due later', 3);
        $createLoan($borrower, 'Third upcoming loan', 4);
        $fourth = $createLoan($borrower, 'Fourth upcoming loan', 5);
        $overdue = $createLoan($borrower, 'Overdue book', -3);
        $returned = $createLoan($borrower, 'Already returned', 1, returned: true);
        $createLoan($otherBorrower, 'Private loan', -4);

        $pickupBook = Book::query()->create(['title' => 'Pickup book', 'author' => 'Author']);
        $pickup = $borrower->borrowingRequests()->create([
            'book_id' => $pickupBook->id,
            'status' => BorrowingRequestStatus::Pending,
            'requested_at' => now()->subDay(),
        ]);
        $deadline = now()->addDays(2)->toDateString();

        $this->actingAs($borrower)->getJson($url)
            ->assertOk()
            ->assertJsonPath('requests.0.status', 'pending')
            ->assertJsonPath('activity.reviewed', null);
        $pickup->update([
            'status' => BorrowingRequestStatus::Approved,
            'pickup_deadline' => $deadline,
            'reviewed_at' => now(),
        ]);

        $response = $this->getJson($url)
            ->assertOk()
            ->assertJsonCount(1, 'overdueLoans.items')
            ->assertJsonPath('overdueLoans.items.0.id', $overdue->id)
            ->assertJsonPath('overdueLoans.items.0.overdueDays', 3)
            ->assertJsonPath('overdueLoans.href', '/borrower/history?status=overdue')
            ->assertJsonCount(3, 'upcomingLoans.items')
            ->assertJsonPath('upcomingLoans.items.0.id', $due->id)
            ->assertJsonPath('upcomingLoans.items.0.dueDate', $due->due_at->toDateString())
            ->assertJsonPath('upcomingLoans.href', '/borrower/history?status=borrowed')
            ->assertJsonCount(3, 'requests')
            ->assertJsonPath('requests.0.id', $pickup->id)
            ->assertJsonPath('requests.0.status', 'approved')
            ->assertJsonPath('requests.0.pickupDeadline', $deadline)
            ->assertJsonPath('requests.0.href', '/borrower/requests?status=approved')
            ->assertJsonPath('requestsUrl', '/borrower/requests')
            ->assertJsonPath('activity.reviewed', ['timestamp' => $pickup->reviewed_at->getTimestamp(), 'id' => $pickup->id])
            ->assertJsonPath('activity.released', ['timestamp' => $returned->released_at->getTimestamp(), 'id' => $returned->id])
            ->assertJsonPath('activity.overdue', ['timestamp' => $overdue->due_at->getTimestamp(), 'id' => $overdue->id])
            ->assertJsonCount(2, 'events')
            ->assertJsonPath('events.0.key', 'physical_due_soon:'.$due->id)
            ->assertJsonPath('events.0.deadline', $due->due_at->toISOString())
            ->assertJsonPath('events.0.href', '/borrower/history?status=borrowed')
            ->assertJsonPath('events.1.key', 'physical_returned:'.$returned->id)
            ->assertJsonMissing(['title' => 'Private loan'])
            ->assertJsonMissingPath('overdueLoans.items.0.borrower');
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));

        $this->travel(2)->days();
        $returnUrl = route('librarian.transactions.return', $overdue);
        $returnEvent = 'physical_returned:'.$overdue->id;
        $this->actingAs(User::factory()->librarian()->create())
            ->postJson($returnUrl, ['book_condition' => 'invalid'])->assertUnprocessable();
        $this->actingAs($borrower)->getJson($url)
            ->assertJsonMissing(['key' => $returnEvent]);

        $this->actingAs(User::factory()->librarian()->create())
            ->post($returnUrl, ['book_condition' => 'good'])->assertSessionHasNoErrors();
        $this->actingAs($otherBorrower)->getJson($url)
            ->assertJsonMissing(['key' => $returnEvent]);

        $response = $this->actingAs($borrower)->getJson($url)
            ->assertOk()
            ->assertJsonCount(1, 'overdueLoans.items')
            ->assertJsonPath('overdueLoans.items.0.id', $due->id)
            ->assertJsonCount(3, 'upcomingLoans.items')
            ->assertJsonMissing(['key' => 'physical_due_soon:'.$due->id])
            ->assertJsonPath('activity.overdue.id', $due->id);
        $returnAlerts = collect($response->json('events'))->where('key', $returnEvent);
        $this->assertSame([
            'key' => $returnEvent,
            'kind' => 'physical_returned',
            'title' => 'Overdue book',
            'timestamp' => $overdue->fresh()->returned_at->getTimestamp(),
            'deadline' => null,
            'href' => '/borrower/history?status=returned',
        ], $returnAlerts->sole());

        $timeline = route('borrower.notifications.history');
        $this->getJson($timeline)->assertOk()
            ->assertJsonFragment(['key' => $returnEvent])
            ->assertJsonFragment(['kind' => 'physical_released'])
            ->assertJsonFragment(['kind' => 'physical_approved'])
            ->assertJsonFragment(['kind' => 'physical_submitted'])
            ->assertJsonMissing(['title' => 'Private loan']);
        $this->actingAs($otherBorrower)->getJson($timeline)->assertOk()
            ->assertJsonMissing(['key' => $returnEvent]);
        $this->actingAs(User::factory()->administrator()->create())->getJson($timeline)->assertForbidden();
        $this->actingAs($borrower);

        $this->travel(4)->days();
        $this->getJson($url)
            ->assertOk()
            ->assertJsonCount(3, 'overdueLoans.items')
            ->assertJsonMissing(['title' => 'Fourth upcoming loan'])
            ->assertJsonPath('activity.overdue.id', $fourth->id);
    }

    public function test_full_notifications_paginates_recent_borrower_activity(): void
    {
        $this->freezeSecond();
        $borrower = User::factory()->create();
        for ($number = 1; $number <= 22; $number++) {
            $book = Book::query()->create(['title' => "Timeline book {$number}", 'author' => 'Author']);
            $borrower->borrowingRequests()->create([
                'book_id' => $book->id,
                'status' => BorrowingRequestStatus::Pending,
                'requested_at' => $number === 22 ? now()->subDays(31) : now()->subHours($number),
            ]);
        }

        $this->actingAs($borrower)->getJson(route('borrower.notifications.history'))
            ->assertOk()
            ->assertJsonCount(20, 'notifications.data')
            ->assertJsonPath('notifications.total', 21)
            ->assertJsonPath('notifications.data.0.title', 'Timeline book 1');
        $this->getJson(route('borrower.notifications.history', ['page' => 2]))
            ->assertOk()
            ->assertJsonCount(1, 'notifications.data')
            ->assertJsonPath('notifications.data.0.title', 'Timeline book 21');
    }

    #[DataProvider('protectedPageCases')]
    public function test_nonactive_accounts_are_signed_out_on_protected_pages(string $route, AccountStatus $status): void
    {
        $user = User::factory()->create(['account_status' => $status]);

        $this->actingAs($user)->get(route($route))
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors([
                'email' => __('auth.failed'),
            ]);

        $this->assertGuest();
    }

    public static function protectedPageCases(): iterable
    {
        foreach (['dashboard', 'profile.edit', 'security.edit', 'appearance.edit'] as $route) {
            foreach ([AccountStatus::Pending, AccountStatus::Rejected, AccountStatus::Inactive] as $status) {
                yield "{$route} {$status->value}" => [$route, $status];
            }
        }
    }
}
