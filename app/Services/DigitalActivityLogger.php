<?php

namespace App\Services;

use App\Enums\DigitalActivityType;
use App\Models\Book;
use App\Models\DigitalBookActivity;
use App\Models\DigitalBookFile;
use Illuminate\Http\Request;
use Throwable;

class DigitalActivityLogger
{
    private const VIEW_DEDUP_SECONDS = 10;

    private const DOWNLOAD_DEDUP_SECONDS = 3;

    /**
     * Record a digital book PDF view or download for the authenticated user.
     *
     * Never throws: logging failures must not block users from accessing digital resources.
     */
    public function record(
        Request $request,
        Book $book,
        DigitalBookFile $digitalFile,
        DigitalActivityType $type,
    ): void {
        $user = $request->user();

        if ($user === null) {
            return;
        }

        // Skip partial byte-range continuation requests made by PDF viewers or download managers.
        $rangeHeader = $request->headers->get('Range');
        if (is_string($rangeHeader) && $rangeHeader !== '' && ! preg_match('/^bytes=0-/i', trim($rangeHeader))) {
            return;
        }

        $dedupSeconds = $type === DigitalActivityType::View
            ? self::VIEW_DEDUP_SECONDS
            : self::DOWNLOAD_DEDUP_SECONDS;

        try {
            $now = now();
            $windowStart = $now->copy()->subSeconds($dedupSeconds);

            $recentlyLogged = DigitalBookActivity::query()
                ->where('user_id', $user->id)
                ->where('book_id', $book->id)
                ->where('activity_type', $type->value)
                ->where('occurred_at', '>=', $windowStart)
                ->exists();

            if ($recentlyLogged) {
                return;
            }

            $userAgent = $request->userAgent();

            DigitalBookActivity::query()->create([
                'user_id' => $user->id,
                'book_id' => $book->id,
                'digital_book_file_id' => $digitalFile->id,
                'activity_type' => $type,
                'occurred_at' => $now,
                'ip_address' => $request->ip(),
                'user_agent' => $userAgent !== null ? mb_substr($userAgent, 0, 512) : null,
            ]);
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}
