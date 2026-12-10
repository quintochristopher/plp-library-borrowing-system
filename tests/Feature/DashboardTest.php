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
        $response->assertOk();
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
