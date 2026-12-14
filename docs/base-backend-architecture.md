# PLP Library Borrowing System (PLBS) — Base Backend Documentation

> **Framework:** Laravel 13 (`^13.17`) on PHP `^8.3`  
> **Auth & Frontend Bridge:** Laravel Fortify (`^1.37.2`) + Inertia.js (`^3.0`) + Laravel Wayfinder (`^0.1.14`)  
> **Database:** PostgreSQL 16 (production/dev) with SQLite `:memory:` compatibility (automated tests)  
> **Quality Tooling:** Pest 5, Larastan / PHPStan (Level 7), Laravel Pint (`laravel` preset)  
> **Related Docs:** [Revised Database Architecture](./plbs-revised-database-architecture.md) · [PostgreSQL Setup Guide](./postgresql-setup.md)

---

## 1. Architecture Overview

The PLBS base backend provides the foundational domain layer, authentication & RBAC pipeline, transactional borrowing/inventory services, database schema, and seed data that all feature controllers and Inertia pages build upon.

```mermaid
flowchart TD
    Client["Browser / Inertia React UI"] --> WebMW["Web Middleware Stack<br/>(HandleAppearance, HandleInertiaRequests, PreloadedAssets)"]
    WebMW --> RouteMW["Route Middleware<br/>(auth, active, role:..., verified)"]
    RouteMW --> Controllers["Controllers & Fortify Actions<br/>(Settings, Auth, Future Feature Controllers)"]
    Controllers --> Requests["Form Requests & Validation Concerns"]
    Controllers --> Services["Domain Services<br/>(BorrowingService, InventoryService)"]
    Services --> Models["Eloquent Models & Backed Enums<br/>(9 Models, 7 Enums)"]
    Controllers --> Models
    Models --> DB[("PostgreSQL 16 / SQLite")]
```

### Core Backend Directory Map

