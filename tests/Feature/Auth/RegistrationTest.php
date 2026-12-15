<?php

namespace Tests\Feature\Auth;

use App\Enums\AccountStatus;
use App\Http\Middleware\HandleInertiaRequests;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Features;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->skipUnlessFortifyHas(Features::registration());
    }

    public function test_registration_screen_can_be_rendered()
    {
        $response = $this->get(route('register'));

        $response->assertOk();
    }

    public function test_new_users_can_register()
    {
        Notification::fake();

        $response = $this->post(route('register.store'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'student_id' => '23-00789',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertGuest();
        $response->assertRedirect(route('register.pending'));

        $pendingUrl = route('register.pending');
        $version = app(HandleInertiaRequests::class)->version(Request::create($pendingUrl));
        $headers = ['X-Inertia' => 'true', 'X-Inertia-Version' => $version ?? ''];

        $this->get($pendingUrl, $headers)
            ->assertOk()
            ->assertJsonPath('component', 'auth/pending-approval');

        $borrower = User::query()->where('email', 'test@example.com')->firstOrFail();
        $this->assertSame(AccountStatus::Pending, $borrower->account_status);
        Notification::assertNothingSent();
        $this->assertFalse(Route::has('verification.notice'));
        $this->assertDatabaseHas('users', [
            'email' => 'test@example.com',
            'student_id' => '2300789',
        ]);
    }

    public function test_librarian_can_approve_registration_and_borrower_can_access_without_email_verification(): void
    {
        $librarian = User::factory()->librarian()->create();
        $borrower = User::factory()->pending()->unverified()->create();
        $index = route('librarian.borrowers.index');
        $version = app(HandleInertiaRequests::class)->version(Request::create($index));
        $headers = ['X-Inertia' => 'true', 'X-Inertia-Version' => $version ?? ''];

        $this->actingAs($librarian)->get($index, $headers)
            ->assertOk()
            ->assertJsonPath('component', 'admin/accounts/index')
            ->assertJsonPath('props.accounts.total', 1)
            ->assertJsonPath('props.accounts.data.0.id', $borrower->id);

        $this->from($index)->patch(route('librarian.borrowers.status', $borrower), ['status' => 'active'])
            ->assertRedirect($index)
            ->assertSessionHasNoErrors();

        $borrower->refresh();
        $this->assertSame(AccountStatus::Active, $borrower->account_status);
        $this->assertSame($librarian->id, $borrower->account_reviewed_by);
        $this->actingAs($borrower)->get(route('dashboard'))
            ->assertRedirect(route('student.dashboard'));
    }

    public function test_student_id_must_be_exactly_seven_digits(): void
    {
        foreach (['230012', '23001234', '23a0123', '23--00789'] as $index => $studentId) {
            $this->from(route('register'))->post(route('register.store'), [
                'name' => 'Test User',
                'email' => "test{$index}@example.com",
                'student_id' => $studentId,
                'password' => 'password',
                'password_confirmation' => 'password',
            ])->assertSessionHasErrors('student_id');

            $this->assertGuest();
        }
    }

    public function test_borrower_and_librarian_cannot_use_administrator_account_routes(): void
    {
        $borrower = User::factory()->create();
        $librarian = User::factory()->librarian()->create();
        $administrator = User::factory()->administrator()->create();

        $this->actingAs($borrower)->getJson(route('admin.accounts.index'))->assertForbidden();
        $this->actingAs($librarian)->getJson(route('admin.accounts.index'))->assertForbidden();
        $this->getJson(route('librarian.borrowers.show', $administrator))->assertNotFound();
        $this->patchJson(route('librarian.borrowers.status', $administrator), ['status' => 'inactive'])->assertNotFound();
    }

    public function test_administrator_can_edit_another_account_and_deactivate_it(): void
    {
        $administrator = User::factory()->administrator()->create();
        $borrower = User::factory()->create();
        $detail = route('admin.accounts.show', $borrower);

        $this->actingAs($administrator)->put(route('admin.accounts.update', $borrower), [
            'name' => 'Updated Borrower',
            'email' => 'updated@example.com',
            'role' => 'borrower',
        ])->assertRedirect(route('admin.accounts.index'))->assertSessionHasNoErrors();

        $this->from($detail)->patch(route('admin.accounts.status', $borrower), ['status' => 'inactive'])
            ->assertRedirect($detail)->assertSessionHasNoErrors();

        $borrower->refresh();
        $this->assertSame('Updated Borrower', $borrower->name);
        $this->assertSame('updated@example.com', $borrower->email);
        $this->assertSame(AccountStatus::Inactive, $borrower->account_status);
    }
}
