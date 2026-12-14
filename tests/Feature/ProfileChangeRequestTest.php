<?php

namespace Tests\Feature;

use App\Enums\ProfileUpdateRequestStatus;
use App\Models\ProfileUpdateRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProfileChangeRequestTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_accounts_has_a_separate_pending_data_change_requests_tab(): void
    {
        $admin = User::factory()->administrator()->create();
        $user = User::factory()->create();
        $profileRequest = $this->createRequest($user);

        $this->actingAs($admin)
            ->get(route('admin.accounts.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('pendingRequestCount', 1)
                ->where('requestsUrl', route('admin.accounts.requests.index', absolute: false)));

        $this->get(route('admin.accounts.requests.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/accounts/requests')
                ->where('pendingCount', 1)
                ->where('requests.data.0.id', $profileRequest->id)
                ->where('requests.data.0.changes.0.requested', 'Updated Name'));
    }

    public function test_another_admin_can_approve_a_profile_change_request(): void
    {
        $admin = User::factory()->administrator()->create();
        $user = User::factory()->create();
        $profileRequest = $this->createRequest($user);

        $this->actingAs($admin)
            ->patch(route('admin.accounts.requests.review', $profileRequest), [
                'status' => 'approved',
            ])
            ->assertRedirect(route('admin.accounts.requests.index'))
            ->assertSessionHasNoErrors();

        $this->assertSame('Updated Name', $user->refresh()->name);
        $this->assertSame('updated@example.com', $user->email);
        $this->assertDatabaseHas('profile_update_requests', [
            'id' => $profileRequest->id,
            'status' => ProfileUpdateRequestStatus::Approved->value,
            'reviewed_by' => $admin->id,
        ]);
    }

    public function test_admin_rejection_keeps_the_account_unchanged_and_records_a_reason(): void
    {
        $admin = User::factory()->administrator()->create();
        $user = User::factory()->create();
        $originalName = $user->name;
        $profileRequest = $this->createRequest($user);

        $this->actingAs($admin)
            ->patch(route('admin.accounts.requests.review', $profileRequest), [
                'status' => 'rejected',
                'rejection_reason' => 'Please provide supporting documentation.',
            ])
            ->assertRedirect(route('admin.accounts.requests.index'))
            ->assertSessionHasNoErrors();

        $this->assertSame($originalName, $user->refresh()->name);
        $this->assertDatabaseHas('profile_update_requests', [
            'id' => $profileRequest->id,
            'status' => ProfileUpdateRequestStatus::Rejected->value,
            'reviewed_by' => $admin->id,
            'rejection_reason' => 'Please provide supporting documentation.',
        ]);
    }

    public function test_only_another_administrator_can_review_a_request(): void
    {
        $admin = User::factory()->administrator()->create();
        $librarian = User::factory()->librarian()->create();
        $profileRequest = $this->createRequest($admin);

        $this->actingAs($librarian)
            ->get(route('admin.accounts.requests.index'))
            ->assertForbidden();

        $this->actingAs($librarian)
            ->patch(route('admin.accounts.requests.review', $profileRequest), [
                'status' => 'approved',
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->patch(route('admin.accounts.requests.review', $profileRequest), [
                'status' => 'approved',
            ])
            ->assertSessionHasErrors('status');

        $this->assertSame(ProfileUpdateRequestStatus::Pending, $profileRequest->refresh()->status);
    }

    public function test_stale_requests_cannot_overwrite_changes_already_made_to_an_account(): void
    {
        $admin = User::factory()->administrator()->create();
        $user = User::factory()->create();
        $profileRequest = $this->createRequest($user);
        $user->update(['name' => 'Changed by admin']);

        $this->actingAs($admin)
            ->patch(route('admin.accounts.requests.review', $profileRequest), [
                'status' => 'approved',
            ])
            ->assertSessionHasErrors('status');

        $this->assertSame('Changed by admin', $user->refresh()->name);
        $this->assertSame(ProfileUpdateRequestStatus::Pending, $profileRequest->refresh()->status);
    }

    public function test_email_conflicts_are_checked_again_when_approving(): void
    {
        $admin = User::factory()->administrator()->create();
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $profileRequest = $user->profileUpdateRequests()->create([
            'requested_email' => 'updated@example.com',
            'current_student_id' => $user->student_id,
            'current_name' => $user->name,
            'current_email' => $user->email,
        ]);
        $otherUser->update(['email' => 'updated@example.com']);

        $this->actingAs($admin)
            ->patch(route('admin.accounts.requests.review', $profileRequest), [
                'status' => 'approved',
            ])
            ->assertSessionHasErrors('status');

        $this->assertNotSame('updated@example.com', $user->refresh()->email);
    }

    private function createRequest(User $user): ProfileUpdateRequest
    {
        return $user->profileUpdateRequests()->create([
            'requested_name' => 'Updated Name',
            'requested_email' => 'updated@example.com',
            'current_student_id' => $user->student_id,
            'current_name' => $user->name,
            'current_email' => $user->email,
        ]);
    }
}
