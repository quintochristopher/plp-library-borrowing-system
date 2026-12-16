# PLBS Security Features

## Login and account protection

| Measure | What PLBS enforces | Where to inspect |
| --- | --- | --- |
| Account approval | Self-registration creates a **Pending Borrower** account. The password login handler requires an active account. Protected application routes also check account status and invalidate the session when a signed-in account is inactive. | `app/Actions/Fortify/CreateNewUser.php` · `app/Providers/FortifyServiceProvider.php` · `app/Http/Middleware/EnsureAccountIsActive.php` · `routes/web.php` |
| Password storage | The User model applies Laravel’s hashed cast to passwords and hides the password field when serializing the model. The production password policy requires at least 12 characters, mixed case, letters, numbers, symbols, and a check against known compromised passwords. | `app/Models/User.php` · `app/Providers/AppServiceProvider.php` |
| Password recovery and changes | Password recovery uses Fortify’s reset flow. The configured broker gives reset tokens a 60-minute lifetime and throttles reset-token creation to a 60-second interval. Changing a password in settings requires the current password and confirmation of the new password. | `config/fortify.php` · `config/auth.php` · `app/Actions/Fortify/ResetUserPassword.php` · `app/Http/Requests/Settings/PasswordUpdateRequest.php` · `app/Concerns/PasswordValidationRules.php` |
| Two-factor authentication and passkeys | Fortify enables two-factor authentication and passkeys with password confirmation for the relevant management actions. Two-factor enrollment requires confirmation. Users can manage these options through Security settings. | `config/fortify.php` · `app/Http/Controllers/Settings/SecurityController.php` · `routes/settings.php` |
| Rate limits | The configured limits are five password-login attempts per minute per normalized login and IP, five second-factor attempts per minute per challenge login, and ten passkey attempts per minute per credential or session and IP. The settings password-change route also has its own throttle. | `app/Providers/FortifyServiceProvider.php` · `config/fortify.php` · `routes/settings.php` |

## Roles, permissions, and record ownership

PLBS uses authentication and active-account middleware on protected routes. Route middleware, Laravel Gates, and controller ownership checks decide access. Sidebar links reflect these capabilities in the UI.

| Role | Main protected operations |
| --- | --- |
| Borrower | Request physical and digital materials, see their own requests and borrowing history, and open their own notification feed and timeline. |
| Librarian | Review physical and digital requests, release and return copies, manage physical inventory, and view digital usage analytics. The librarian borrower-management routes are scoped separately from administrator account management. |
| Administrator | Manage accounts, review profile change requests, create and edit catalog titles, manage categories, and open library-wide physical history and reports. Administrators also share staff circulation, digital request review, and digital analytics permissions. |

- Entering a protected URL directly still runs the route’s authentication and permission checks. Both staff roles can access the circulation routes even though the URLs use the `/librarian` prefix. `routes/web.php` · `app/Providers/AppServiceProvider.php` · `app/Http/Middleware/EnsureUserHasRole.php` · `app/Http/Middleware/HandleInertiaRequests.php`
- Borrower requests, personal loan history, and both notification endpoints scope records to the signed-in borrower. Digital request cancellation also checks ownership. `app/Http/Controllers/CirculationController.php` · `app/Http/Controllers/LibraryReportingController.php` · `app/Http/Controllers/StudentDashboardController.php` · `app/Http/Controllers/DigitalBorrowingController.php`
- Notification dismissal is a browser preference. The expanded timeline still reads the borrower’s saved activity from the server. `resources/ts/components/app-sidebar-header.tsx` · `resources/ts/components/borrower-notification-history.tsx`

## Digital books, uploads, and exports

- Digital PDFs use the private storage disk. The preview endpoint checks the file and the user’s entitlement. Staff can preview through their staff access, and borrowers need an approved viewing period that has yet to expire. The endpoint sends the PDF as `application/pdf` with `X-Content-Type-Options: nosniff` and private, no-store caching. `config/filesystems.php` · `app/Http/Controllers/CatalogController.php` · `app/Services/DigitalBorrowingService.php` · `app/Models/DigitalBorrowingRequest.php`
- Server validation limits avatars and covers to JPEG, PNG, or WebP images up to 5 MB and catalog PDFs to PDF files up to 25 MB. Catalog media changes require the relevant authorization. The storage service manages saved paths and file replacement. `app/Http/Requests/Settings/ProfileAvatarUpdateRequest.php` · `app/Http/Controllers/CatalogController.php` · `app/Services/CatalogBookMedia.php`
- Physical report exports require administrator access. Digital analytics exports require staff access. The export controllers validate options, disable remote asset fetching during PDF rendering, and send private, no-store responses. The notification feed and timeline also use private, no-store caching. `routes/web.php` · `app/Http/Controllers/LibraryReportingController.php` · `app/Http/Controllers/DigitalUsageAnalyticsController.php` · `app/Http/Controllers/StudentDashboardController.php`

## Requests and sessions

- Browser form submissions use Laravel’s standard web middleware, which includes CSRF protection for state-changing requests. The bootstrap config excludes the appearance and sidebar preference cookies from Laravel cookie encryption. These preferences control presentation. `bootstrap/app.php` · `routes/web.php` · `routes/settings.php`
- The default session configuration uses the database driver, a 120-minute idle lifetime, HttpOnly session cookies, and SameSite Lax. The secure-cookie flag and session-payload encryption depend on configuration. Session-payload encryption defaults to off. `config/session.php`
- Inertia page props and React controls present server decisions. Server-side validation and permissions still apply to directly submitted requests. Use the controller and request classes when explaining what inputs the system accepts. `app/Http/Middleware/HandleInertiaRequests.php` · `app/Http/Requests/`

## Account changes and borrowing integrity

- **Administrator access.** Account changes use transactions and locks around administrator role and status updates. The controller prevents changes that would leave the system without an active administrator. `app/Http/Controllers/AccountManagementController.php`
- **Profile change review.** The approval flow prevents administrators from reviewing their own requests, compares saved values to detect stale requests, and uses transactions and locks during review. The profile-request migration adds a one-pending-request constraint for supported database drivers. `app/Http/Controllers/Settings/ProfileController.php` · `app/Http/Controllers/ProfileUpdateRequestController.php` · `database/migrations/2026_12_10_000007_create_profile_update_requests_table.php`
- **Physical circulation.** The borrowing service checks ownership and eligibility at the appropriate entry points, enforces allowed status transitions, and uses database transactions and row locks to coordinate changes. PostgreSQL and SQLite migrations define partial unique indexes for open physical requests, copy reservations, and active loans. A unique transaction reference limits each request to one loan. PostgreSQL adds further consistency checks. `app/Http/Controllers/CirculationController.php` · `app/Services/BorrowingService.php` · `database/migrations/2026_12_10_000005_create_borrowing_requests_table.php` · `database/migrations/2026_12_10_000006_create_borrowing_transactions_table.php`