| Directory / File        | Responsibility                                                                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/Enums/`            | 7 PHP backed string enums enforcing type-safe roles, statuses, and book conditions.                                                           |
| `app/Models/`           | 9 Eloquent models covering RBAC, catalog, physical/digital inventory, borrowing, and profile change requests.                                 |
| `app/Services/`         | Transactional business logic (`BorrowingService`, `InventoryService`).                                                                        |
| `app/Http/Middleware/`  | Account status gating (`active`), RBAC (`role`), Inertia shared props, and appearance state.                                                  |
| `app/Http/Controllers/` | Base `Controller` and starter `Settings` controllers (`ProfileController`, `SecurityController`).                                             |
| `app/Http/Requests/`    | Form request validation classes for settings & 2FA state management.                                                                          |
| `app/Actions/Fortify/`  | Custom Fortify registration (`CreateNewUser`) and password reset (`ResetUserPassword`) actions.                                               |
| `app/Concerns/`         | Reusable validation rule traits (`PasswordValidationRules`, `ProfileValidationRules`).                                                        |
| `app/Providers/`        | Application defaults (`AppServiceProvider`) and Fortify views/rate-limiting (`FortifyServiceProvider`).                                       |
| `bootstrap/`            | Application bootstrap, routing, middleware registration/aliases (`bootstrap/app.php`), and provider registration (`bootstrap/providers.php`). |
| `database/`             | 12 migrations (3 framework/passkey + 9 PLBS domain tables), `UserFactory`, and 6 idempotent seeders.                                          |
| `routes/`               | `web.php`, `settings.php`, and `console.php`.                                                                                                 |

---

## 2. Bootstrap, Providers & Configuration

### `bootstrap/app.php`

Configures the Laravel 13 application kernel:

- **Routing:** Loads `routes/web.php`, `routes/console.php`, and registers the `/up` health check endpoint.
- **Unencrypted Cookies:** Exempts `appearance` and `sidebar_state` from cookie encryption so UI preferences can be read cleanly across requests.
- **Web Middleware Additions:** Appends `HandleAppearance`, `HandleInertiaRequests`, and `AddLinkHeadersForPreloadedAssets` to the `web` middleware group.
- **Custom Middleware Aliases:**
    - `'role' => EnsureUserHasRole::class`
    - `'active' => EnsureAccountIsActive::class`
- **Exception Rendering:** Automatically renders JSON error responses whenever `$request->is('api/*') || $request->expectsJson()`.

### `bootstrap/providers.php`

Registers two application service providers:

1. `App\Providers\AppServiceProvider`
2. `App\Providers\FortifyServiceProvider`

### `app/Providers/AppServiceProvider.php`

Calls `configureDefaults()` on boot to apply production-safe defaults:

- **Immutable Dates:** `Date::use(CarbonImmutable::class)` so date mutations never cause side effects.
- **Destructive DB Guard:** `DB::prohibitDestructiveCommands(app()->isProduction())` blocks `migrate:fresh`, `migrate:reset`, `db:wipe`, etc., in production.
- **Password Policy:** In production (`app()->isProduction()`), `Password::defaults()` enforces a minimum of 12 characters with mixed case, letters, numbers, symbols, and breach checking (`uncompromised()`). In local/testing environments, standard Laravel defaults apply.

### `app/Providers/FortifyServiceProvider.php` & `config/fortify.php`

Configures authentication powered by Laravel Fortify:

- **Guard & Username:** Uses the `web` guard with `email` as the username field (`lowercase_usernames => true`), redirecting authenticated users to `/dashboard` by default.
- **Enabled Fortify Features (`config/fortify.php`):**
    - `Features::registration()`
    - `Features::resetPasswords()`
    - `Features::twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true])`
    - `Features::passkeys(['confirmPassword' => true])` (WebAuthn)
- **Bound Actions:**
    - `Fortify::createUsersUsing(CreateNewUser::class)`
    - `Fortify::resetUserPasswordsUsing(ResetUserPassword::class)`
- **Inertia Views:** Renders `auth/login`, `auth/register`, `auth/forgot-password`, `auth/reset-password`, `auth/two-factor-challenge`, and `auth/confirm-password`. Passes `passwordRules` string to register and reset views.
- **Rate Limiters:**
    - `login`: 5 requests/minute per `lowercase(email)|ip`.
    - `two-factor`: 5 requests/minute per `session('login.id')`.
    - `passkeys`: 10 requests/minute per `(credential.id or session_id)|ip`.

---

## 3. Domain Enums (`app/Enums/`)

All enums are PHP 8.3 string-backed enums cast automatically on Eloquent models.

| Enum                         | Backing Column                            | Cases (Values)                                                                                                              | Helper Methods                                                                                          |
| ---------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `RoleName`                   | `roles.name`                              | `Administrator` (`administrator`), `Librarian` (`librarian`), `Borrower` (`borrower`)                                       | `RoleName::staff(): array` returns `[Administrator, Librarian]`                                         |
| `AccountStatus`              | `users.account_status`                    | `Pending` (`pending`), `Active` (`active`), `Rejected` (`rejected`), `Inactive` (`inactive`)                                | —                                                                                                       |
| `CopyStatus`                 | `physical_book_copies.status`             | `Available` (`available`), `Reserved` (`reserved`), `Borrowed` (`borrowed`), `Damaged` (`damaged`), `Lost` (`lost`)         | —                                                                                                       |
| `BookCondition`              | `borrowing_transactions.return_condition` | `Good` (`good`), `Damaged` (`damaged`), `Lost` (`lost`)                                                                     | `$condition->toCopyStatus(): CopyStatus` maps `Good -> Available`, `Damaged -> Damaged`, `Lost -> Lost` |
| `BorrowingRequestStatus`     | `borrowing_requests.status`               | `Pending` (`pending`), `Approved` (`approved`), `Rejected` (`rejected`), `Cancelled` (`cancelled`), `Released` (`released`) | `BorrowingRequestStatus::open(): array` returns `[Pending, Approved]`                                   |
| `BorrowingTransactionStatus` | `borrowing_transactions.status`           | `Borrowed` (`borrowed`), `Returned` (`returned`)                                                                            | — _(Overdue is intentionally derived, never stored)_                                                    |
| `ProfileUpdateRequestStatus` | `profile_update_requests.status`          | `Pending` (`pending`), `Approved` (`approved`), `Rejected` (`rejected`)                                                     | —                                                                                                       |

---

## 4. Eloquent Models (`app/Models/`)

### 4.1 `Role` (`roles`)

Lookup table for single-role RBAC.

- **Fillable:** `name`, `display_name`, `description`
- **Relationships:** `users()` (`HasMany<User>`)
- **Static Helpers:** `Role::findByName(RoleName|string $name): ?self`

### 4.2 `User` (`users`)

Extends `Authenticatable` and implements `Laravel\Fortify\Contracts\PasskeyUser`. Uses `HasFactory`, `Notifiable`, `PasskeyAuthenticatable`, and `TwoFactorAuthenticatable`.

- **Fillable:** `role_id`, `student_id`, `name`, `email`, `password`, `account_status`, `account_reviewed_by`, `account_reviewed_at`, `rejection_reason`
- **Hidden:** `password`, `two_factor_secret`, `two_factor_recovery_codes`, `remember_token`
- **Casts:** `email_verified_at` (`datetime`), `password` (`hashed`), `two_factor_confirmed_at` (`datetime`), `account_status` (`AccountStatus`), `account_reviewed_at` (`datetime`)
- **Relationships:**
    - `role()` (`BelongsTo<Role>`)
    - `accountReviewer()` (`BelongsTo<User>`, FK `account_reviewed_by`)
    - `borrowingRequests()` (`HasMany<BorrowingRequest>`)
    - `borrowingTransactions()` (`HasManyThrough<BorrowingTransaction, BorrowingRequest>`)
    - `profileUpdateRequests()` (`HasMany<ProfileUpdateRequest>`)
    - `reviewedBorrowingRequests()` (`HasMany<BorrowingRequest>`, FK `reviewed_by`)
    - `releasedTransactions()` (`HasMany<BorrowingTransaction>`, FK `released_by`)
    - `receivedReturns()` (`HasMany<BorrowingTransaction>`, FK `received_by`)
- **Scopes:**
    - `scopeWithRole($query, RoleName|string $role)`
    - `scopeBorrowers($query)` — shorthand for `withRole(RoleName::Borrower)`
    - `scopeWithAccountStatus($query, AccountStatus $status)`
- **Role & Status Helpers:**
    - `roleName(): ?RoleName` (lazy-loads `role` via `loadMissing('role')`)
    - `hasRole(RoleName|string $role): bool`
    - `hasAnyRole(array $roles): bool`
    - `isAdmin()`, `isLibrarian()`, `isBorrower()`, `isStaff()`
    - `isActive()`, `isPendingApproval()`

### 4.3 `BookCategory` (`book_categories`)

Catalog genres/categories used for filtering.

- **Fillable:** `name`, `slug`, `description`
- **Relationships:** `books()` (`HasMany<Book>`, FK `category_id`)

### 4.4 `Book` (`books`)

Centralized master catalog: **one row per title**. Format availability is derived from child tables (`physical_book_copies` and `digital_book_files`), preventing duplicate titles.

- **Fillable:** `category_id`, `title`, `author`, `isbn`, `publisher`, `publication_year`, `description`, `cover_image_path`, `archived_at`
- **Casts:** `publication_year` (`integer`), `archived_at` (`datetime`)
- **Relationships:**
    - `category()` (`BelongsTo<BookCategory>`)
    - `physicalCopies()` (`HasMany<PhysicalBookCopy>`)
    - `availablePhysicalCopies()` (`HasMany<PhysicalBookCopy>` filtered to `status = 'available'`)
    - `digitalFile()` (`HasOne<DigitalBookFile>`)
    - `borrowingRequests()` (`HasMany<BorrowingRequest>`)
    - `borrowingTransactions()` (`HasManyThrough<BorrowingTransaction, PhysicalBookCopy>`)
- **Query Scopes:**
    - `scopeActive()` (`archived_at IS NULL`) / `scopeArchived()` (`archived_at IS NOT NULL`)
    - `scopeSearch(?string $term)` — case-insensitive `LOWER(...) LIKE` across `title`, `author`, `isbn`, `publisher`, and `category.name` (driver-agnostic for PostgreSQL and SQLite)
    - `scopeHasPhysicalFormat()` / `scopeHasDigitalFormat()`
    - `scopeAvailableForRequest()` — titles with at least one `available` physical copy
    - `scopeWithCatalogAvailability()` — eager-loads `category` and `digitalFile`, plus `total_copies` and `available_copies` counts
- **Accessors & Helpers:**
    - `cover_url` (`getCoverUrlAttribute()`): resolves `cover_image_path` via `Storage::disk('public')->url(...)`
    - `is_archived` (`getIsArchivedAttribute()`): `$this->archived_at !== null`
    - `hasPhysicalFormat()`, `hasDigitalFormat()`
    - `canBeRequested()` (`!is_archived && availablePhysicalCopies()->exists()`)
    - `canBeDownloaded()` (`!is_archived && hasDigitalFormat()`)

### 4.5 `PhysicalBookCopy` (`physical_book_copies`)

Individual physical inventory items identified by unique `accession_number` (e.g., `PLP-0042`).

- **Fillable:** `book_id`, `accession_number`, `status`, `notes`
- **Casts:** `status` (`CopyStatus`)
- **Relationships:**
    - `book()` (`BelongsTo<Book>`)
    - `borrowingRequests()` (`HasMany<BorrowingRequest>`)
    - `borrowingTransactions()` (`HasMany<BorrowingTransaction>`)
    - `activeTransaction()` (`HasOne<BorrowingTransaction>` where `status = 'borrowed'`)
- **Scopes & Helpers:** `scopeAvailable()`, `isAvailable(): bool`

### 4.6 `DigitalBookFile` (`digital_book_files`)

At most **one** downloadable PDF per catalog title (enforced by `UNIQUE(book_id)`). Stored privately on the `local` disk to be served via authenticated controller responses.

- **Fillable:** `book_id`, `original_name`, `file_path`, `mime_type`, `file_size`, `uploaded_by`
- **Casts:** `file_size` (`integer`)
- **Relationships:** `book()` (`BelongsTo<Book>`), `uploader()` (`BelongsTo<User>`, FK `uploaded_by`)

### 4.7 `BorrowingRequest` (`borrowing_requests`)

Represents a borrower's request for a physical copy of a book title (digital PDFs are downloaded directly and never create requests).

- **Fillable:** `user_id`, `book_id`, `physical_book_copy_id`, `status`, `requested_at`, `reviewed_by`, `reviewed_at`, `rejection_reason`, `pickup_deadline`, `cancelled_at`
- **Casts:** `status` (`BorrowingRequestStatus`), `requested_at` (`datetime`), `reviewed_at` (`datetime`), `pickup_deadline` (`date`), `cancelled_at` (`datetime`)
- **Relationships:**
    - `borrower()` (`BelongsTo<User>`, FK `user_id`)
    - `book()` (`BelongsTo<Book>`)
    - `copy()` (`BelongsTo<PhysicalBookCopy>`, FK `physical_book_copy_id`)
    - `reviewer()` (`BelongsTo<User>`, FK `reviewed_by`)
    - `transaction()` (`HasOne<BorrowingTransaction>`)
- **Scopes:**
    - `scopeWithStatus(BorrowingRequestStatus $status)`
    - `scopePending()` — Requests queue
    - `scopeReadyForPickup()` — `Approved` requests awaiting release at Circulation Desk
    - `scopeOpen()` — `Pending` and `Approved` requests

### 4.8 `BorrowingTransaction` (`borrowing_transactions`)

Represents an actual physical loan created when staff release an approved request. Does **not** duplicate `user_id` or `book_id`—both are accessed via `HasOneThrough`.

- **Fillable:** `borrowing_request_id`, `physical_book_copy_id`, `released_by`, `released_at`, `due_at`, `received_by`, `returned_at`, `return_condition`, `return_remarks`, `status`
- **Casts:** `released_at` (`datetime`), `due_at` (`datetime`), `returned_at` (`datetime`), `return_condition` (`BookCondition`), `status` (`BorrowingTransactionStatus`)
- **Relationships:**
    - `request()` (`BelongsTo<BorrowingRequest>`, FK `borrowing_request_id`)
    - `copy()` (`BelongsTo<PhysicalBookCopy>`, FK `physical_book_copy_id`)
    - `borrower()` (`HasOneThrough<User, BorrowingRequest>`)
    - `book()` (`HasOneThrough<Book, PhysicalBookCopy>`)
    - `releaser()` (`BelongsTo<User>`, FK `released_by`)
    - `receiver()` (`BelongsTo<User>`, FK `received_by`)
- **Scopes:**
    - `scopeActive()` (`status = 'borrowed'`)
    - `scopeReturned()` (`status = 'returned'`)
    - `scopeOverdue()` (`active()->where('due_at', '<', now())`)
    - `scopeNotOverdue()` (`active()->where('due_at', '>=', now())`)
    - `scopeReleasedBetween(Carbon|string $from, Carbon|string $to)`
- **Helpers:**
    - `isOverdue(): bool` — true when `status === Borrowed` and `$this->due_at->isPast()`
    - `daysOverdue(): int` — whole calendar days overdue (`0` if not overdue)

### 4.9 `ProfileUpdateRequest` (`profile_update_requests`)

Workflow for user profile changes (`student_id`, `name`, `email`). Users submit changed values for administrator review; approval applies them and rejection preserves the account unchanged. Stores a snapshot of `current_*` values for comparison and auditing.

- **Fillable:** `user_id`, `requested_student_id`, `requested_name`, `requested_email`, `current_student_id`, `current_name`, `current_email`, `reason`, `status`, `reviewed_by`, `reviewed_at`, `rejection_reason`
- **Casts:** `status` (`ProfileUpdateRequestStatus`), `reviewed_at` (`datetime`)
- **Relationships:** `user()` (`BelongsTo<User>`), `reviewer()` (`BelongsTo<User>`, FK `reviewed_by`)
- **Scopes & Helpers:**
    - `scopePending()`
    - `changes(): array<string, string>` — returns only the non-null requested fields keyed by `users` column names (`student_id`, `name`, `email`), ready to pass into `$user->update($request->changes())`.

---

## 5. Service Layer (`app/Services/`)

Business logic that coordinates multiple models or enforces domain invariants lives in `app/Services/`. Controllers should inject these services via constructor injection and catch `DomainException` to return user-friendly validation/flash errors.

### 5.1 `InventoryService`

Encapsulates physical copy availability checks and status transitions.

| Method                   | Signature                                                              | Behavior                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `countAvailableCopies`   | `(Book $book): int`                                                    | Returns `0` if `$book->is_archived`; otherwise counts `available` copies.                                      |
| `hasAvailableCopy`       | `(Book $book): bool`                                                   | True if `countAvailableCopies($book) > 0`.                                                                     |
| `findFirstAvailableCopy` | `(Book $book): ?PhysicalBookCopy`                                      | Returns `null` if archived; otherwise returns the lowest-`id` copy with `status = available`.                  |
| `markCopyAsReserved`     | `(PhysicalBookCopy $copy): PhysicalBookCopy`                           | Sets copy status to `CopyStatus::Reserved`.                                                                    |
| `markCopyAsAvailable`    | `(PhysicalBookCopy $copy): PhysicalBookCopy`                           | Sets copy status to `CopyStatus::Available`.                                                                   |
| `markCopyAsBorrowed`     | `(PhysicalBookCopy $copy): PhysicalBookCopy`                           | Sets copy status to `CopyStatus::Borrowed`.                                                                    |
| `markCopyAsReturned`     | `(PhysicalBookCopy $copy, BookCondition $condition): PhysicalBookCopy` | Sets copy status via `$condition->toCopyStatus()` (`good -> available`, `damaged -> damaged`, `lost -> lost`). |

### 5.2 `BorrowingService`

Orchestrates the entire physical borrowing lifecycle inside `DB::transaction(...)` blocks to guarantee consistency between `borrowing_requests`, `borrowing_transactions`, and `physical_book_copies`.

- **Constants:**
    - `DEFAULT_PICKUP_DAYS = 3` (days from approval until `pickup_deadline`)
    - `DEFAULT_BORROWING_DAYS = 7` (days from release until `due_at`)
- **Dependencies:** `InventoryService` (constructor-injected).

```mermaid
stateDiagram-v2
    [*] --> Pending: submitRequest()
    Pending --> Approved: approveRequest() [copy -> reserved]
    Pending --> Rejected: rejectRequest()
    Pending --> Cancelled: cancelRequest()
    Approved --> Cancelled: cancelRequest() [reserved copy -> available]
    Approved --> Released: releaseBook() [creates Transaction, copy -> borrowed]
    Released --> Returned: recordReturn() [copy -> available | damaged | lost]
