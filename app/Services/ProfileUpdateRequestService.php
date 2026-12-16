<?php

namespace App\Services;

use App\Enums\ProfileUpdateRequestStatus;
use App\Models\ProfileUpdateRequest;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProfileUpdateRequestService
{
    public function submitRequest(User $user, string $name, string $email, ?string $reason = null): ProfileUpdateRequest
    {
        return DB::transaction(function () use ($user, $name, $email, $reason): ProfileUpdateRequest {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);

            if ($lockedUser->profileUpdateRequests()->pending()->exists()) {
                throw ValidationException::withMessages([
                    'profile' => 'You already have a profile change request awaiting review.',
                ]);
            }

            $requestedName = $name !== $lockedUser->name ? $name : null;
            $requestedEmail = $email !== $lockedUser->email ? $email : null;

            if ($requestedName === null && $requestedEmail === null) {
                throw ValidationException::withMessages([
                    'profile' => 'Enter at least one change to request approval.',
                ]);
            }

            return $lockedUser->profileUpdateRequests()->create([
                'requested_name' => $requestedName,
                'requested_email' => $requestedEmail,
                'current_student_id' => $lockedUser->student_id,
                'current_name' => $lockedUser->name,
                'current_email' => $lockedUser->email,
                'reason' => $reason,
            ]);
        }, attempts: 3);
    }

    public function reviewRequest(
        User $reviewer,
        ProfileUpdateRequest $profileRequest,
        ProfileUpdateRequestStatus $status,
        ?string $rejectionReason = null,
    ): ProfileUpdateRequest {
        return DB::transaction(function () use ($reviewer, $profileRequest, $status, $rejectionReason): ProfileUpdateRequest {
            $user = User::query()->lockForUpdate()->findOrFail($profileRequest->user_id);
            $lockedRequest = ProfileUpdateRequest::query()->lockForUpdate()->findOrFail($profileRequest->id);

            if ($lockedRequest->status !== ProfileUpdateRequestStatus::Pending) {
                throw ValidationException::withMessages([
                    'status' => 'This profile change request has already been reviewed.',
                ]);
            }

            if ($reviewer->is($user)) {
                throw ValidationException::withMessages([
                    'status' => 'You cannot review your own profile change request.',
                ]);
            }

            if ($status === ProfileUpdateRequestStatus::Approved) {
                $this->ensureRequestIsCurrent($lockedRequest, $user);
                $changes = $lockedRequest->changes();

                if (isset($changes['email']) && User::query()
                    ->whereRaw('LOWER(email) = ?', [mb_strtolower($changes['email'])])
                    ->whereKeyNot($user->id)
                    ->exists()) {
                    throw ValidationException::withMessages([
                        'status' => 'The requested email address is now in use. Reject this request and ask the user to submit a new one.',
                    ]);
                }

                $user->fill($changes)->save();
            }

            $lockedRequest->update([
                'status' => $status,
                'reviewed_by' => $reviewer->id,
                'reviewed_at' => now(),
                'rejection_reason' => $status === ProfileUpdateRequestStatus::Rejected
                    ? $rejectionReason
                    : null,
            ]);

            return $lockedRequest;
        }, attempts: 3);
    }

    private function ensureRequestIsCurrent(ProfileUpdateRequest $profileRequest, User $user): void
    {
        $currentValues = [
            'student_id' => $user->student_id,
            'name' => $user->name,
            'email' => $user->email,
        ];

        foreach (array_keys($profileRequest->changes()) as $field) {
            if ($currentValues[$field] !== $profileRequest->{'current_'.$field}) {
                throw ValidationException::withMessages([
                    'status' => 'The account has changed since this request was submitted. Reject this request and ask the user to submit a new one.',
                ]);
            }
        }
    }
}
