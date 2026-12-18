<?php

namespace App\Http\Controllers\Settings;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\ProfileUpdateRequestStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileAvatarUpdateRequest;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Services\AuditLogger;
use App\Services\ProfileUpdateRequestService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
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
    public function update(
        ProfileUpdateRequest $request,
        ProfileUpdateRequestService $profileUpdateRequests,
    ): RedirectResponse {
        $data = $request->validated();

        $profileUpdateRequests->submitRequest(
            $request->user(),
            $data['name'],
            $data['email'],
            $data['reason'] ?? null,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Profile change request submitted for approval.']);

        return to_route('profile.edit');
    }

    /**
     * Update only the user's profile picture.
     */
    public function updateAvatar(ProfileAvatarUpdateRequest $request, AuditLogger $auditLogger): RedirectResponse
    {
        $user = $request->user();
        $oldAvatarPath = $user->avatar_path;
        $uploadedAvatar = $request->file('avatar');
        $newAvatarPath = $uploadedAvatar->store('profile-avatars/'.$user->id, 'public');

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

        $auditLogger->record(
            action: 'profile.avatar_uploaded',
            category: AuditActionCategory::Upload,
            module: AuditModule::Profile,
            description: sprintf('%s updated their profile picture.', $user->name),
            actor: $user,
            subject: $user,
            subjectLabel: $user->email,
            metadata: [
                'original_name' => $uploadedAvatar->getClientOriginalName(),
                'file_size' => $uploadedAvatar->getSize(),
            ],
            request: $request,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile picture updated.')]);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request, AuditLogger $auditLogger): RedirectResponse
    {
        $user = $request->user();

        $auditLogger->record(
            action: 'profile.deleted',
            category: AuditActionCategory::Delete,
            module: AuditModule::Profile,
            description: sprintf('%s deleted their own account (%s).', $user->name, $user->email),
            actor: $user,
            subject: $user,
            subjectLabel: $user->email,
            request: $request,
        );

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
