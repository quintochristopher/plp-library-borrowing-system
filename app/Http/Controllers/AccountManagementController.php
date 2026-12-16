<?php

namespace App\Http\Controllers;

use App\Concerns\ProfileValidationRules;
use App\Enums\AccountStatus;
use App\Enums\RoleName;
use App\Models\ProfileUpdateRequest;
use App\Models\User;
use App\Services\AccountManagementService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AccountManagementController extends Controller
{
    use ProfileValidationRules;

    public function __construct(
        private readonly AccountManagementService $accountManagement,
    ) {}

    public function index(Request $request): Response
    {
        $actor = $request->user();
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'role' => ['nullable', Rule::in(['all', ...array_column(RoleName::cases(), 'value')])],
            'status' => ['nullable', Rule::in(['all', ...array_column(AccountStatus::cases(), 'value')])],
        ]);
        $role = RoleName::tryFrom($filters['role'] ?? '');
        $status = AccountStatus::tryFrom($filters['status'] ?? '');
        $search = trim($filters['search'] ?? '');
        $accounts = User::query()->with('role')
            ->when(! $actor->isAdmin(), fn (Builder $query) => $query->borrowers())
            ->when($role, fn (Builder $query) => $query->withRole($role))
            ->when($status, fn (Builder $query) => $query->withAccountStatus($status))
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $matches) => $matches
                ->whereLike('name', "%{$search}%")
                ->orWhereLike('email', "%{$search}%")
                ->orWhereLike('student_id', "%{$search}%")))
            ->latest('id')->paginate(20)->withQueryString()
            ->through(fn (User $account) => $this->accountProps($actor, $account));

        return Inertia::render('admin/accounts/index', [
            'accounts' => $accounts,
            'filters' => $filters,
            'indexUrl' => route($this->routePrefix($actor).'.index', absolute: false),
            'borrowersOnly' => ! $actor->isAdmin(),
            'requestsUrl' => $actor->isAdmin() ? route('admin.accounts.requests.index', absolute: false) : null,
            'pendingRequestCount' => $actor->isAdmin()
                ? ProfileUpdateRequest::query()->pending()->count()
                : 0,
        ]);
    }

    public function show(Request $request, User $account): Response
    {
        $actor = $request->user();
        abort_unless($actor->isAdmin() || $account->isBorrower(), 404);

        return Inertia::render('admin/accounts/show', [
            'account' => $this->accountProps($actor, $account),
            'indexUrl' => route($this->routePrefix($actor).'.index', absolute: false),
        ]);
    }

    public function edit(Request $request, User $account): Response
    {
        return Inertia::render('admin/accounts/edit', [
            'account' => $this->accountProps($request->user(), $account),
            'updateUrl' => route('admin.accounts.update', $account, absolute: false),
        ]);
    }

    public function update(Request $request, User $account): RedirectResponse
    {
        $actor = $request->user();
        $data = $request->validate([
            ...$this->profileRules($account->id),
            'role' => ['required', Rule::enum(RoleName::class)],
        ]);

        $this->accountManagement->updateAccount(
            $actor,
            $account,
            $data['name'],
            $data['email'],
            RoleName::from($data['role']),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Account updated.']);

        return to_route('admin.accounts.index');
    }

    public function updateStatus(Request $request, User $account): RedirectResponse
    {
        $actor = $request->user();
        $data = $request->validate([
            'status' => ['required', Rule::enum(AccountStatus::class)],
            'rejection_reason' => ['nullable', 'string', 'max:255'],
        ]);

        $this->accountManagement->updateStatus(
            $actor,
            $account,
            AccountStatus::from($data['status']),
            $data['rejection_reason'] ?? null,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Account status updated.']);

        return back();
    }

    private function routePrefix(User $actor): string
    {
        return $actor->isAdmin() ? 'admin.accounts' : 'librarian.borrowers';
    }

    private function accountProps(User $actor, User $account): array
    {
        $prefix = $this->routePrefix($actor);
        $statuses = $this->accountManagement->statusOptions($actor, $account);

        return [
            'id' => $account->id,
            'name' => $account->name,
            'email' => $account->email,
            'student_id' => $account->student_id,
            'role' => $account->roleName()?->value,
            'status' => $account->account_status->value,
            'created_at' => $account->created_at?->toISOString(),
            'updated_at' => $account->updated_at?->toISOString(),
            'rejection_reason' => $account->rejection_reason,
            'showUrl' => route($prefix.'.show', $account, absolute: false),
            'editUrl' => $actor->isAdmin() ? route('admin.accounts.edit', $account, absolute: false) : null,
            'updateUrl' => $actor->isAdmin() ? route('admin.accounts.update', $account, absolute: false) : null,
            'statusUrl' => $statuses === [] ? null : route($prefix.'.status', $account, absolute: false),
            'statusOptions' => $statuses,
            'canChangeRole' => $actor->isAdmin() && ! $actor->is($account) && $account->isActive(),
        ];
    }
}
