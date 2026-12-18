<?php

namespace App\Services;

use App\Enums\AuditActionCategory;
use App\Enums\AuditModule;
use App\Enums\AuditStatus;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Throwable;

/**
 * Centralized service for recording append-only audit trail entries.
 *
 * Ensures:
 * - Actors are resolved from server-side authenticated User instances, never client input.
 * - Sensitive keys (passwords, tokens, 2FA secrets, credentials) are stripped before storage.
 * - Logging failures are reported rather than crashing user-facing requests.
 */
class AuditLogger
{
    /** @var list<string> */
    private const SENSITIVE_KEY_FRAGMENTS = [
        'password',
        'secret',
        'token',
        'recovery_code',
        'credential',
        'authorization',
        'cookie',
        'api_key',
        'private_key',
    ];

    /**
     * Record a single audit trail event.
     *
     * @param  array<string, mixed>|null  $oldValues
     * @param  array<string, mixed>|null  $newValues
     * @param  array<string, mixed>|null  $metadata
     */
    public function record(
        string $action,
        AuditActionCategory $category,
        AuditModule $module,
        string $description,
        ?User $actor = null,
        ?Model $subject = null,
        ?string $subjectType = null,
        string|int|null $subjectId = null,
        ?string $subjectLabel = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?array $metadata = null,
        AuditStatus $status = AuditStatus::Success,
        ?Request $request = null,
        ?string $actorNameOverride = null,
        ?string $actorEmailOverride = null,
        ?string $actorRoleOverride = null,
        bool $useAuthenticatedActor = true,
    ): ?AuditLog {
        try {
            $resolvedActor = $actor;
            if ($resolvedActor === null && $useAuthenticatedActor) {
                $authenticated = Auth::user();
                $resolvedActor = $authenticated instanceof User ? $authenticated : null;
            }

            $httpRequest = $request ?? (app()->bound('request') ? request() : null);
            $userAgent = $httpRequest instanceof Request ? $httpRequest->userAgent() : null;

            $resolvedSubjectType = $subjectType ?? ($subject !== null ? class_basename($subject) : null);
            $rawSubjectId = $subjectId ?? ($subject !== null ? $subject->getKey() : null);
            $resolvedSubjectId = is_int($rawSubjectId) || is_string($rawSubjectId)
                ? (string) $rawSubjectId
                : null;

            $sanitizedOld = $oldValues !== null ? $this->sanitizePayload($oldValues) : null;
            $sanitizedNew = $newValues !== null ? $this->sanitizePayload($newValues) : null;
            $sanitizedMetadata = $metadata !== null ? $this->sanitizePayload($metadata) : null;

            return AuditLog::query()->create([
                'user_id' => $resolvedActor?->id,
                'actor_name' => $actorNameOverride ?? $resolvedActor?->name,
                'actor_email' => $actorEmailOverride ?? $resolvedActor?->email,
                'actor_role' => $actorRoleOverride ?? $resolvedActor?->roleName()?->value,
                'action' => Str::limit($action, 100, ''),
                'action_category' => $category,
                'module' => $module,
                'subject_type' => $resolvedSubjectType !== null ? Str::limit($resolvedSubjectType, 100, '') : null,
                'subject_id' => $resolvedSubjectId !== null ? Str::limit($resolvedSubjectId, 64, '') : null,
                'subject_label' => $subjectLabel !== null ? Str::limit($subjectLabel, 255, '') : null,
                'description' => $description,
                'status' => $status,
                'old_values' => $sanitizedOld !== [] ? $sanitizedOld : null,
                'new_values' => $sanitizedNew !== [] ? $sanitizedNew : null,
                'metadata' => $sanitizedMetadata !== [] ? $sanitizedMetadata : null,
                'ip_address' => $httpRequest instanceof Request ? $httpRequest->ip() : null,
                'user_agent' => $userAgent !== null ? mb_substr($userAgent, 0, 512) : null,
                'occurred_at' => now(),
            ]);
        } catch (Throwable $exception) {
            report($exception);

            return null;
        }
    }

    /**
     * Compute a clean diff of changed keys between before and after attribute snapshots.
     *
     * @param  array<string, mixed>  $before
     * @param  array<string, mixed>  $after
     * @return array{old: array<string, mixed>, new: array<string, mixed>}
     */
    public function diffAttributes(array $before, array $after): array
    {
        $old = [];
        $new = [];
        $keys = array_unique([...array_keys($before), ...array_keys($after)]);

        foreach ($keys as $key) {
            $beforeValue = $before[$key] ?? null;
            $afterValue = $after[$key] ?? null;

            if (! $this->valuesAreEquivalent($beforeValue, $afterValue)) {
                $old[$key] = $beforeValue;
                $new[$key] = $afterValue;
            }
        }

        return [
            'old' => $this->sanitizePayload($old),
            'new' => $this->sanitizePayload($new),
        ];
    }

    private function valuesAreEquivalent(mixed $before, mixed $after): bool
    {
        if ($before === $after) {
            return true;
        }

        if ((is_int($before) && is_string($after)) || (is_string($before) && is_int($after))) {
            return (string) $before === (string) $after;
        }

        return false;
    }

    /**
     * Recursively remove sensitive keys from structured audit payloads.
     *
     * @param  array<mixed>  $payload
     * @return array<string, mixed>
     */
    private function sanitizePayload(array $payload): array
    {
        $clean = [];

        foreach ($payload as $key => $value) {
            $stringKey = (string) $key;

            if ($this->isSensitiveKey($stringKey)) {
                continue;
            }

            if (is_array($value)) {
                $clean[$stringKey] = $this->sanitizeNestedValue($value);
            } elseif (is_string($value) && mb_strlen($value) > 1000) {
                $clean[$stringKey] = mb_substr($value, 0, 1000).'…';
            } else {
                $clean[$stringKey] = $value;
            }
        }

        return $clean;
    }

    /**
     * @param  array<mixed>  $value
     * @return array<mixed>
     */
    private function sanitizeNestedValue(array $value): array
    {
        if (array_is_list($value)) {
            return array_map(
                fn (mixed $item): mixed => is_array($item) ? $this->sanitizeNestedValue($item) : $item,
                $value,
            );
        }

        return $this->sanitizePayload($value);
    }

    private function isSensitiveKey(string $key): bool
    {
        $normalized = mb_strtolower($key);

        foreach (self::SENSITIVE_KEY_FRAGMENTS as $fragment) {
            if (str_contains($normalized, $fragment)) {
                return true;
            }
        }

        return false;
    }
}
