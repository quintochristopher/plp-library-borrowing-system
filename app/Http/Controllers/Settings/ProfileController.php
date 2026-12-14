<?php

namespace App\Http\Controllers\Settings;

use App\Enums\ProfileUpdateRequestStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileAvatarUpdateRequest;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        $profileRequest = $request->user()->profileUpdateRequests()->latest('id')->first();

        return Inertia::render('settings/profile', [
            'profileRequest' => $profileRequest === null ? null : [
                'status' => $profileRequest->status->value,
                'requested_name' => $profileRequest->requested_name,
                'requested_email' => $profileRequest->requested_email,
                'reason' => $profileRequest->reason,
                'rejection_reason' => $profileRequest->rejection_reason,
                'created_at' => $profileRequest->created_at?->toISOString(),
                'is_pending' => $profileRequest->status === ProfileUpdateRequestStatus::Pending,
            ],
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $user = $request->user();

        DB::transaction(function () use ($data, $user): void {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);

            if ($lockedUser->profileUpdateRequests()->pending()->exists()) {
                throw ValidationException::withMessages([
                    'profile' => 'You already have a profile change request awaiting review.',
                ]);
            }

            $requestedName = $data['name'] !== $lockedUser->name ? $data['name'] : null;
            $requestedEmail = $data['email'] !== $lockedUser->email ? $data['email'] : null;

            if ($requestedName === null && $requestedEmail === null) {
                throw ValidationException::withMessages([
                    'profile' => 'Enter at least one change to request approval.',
                ]);
            }

            $lockedUser->profileUpdateRequests()->create([
                'requested_name' => $requestedName,
                'requested_email' => $requestedEmail,
                'current_student_id' => $lockedUser->student_id,
                'current_name' => $lockedUser->name,
                'current_email' => $lockedUser->email,
                'reason' => $data['reason'] ?? null,
            ]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Profile change request submitted for approval.']);

        return to_route('profile.edit');
    }

    /**
     * Update only the user's profile picture.
     */
    public function updateAvatar(ProfileAvatarUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $oldAvatarPath = $user->avatar_path;
        $newAvatarPath = $request->file('avatar')->store('profile-avatars/'.$user->id, 'public');

        if ($newAvatarPath === false) {
            throw ValidationException::withMessages([
                'avatar' => 'Unable to save the uploaded image. Please try again.',
            ]);
        }

        $user->avatar_path = $newAvatarPath;
        $user->save();

        if ($oldAvatarPath !== null && $oldAvatarPath !== $newAvatarPath) {
            Storage::disk('public')->delete($oldAvatarPath);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile picture updated.')]);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
