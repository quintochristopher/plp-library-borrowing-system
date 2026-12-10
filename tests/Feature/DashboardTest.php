<?php

namespace Tests\Feature;

use App\Enums\AccountStatus;
use App\Enums\BorrowingRequestStatus;
use App\Enums\BorrowingTransactionStatus;
use App\Enums\CopyStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\Book;
use App\Models\User;
use App\Services\BorrowingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Inertia\Testing\AssertableInertia;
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
                ->where('dashboardData.links.overdue', $overdueUrl));
            $this->get(route('librarian.overdue.index'))->assertRedirect($overdueUrl);
            $this->get($overdueUrl)->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
                ->component('librarian/circulation/index')
                ->where('tab', 'return')
                ->where('timing', 'overdue')
                ->where('activeTransactions.0.transaction_status', 'overdue'));
        }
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
                ->has('dashboardData.readyForPickup', 1)
                ->where('dashboardData.readyForPickup.0.book.title', 'Philippine History')
                ->where('dashboardData.readyForPickup.0.copy.accession_number', 'PLP-0042')
            );
    }

    #[DataProvider('protectedPageCases')]
    public function test_nonactive_accounts_are_signed_out_on_protected_pages(string $route, AccountStatus $status): void
    {
        $user = User::factory()->create(['account_status' => $status]);

        $this->actingAs($user)->get(route($route))
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors('email');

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
