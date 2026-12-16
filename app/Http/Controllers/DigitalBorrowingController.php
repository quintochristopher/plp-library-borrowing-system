<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Models\DigitalBorrowingRequest;
use App\Services\DigitalBorrowingService;
use DomainException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class DigitalBorrowingController extends Controller
{
    public function submit(Request $request, Book $book, DigitalBorrowingService $service): RedirectResponse
    {
        try {
            $submitted = $service->submitRequest($request->user(), $book);
        } catch (DomainException $e) {
            throw ValidationException::withMessages(['digital_borrowing' => $e->getMessage()]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Digital borrowing request submitted. Library staff will review it shortly.',
            'action' => [
                'label' => 'View my requests',
                'href' => route('borrower.requests.index', ['tab' => 'digital'], absolute: false),
            ],
        ]);
        Inertia::flash('digitalRequestSubmittedId', $submitted->id);

        return back();
    }

    public function cancel(
        Request $request,
        DigitalBorrowingRequest $digitalBorrowingRequest,
        DigitalBorrowingService $service,
    ): RedirectResponse {
        abort_if($digitalBorrowingRequest->user_id !== $request->user()->id, 403);

        try {
            $service->cancelRequest($request->user(), $digitalBorrowingRequest);
        } catch (DomainException $e) {
            throw ValidationException::withMessages(['digital_borrowing' => $e->getMessage()]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Digital borrowing request cancelled.',
        ]);

        return back();
    }

    public function approve(
        Request $request,
        DigitalBorrowingRequest $digitalBorrowingRequest,
        DigitalBorrowingService $service,
    ): RedirectResponse {
        $data = $request->validate([
            'duration_days' => [
                'nullable',
                'integer',
                'regex:/\A[0-9]+\z/',
                'min:'.DigitalBorrowingService::MIN_DURATION_DAYS,
                'max:'.DigitalBorrowingService::MAX_DURATION_DAYS,
            ],
        ], ['duration_days.regex' => 'Use only digits in the access duration.']);

        $durationDays = (int) ($data['duration_days'] ?? DigitalBorrowingService::DEFAULT_DURATION_DAYS);

        try {
            $approved = $service->approveRequest($request->user(), $digitalBorrowingRequest, $durationDays);
        } catch (DomainException $e) {
            throw ValidationException::withMessages(['digital_borrowing' => $e->getMessage()]);
        }

        $unit = $approved->access_duration_days === 1 ? 'day' : 'days';
        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Digital borrowing request approved for {$approved->access_duration_days} {$unit}.",
        ]);

        return back();
    }

    public function reject(
        Request $request,
        DigitalBorrowingRequest $digitalBorrowingRequest,
        DigitalBorrowingService $service,
    ): RedirectResponse {
        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        try {
            $service->rejectRequest($request->user(), $digitalBorrowingRequest, $data['reason'] ?? null);
        } catch (DomainException $e) {
            throw ValidationException::withMessages(['digital_borrowing' => $e->getMessage()]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Digital borrowing request rejected.',
        ]);

        return back();
    }
}