```

| Method           | Parameters                                                                                            | Transactional Effects                                                                                                                                                                                                                                                                  | `DomainException` Guard Conditions                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `submitRequest`  | `(User $borrower, Book $book)`                                                                        | Creates `BorrowingRequest` with `status = Pending`, `requested_at = now()`.                                                                                                                                                                                                            | No available physical copy (or book archived); borrower already has an `open` (`pending`/`approved`) request for the same book.                                                           |
| `approveRequest` | `(BorrowingRequest $request, User $staff, ?PhysicalBookCopy $copy = null, int $pickupDays = 3)`       | Picks `$copy` or first available copy, marks copy `Reserved`, updates request to `Approved` with `physical_book_copy_id`, `reviewed_by`, `reviewed_at`, and `pickup_deadline`.                                                                                                         | Request not `Pending`; book missing; no available copy; selected copy belongs to a different book.                                                                                        |
| `rejectRequest`  | `(BorrowingRequest $request, User $staff, ?string $reason = null)`                                    | Updates request to `Rejected` with `reviewed_by`, `reviewed_at`, and `rejection_reason`.                                                                                                                                                                                               | Request not `Pending`.                                                                                                                                                                    |
| `cancelRequest`  | `(BorrowingRequest $request)`                                                                         | If `Approved` and copy is `Reserved`, releases copy back to `Available`. Sets request `status = Cancelled` and `cancelled_at = now()`.                                                                                                                                                 | Request is not in `BorrowingRequestStatus::open()`.                                                                                                                                       |
| `releaseBook`    | `(BorrowingRequest $request, User $staff, ?PhysicalBookCopy $copy = null, int $borrowingDays = 7)`    | Supports swapping the reserved copy at the desk (frees old reserved copy if swapped to another `Available` copy of the same book). Creates `BorrowingTransaction` (`status = Borrowed`, `due_at = released_at + $borrowingDays`), marks request `Released`, and marks copy `Borrowed`. | Request not `Approved`; transaction already exists; no copy assigned; copy belongs to different book; replacement copy not `Available`; assigned copy neither `Reserved` nor `Available`. |
| `recordReturn`   | `(BorrowingTransaction $transaction, User $staff, BookCondition $condition, ?string $remarks = null)` | Updates transaction (`received_by`, `returned_at`, `return_condition`, `return_remarks`, `status = Returned`) and updates copy status via `InventoryService::markCopyAsReturned()`.                                                                                                    | Transaction is already `Returned`.                                                                                                                                                        |

---

## 6. HTTP Layer: Middleware, Auth, Controllers, Requests & Routes

### 6.1 Middleware (`app/Http/Middleware/`)

#### `EnsureAccountIsActive` (alias: `active`)

Blocks non-active users from accessing protected routes.

- If an authenticated user's `account_status !== AccountStatus::Active`:
    - Logs the user out, invalidates the session, and regenerates the CSRF token.
    - Produces a status-specific message for `Pending`, `Rejected`, or `Inactive`.
    - Returns HTTP `403` for JSON requests, or redirects to `route('login')` with `errors.email` for web/Inertia requests.

#### `EnsureUserHasRole` (alias: `role`)

Enforces Role-Based Access Control (RBAC) using variadic role arguments: `role:administrator,librarian` or `role:borrower`.

- Returns `401` if unauthenticated.
- Checks `$user->hasAnyRole($roles)` and returns `403` if the user's role is not in the allowed list.
- **Note:** Always pass the exact `RoleName` backing values (`administrator`, `librarian`, `borrower`)—not `student`.

#### `HandleInertiaRequests`

Shares global Inertia props with every React page:

- `name`: `config('app.name')`
- `auth.user`: currently authenticated `User` model (or `null`)
- `capabilities`:
    - `canViewCatalog`: `true`
    - `canManageBooks`: `$user?->can('manage-books') ?? false`
    - `canManageCategories`: `$user?->can('manage-categories') ?? false`
- `sidebarOpen`: boolean derived from the `sidebar_state` cookie (defaults to `true`)

#### `HandleAppearance`

Shares the `appearance` cookie (default `'system'`) with Blade views via `View::share('appearance', ...)` to avoid light/dark theme flash on initial render.

### 6.2 Fortify Actions & Validation Concerns

- **`App\Actions\Fortify\CreateNewUser`**:
    - Uses `PasswordValidationRules` and `ProfileValidationRules`.
    - Validates `name`, `email` (unique), `student_id` (`nullable|string|max:30|unique:users,student_id`), and `password` (confirmed).
    - Resolves (or creates) the `borrower` role and creates the `User` with `account_status = AccountStatus::Pending` so staff must approve self-registrations before the student can use the system.
- **`App\Actions\Fortify\ResetUserPassword`**:
    - Validates `password` using `PasswordValidationRules` and persists the new password.
- **`App\Concerns\PasswordValidationRules`**:
    - `passwordRules()`: `['required', 'string', Password::default(), 'confirmed']`
    - `currentPasswordRules()`: `['required', 'string', 'current_password']`
- **`App\Concerns\ProfileValidationRules`**:
    - `profileRules(?int $userId = null)`: combines `nameRules()` and `emailRules($userId)` (ignoring `$userId` on unique email check when updating).

### 6.3 Controllers & Form Requests

- **`App\Http\Controllers\Controller`**: Abstract base controller.
- **`App\Http\Controllers\Settings\ProfileController`**:
    - `edit`: renders `settings/profile`
    - `update` (`ProfileUpdateRequest`, lowercases email when `fortify.lowercase_usernames` is enabled): creates a pending profile change request and flashes an Inertia toast
    - `destroy` (`ProfileDeleteRequest`, requires `current_password`): logs out, deletes user, invalidates session
- **`App\Http\Controllers\ProfileUpdateRequestController`**:
    - `index`: renders pending requests in the administrator Accounts section
    - `review`: allows another administrator to approve or reject a request; approval checks the request snapshot before applying changes
- **`App\Http\Controllers\Settings\SecurityController`**:
    - `edit` (`TwoFactorAuthenticationRequest`, uses `InteractsWithTwoFactorState`): renders `settings/security` with 2FA status, passkey list (`id`, `name`, `authenticator`, human-readable timestamps), and `passwordRules`
    - `update` (`PasswordUpdateRequest`): updates password and flashes Inertia toast

### 6.4 Routes (`routes/`)

| File                  | Route / URI                                              | Middleware                             | Handler / Name                                                         |
| --------------------- | -------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------- |
| `routes/web.php`      | `GET /`                                                  | `web`                                  | Inertia `welcome` (`home`)                                             |
| `routes/web.php`      | `GET /dashboard`                                         | `auth`, `verified`                     | Inertia `dashboard` (`dashboard`)                                      |
| `routes/settings.php` | `GET /settings`                                          | `auth`                                 | Redirects to `/settings/profile`                                       |
| `routes/settings.php` | `GET/PATCH /settings/profile`                            | `auth`                                 | `ProfileController@edit` / `update` (`profile.edit`, `profile.update`) |
| `routes/web.php`      | `GET /admin/accounts/requests`                           | `auth`, `active`, `role:administrator` | Pending profile change requests                                        |
| `routes/web.php`      | `PATCH /admin/accounts/requests/{profileRequest}/review` | `auth`, `active`, `role:administrator` | Approve or reject a profile change request                             |
| `routes/settings.php` | `DELETE /settings/profile`                               | `auth`, `verified`                     | `ProfileController@destroy` (`profile.destroy`)                        |
| `routes/settings.php` | `GET /settings/security`                                 | `auth`, `verified`, `RequirePassword`  | `SecurityController@edit` (`security.edit`)                            |
| `routes/settings.php` | `PUT /settings/password`                                 | `auth`, `verified`, `throttle:6,1`     | `SecurityController@update` (`user-password.update`)                   |
| `routes/settings.php` | `GET /settings/appearance`                               | `auth`, `verified`                     | Inertia `settings/appearance` (`appearance.edit`)                      |
| `routes/settings.php` | `GET /.well-known/passkey-endpoints`                     | `web`                                  | JSON WebAuthn endpoint discovery (`well-known.passkeys`)               |
| `routes/console.php`  | `artisan inspire`                                        | CLI                                    | Built-in inspiring quote command                                       |

> **Note:** Fortify automatically registers `/login`, `/logout`, `/register`, `/forgot-password`, `/reset-password`, `/email/verify`, `/user/confirmed-password-status`, `/two-factor-challenge`, and passkey endpoints under the `web` middleware group.

---

## 7. Database Layer: Migrations, Constraints, Factories & Seeders

### 7.1 Migration Inventory (Execution Order)

| #   | Migration File                                               | Tables Created                               |
| --- | ------------------------------------------------------------ | -------------------------------------------- |
| 1   | `0001_01_01_000000_create_roles_table.php`                   | `roles`                                      |
| 2   | `0001_01_01_000001_create_users_table.php`                   | `users`, `password_reset_tokens`, `sessions` |
| 3   | `0001_01_01_000002_create_cache_table.php`                   | `cache`, `cache_locks`                       |
| 4   | `0001_01_01_000003_create_jobs_table.php`                    | `jobs`, `job_batches`, `failed_jobs`         |
| 5   | `0001_01_01_000004_create_passkeys_table.php`                | `passkeys` (Fortify WebAuthn)                |
| 6   | `2026_12_10_000001_create_book_categories_table.php`         | `book_categories`                            |
| 7   | `2026_12_10_000002_create_books_table.php`                   | `books`                                      |
| 8   | `2026_12_10_000003_create_physical_book_copies_table.php`    | `physical_book_copies`                       |
| 9   | `2026_12_10_000004_create_digital_book_files_table.php`      | `digital_book_files`                         |
| 10  | `2026_12_10_000005_create_borrowing_requests_table.php`      | `borrowing_requests`                         |
| 11  | `2026_12_10_000006_create_borrowing_transactions_table.php`  | `borrowing_transactions`                     |
| 12  | `2026_12_10_000007_create_profile_update_requests_table.php` | `profile_update_requests`                    |

### 7.2 Database-Enforced Integrity Rules

To prevent race conditions and invalid states even outside the service layer, migrations add driver-aware constraints:

**Partial Unique Indexes (PostgreSQL & SQLite):**

- `borrowing_requests_one_open_per_book_unique`: `(user_id, book_id) WHERE status IN ('pending', 'approved')` — prevents duplicate open requests for the same book by the same borrower.
- `borrowing_requests_one_reservation_per_copy_unique`: `(physical_book_copy_id) WHERE status = 'approved'` — ensures a physical copy can only be reserved for one approved request at a time.
- `borrowing_transactions_one_active_loan_per_copy_unique`: `(physical_book_copy_id) WHERE status = 'borrowed'` — ensures a physical copy cannot be on two active loans simultaneously.
- `profile_update_requests_one_pending_per_user_unique`: `(user_id) WHERE status = 'pending'` — limits each user to one pending profile update request at a time.

**CHECK Constraints (PostgreSQL):**

- `users_rejection_reason_check`: `rejection_reason` can only be set when `account_status = 'rejected'`.
- `books_publication_year_check`: `publication_year` must be `NULL` or between `1000` and `9999`.
- `borrowing_requests_copy_check`: `approved` and `released` requests must have a `physical_book_copy_id`.
- `borrowing_requests_review_check`: `approved`, `rejected`, and `released` requests must have `reviewed_at`.
- `borrowing_requests_cancelled_check`: `status = 'cancelled'` iff `cancelled_at IS NOT NULL`.
- `borrowing_requests_reviewed_after_request_check`: `reviewed_at >= requested_at`.
- `borrowing_transactions_due_after_release_check`: `due_at > released_at`.
- `borrowing_transactions_return_after_release_check`: `returned_at >= released_at`.
- `borrowing_transactions_return_state_check`: `borrowed` requires `returned_at IS NULL AND return_condition IS NULL`; `returned` requires both to be `NOT NULL`.
- `profile_update_requests_has_change_check`: at least one of `requested_student_id`, `requested_name`, or `requested_email` must be non-null.
- `profile_update_requests_review_check`: non-pending requests must have `reviewed_at`.

**Foreign Key Deletion Policies:**

- **`RESTRICT`**: `users.role_id`, `borrowing_requests.(user_id, book_id, physical_book_copy_id)`, `borrowing_transactions.(borrowing_request_id, physical_book_copy_id)` — protects historical circulation records from accidental deletion (use `books.archived_at` and `users.account_status = 'inactive'` instead).
- **`CASCADE`**: `physical_book_copies.book_id`, `digital_book_files.book_id`, `profile_update_requests.user_id`.
- **`SET NULL`**: `books.category_id`, `users.account_reviewed_by`, `digital_book_files.uploaded_by`, `borrowing_requests.reviewed_by`, `borrowing_transactions.(released_by, received_by)`, `profile_update_requests.reviewed_by`.

### 7.3 Factories (`database/factories/UserFactory.php`)

Defaults to creating an **active borrower** with a generated `student_id` (`202#-####`), verified email, and password `'password'`. Automatically creates the required `Role` record via `Role::firstOrCreate(...)` so tests work without running `RoleSeeder`.

