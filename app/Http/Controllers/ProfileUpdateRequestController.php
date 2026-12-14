<?php

namespace App\Http\Controllers;

use App\Enums\ProfileUpdateRequestStatus;
use App\Models\ProfileUpdateRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileUpdateRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $requests = ProfileUpdateRequest::query()
            ->pending()
            ->with('user.role')
            ->oldest()
            ->paginate(20)
            ->through(fn (ProfileUpdateRequest $profileRequest) => [
                'id' => $profileRequest->id,
                'user' => [
                    'name' => $profileRequest->user->name,
                    'email' => $profileRequest->user->email,
                    'student_id' => $profileRequest->user->student_id,
                    'role' => $profileRequest->user->roleName()?->value,
                ],
                'changes' => collect($profileRequest->changes())
                    ->map(fn (string $value, string $field) => [
                        'field' => match ($field) {
                            'student_id' => 'Student ID',
                            'name' => 'Name',
                            'email' => 'Email address',
                            default => $field,
                        },
                        'current' => $profileRequest->{'current_'.$field},
                        'requested' => $value,
                    ])->values(),
                'reason' => $profileRequest->reason,
                'created_at' => $profileRequest->created_at?->toISOString(),
                'canReview' => ! $request->user()->is($profileRequest->user),
                'reviewUrl' => route('admin.accounts.requests.review', $profileRequest, absolute: false),
            ]);

        return Inertia::render('admin/accounts/requests', [
            'requests' => $requests,
            'indexUrl' => route('admin.accounts.index', absolute: false),
            'requestsUrl' => route('admin.accounts.requests.index', absolute: false),
            'pendingCount' => ProfileUpdateRequest::query()->pending()->count(),
        ]);
    }

    public function review(Request $request, ProfileUpdateRequest $profileRequest): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:approved,rejected'],
            'rejection_reason' => ['nullable', 'required_if:status,rejected', 'string', 'max:255'],
        ]);

        DB::transaction(function () use ($request, $profileRequest, $data): void {
            $lockedRequest = ProfileUpdateRequest::query()->lockForUpdate()->findOrFail($profileRequest->id);

            if ($lockedRequest->status !== ProfileUpdateRequestStatus::Pending) {
                throw ValidationException::withMessages([
                    'status' => 'This profile change request has already been reviewed.',
                ]);
            }

            $user = User::query()->lockForUpdate()->findOrFail($lockedRequest->user_id);
            $reviewer = $request->user();

            if ($reviewer->is($user)) {
                throw ValidationException::withMessages([
                    'status' => 'You cannot review your own profile change request.',
                ]);
            }

            $status = ProfileUpdateRequestStatus::from($data['status']);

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
                    ? $data['rejection_reason']
                    : null,
            ]);
        });

        $message = $data['status'] === ProfileUpdateRequestStatus::Approved->value
            ? 'Profile change request approved.'
            : 'Profile change request rejected.';

        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('admin.accounts.requests.index');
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
