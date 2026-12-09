<?php

namespace Tests\Feature;

use App\Enums\AccountStatus;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
        $administrator = User::factory()->administrator()->create();
        $this->actingAs($administrator);
        $this->get(route('staff.dashboard'))->assertOk();

        $librarian = User::factory()->librarian()->create();
        $this->actingAs($librarian);
        $this->get(route('staff.dashboard'))->assertOk();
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
