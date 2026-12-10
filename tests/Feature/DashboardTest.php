<?php

namespace Tests\Feature;

use App\Enums\AccountStatus;
use App\Models\Book;
use App\Models\User;
use App\Services\BorrowingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
