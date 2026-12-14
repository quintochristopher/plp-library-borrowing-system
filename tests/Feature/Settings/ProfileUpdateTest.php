<?php

namespace Tests\Feature\Settings;

use App\Enums\ProfileUpdateRequestStatus;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProfileUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_page_is_displayed()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->get(route('profile.edit'));

        $response->assertOk();
    }

    public function test_profile_information_is_submitted_for_approval()
    {
        $user = User::factory()->create();
        $originalName = $user->name;
        $originalEmail = $user->email;

        $response = $this
            ->actingAs($user)
            ->patch(route('profile.update'), [
                'name' => 'Test User',
                'email' => 'test@example.com',
                'reason' => 'Correcting my account information.',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile.edit'));

        $this->assertSame($originalName, $user->refresh()->name);
        $this->assertSame($originalEmail, $user->email);
        $this->assertDatabaseHas('profile_update_requests', [
            'user_id' => $user->id,
            'requested_name' => 'Test User',
            'requested_email' => 'test@example.com',
            'current_name' => $originalName,
            'current_email' => $originalEmail,
            'reason' => 'Correcting my account information.',
            'status' => ProfileUpdateRequestStatus::Pending->value,
        ]);
    }

    public function test_profile_submission_must_include_a_change(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->from(route('profile.edit'))
            ->patch(route('profile.update'), [
                'name' => $user->name,
                'email' => $user->email,
            ])
            ->assertRedirect(route('profile.edit'))
            ->assertSessionHasErrors('profile');

        $this->assertDatabaseCount('profile_update_requests', 0);
    }

    public function test_profile_page_shows_the_pending_request_status(): void
    {
        $user = User::factory()->create();
        $user->profileUpdateRequests()->create([
            'requested_name' => 'Requested Name',
            'current_student_id' => $user->student_id,
            'current_name' => $user->name,
            'current_email' => $user->email,
        ]);

        $this->actingAs($user)
            ->get(route('profile.edit'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('profileRequest.status', 'pending')
                ->where('profileRequest.requested_name', 'Requested Name')
                ->where('profileRequest.is_pending', true));
    }

    public function test_a_user_cannot_submit_another_request_while_one_is_pending(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->patch(route('profile.update'), [
            'name' => 'First requested name',
            'email' => $user->email,
        ])->assertSessionHasNoErrors();

        $this->from(route('profile.edit'))
            ->patch(route('profile.update'), [
                'name' => 'Second requested name',
                'email' => $user->email,
            ])
            ->assertRedirect(route('profile.edit'))
            ->assertSessionHasErrors('profile');

        $this->assertDatabaseCount('profile_update_requests', 1);
    }

    public function test_profile_picture_can_be_saved_separately_from_profile_information()
    {
        Storage::fake('public');

        $user = User::factory()->create([
            'name' => 'Original Name',
            'email' => 'original@example.com',
        ]);

        $this
            ->actingAs($user)
            ->post(route('profile.avatar.update'), [
                'avatar' => UploadedFile::fake()->image('avatar.jpg'),
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile.edit'));

        $user->refresh();

        $this->assertSame('Original Name', $user->name);
        $this->assertSame('original@example.com', $user->email);
        $this->assertNotNull($user->avatar_path);
        $this->assertStringStartsWith('profile-avatars/'.$user->id.'/', $user->avatar_path);
        Storage::disk('public')->assertExists($user->avatar_path);
        $this->assertNotNull($user->avatar);
    }

    public function test_email_change_request_is_lowercase_and_old_email_remains_in_effect_until_approval()
    {
        $user = User::factory()->create();
        $originalEmail = $user->email;

        $this
            ->actingAs($user)
            ->patch(route('profile.update'), [
                'name' => 'Test User',
                'email' => 'Test@Example.com',
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame($originalEmail, $user->refresh()->email);
        $this->assertSame('test@example.com', $user->profileUpdateRequests()->pending()->sole()->requested_email);

        $this->post(route('logout'));

        $this->post(route('login.store'), [
            'email' => $originalEmail,
            'password' => 'password',
        ]);

        $this->assertAuthenticatedAs($user);
    }

    public function test_email_must_be_unique_regardless_of_case()
    {
        User::factory()->create(['email' => 'taken@example.com']);

        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->from(route('profile.edit'))
            ->patch(route('profile.update'), [
                'name' => 'Test User',
                'email' => 'Taken@Example.com',
            ]);

        $response
            ->assertSessionHasErrors('email')
            ->assertRedirect(route('profile.edit'));
    }

    public function test_email_address_is_not_changed_until_approval()
    {
        $user = User::factory()->unverified()->create();

        $response = $this
            ->actingAs($user)
            ->patch(route('profile.update'), [
                'name' => 'Test User',
                'email' => 'changed@example.com',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile.edit'));

        $this->assertNotSame('changed@example.com', $user->refresh()->email);
        $this->assertSame('changed@example.com', $user->profileUpdateRequests()->pending()->sole()->requested_email);
    }

    public function test_user_can_delete_their_account()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->delete(route('profile.destroy'), [
                'password' => 'password',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('home'));

        $this->assertGuest();
        $this->assertNull($user->fresh());
    }

    public function test_correct_password_must_be_provided_to_delete_account()
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->from(route('profile.edit'))
            ->delete(route('profile.destroy'), [
                'password' => 'wrong-password',
            ]);

        $response
            ->assertSessionHasErrors('password')
            ->assertRedirect(route('profile.edit'));

        $this->assertNotNull($user->fresh());
    }
}