Available states:

- `->administrator()` / `->librarian()` (sets `student_id => null`, `account_status => Active`)
- `->pending()` / `->rejected(?string $reason)` / `->inactive()`
- `->unverified()` / `->withTwoFactor()`

### 7.4 Seeders (`database/seeders/`)

All seeders are idempotent (`updateOrCreate` / `firstOrCreate`) and executed in strict dependency order by `DatabaseSeeder`:

1. **`RoleSeeder`** — seeds `administrator`, `librarian`, and `borrower`.
2. **`UserSeeder`** — seeds sample accounts across all roles and account statuses (all using password `password`):

| Email                      | Role            | Student ID  | Account Status |
| -------------------------- | --------------- | ----------- | -------------- |
| `admin@plp.edu.ph`         | `administrator` | —           | `active`       |
| `librarian@plp.edu.ph`     | `librarian`     | —           | `active`       |
| `juan.delacruz@plp.edu.ph` | `borrower`      | `2024-0186` | `active`       |
| `mia.santos@plp.edu.ph`    | `borrower`      | `2023-0442` | `active`       |
| `paolo.reyes@plp.edu.ph`   | `borrower`      | `2024-0310` | `active`       |
| `ana.cruz@plp.edu.ph`      | `borrower`      | `2025-0117` | `pending`      |
| `mark.lim@plp.edu.ph`      | `borrower`      | `2025-0121` | `pending`      |
| `carlo.mendoza@plp.edu.ph` | `borrower`      | `2025-0999` | `rejected`     |
| `elena.garcia@plp.edu.ph`  | `borrower`      | `2021-0088` | `inactive`     |

