<?php

namespace App\Http\Controllers;

use App\Enums\ProfileUpdateRequestStatus;
use App\Models\ProfileUpdateRequest;
use App\Services\ProfileUpdateRequestService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

    public function review(
        Request $request,
        ProfileUpdateRequest $profileRequest,
        ProfileUpdateRequestService $profileUpdateRequests,
    ): RedirectResponse {
        $data = $request->validate([
            'status' => ['required', 'in:approved,rejected'],
            'rejection_reason' => ['nullable', 'required_if:status,rejected', 'string', 'max:255'],
        ]);

        $status = ProfileUpdateRequestStatus::from($data['status']);

        $profileUpdateRequests->reviewRequest(
            $request->user(),
            $profileRequest,
            $status,
            $data['rejection_reason'] ?? null,
        );

        $message = $status === ProfileUpdateRequestStatus::Approved
            ? 'Profile change request approved.'
            : 'Profile change request rejected.';

        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('admin.accounts.requests.index');
    }
}