3. **`CatalogSeeder`** — seeds 5 categories, 6 books (covering physical+digital, physical-only, digital-only, and archived), 11 physical copies across all 5 `CopyStatus` values (`PLP-0001`..`PLP-0099`), and 3 digital PDF metadata rows.
4. **`BorrowingSeeder`** — seeds all circulation scenarios: 2 `pending` requests, 1 `approved` request ready for pickup (`PLP-0042`), 1 `rejected` request, 1 `cancelled` request, 1 active on-time loan (`PLP-0010`), 1 active overdue loan (`PLP-0002`), and 2 returned loans (`Good` and `Damaged`).
5. **`ProfileUpdateRequestSeeder`** — seeds 1 `pending` (Juan), 1 `approved` (Mia), and 1 `rejected` (Paolo) profile update request.

---

## 8. Testing, Static Analysis & Extension Guidelines

### Quality & Test Commands

Defined in `composer.json`:

- `composer test` — clears config, checks formatting (`pint --parallel --test`), runs PHPStan (`phpstan analyse`), and runs the Pest test suite (`php artisan test`).
- `composer lint` — auto-formats PHP code with Laravel Pint (`laravel` preset).
- `composer types:check` — runs Larastan at **Level 7** (`phpstan.neon`) across `app/`, `bootstrap/app.php`, `config/`, `database/`, and `routes/`.
- `composer ci:check` — runs frontend checks (`npm run check`, `npm run types:check`) plus `@test`.

`phpunit.xml` configures Pest to run against an in-memory SQLite database (`DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`) with array cache/session/mail drivers and `BCRYPT_ROUNDS=4`.

### Conventions for Adding New Backend Features

1. **Protect feature routes with `active` and `role`:**
    ```php
    // Staff-only routes (Librarian + Administrator)
    Route::middleware(['auth', 'active', 'role:administrator,librarian'])->group(function () {
        // Requests, Circulation, Books, Categories, Borrowers, Reports
    });

    // Administrator-only routes
    Route::middleware(['auth', 'active', 'role:administrator'])->group(function () {
        // Staff account management
    });

    // Borrower-only routes
    Route::middleware(['auth', 'active', 'role:borrower'])->group(function () {
        // Borrower catalog actions, My Requests, My Borrowings, Profile update requests
    });
    ```
2. **Use `BorrowingService` and `InventoryService`** instead of mutating `borrowing_requests`, `borrowing_transactions`, or `physical_book_copies.status` directly in controllers. Catch `DomainException` and return validation/flash feedback.
3. **Never store an `overdue` status**—always query overdue loans via `BorrowingTransaction::overdue()` and check individual records with `$transaction->isOverdue()` / `$transaction->daysOverdue()`.
4. **Never hard-delete books or users with borrowing history**—archive books via `archived_at` and deactivate users via `account_status = AccountStatus::Inactive`.
5. **Keep PHPStan Level 7 passing**—add PHPDoc generics for Eloquent relations and query scopes (matching the existing models).
