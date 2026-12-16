# PLBS Backend Directory Structure & Naming Conventions

This document provides a reference guide to the **PLP Library Borrowing System (PLBS)** directory layout, the internal architecture of the `app/` directory, PHP namespace and autoloading rules, and the boundary between backend and frontend code.

---

## 1. Architectural Principle: Separation of Concerns

PLBS organizes its codebase by responsibility (**Separation of Concerns**). Instead of placing routing, database queries, validation, business policies, and UI rendering in the same files, each concern lives in a dedicated directory:

- **Routing** determines which handler responds to a URL (`routes/`).
- **Middleware** enforces security and request preprocessing (`app/Http/Middleware/`).
- **Controllers** coordinate incoming HTTP requests and build responses (`app/Http/Controllers/`).
- **Services** encapsulate complex, multi-step business logic (`app/Services/`).
- **Models** represent database tables and relationships (`app/Models/`).
- **Enums** define fixed domain states and values (`app/Enums/`).
- **Frontend Pages & Components** render the user interface (`resources/js/`).

Keeping these responsibilities isolated makes the codebase easier to navigate, test, debug, and extend.

---

## 2. Top-Level Directory Reference

| Directory | Purpose | Contents | Editing Policy |
| :--- | :--- | :--- | :--- |
| `public/` | Web server document root (only directory exposed directly to browsers) | `index.php`, favicons, static images, `storage` symlink | Only for public static assets |
| `bootstrap/` | Framework initialization & wiring | `app.php`, `providers.php`, framework cache | Edit when wiring new middleware or providers |
| `routes/` | HTTP and CLI route definitions | `web.php`, `settings.php`, `console.php` | Edit when adding or modifying endpoints |
| `app/` | Primary custom backend PHP codebase | Controllers, Middleware, Requests, Models, Services, Enums, Providers, Actions | **Primary backend development directory** |
| `database/` | Database schema & test data management | `migrations/` (table blueprints), `seeders/` (sample data), `factories/` | Edit when changing database schema or seeders |
| `config/` | Application & framework configuration files | `database.php`, `auth.php`, `fortify.php`, `filesystems.php`, `session.php`, `inertia.php` | Edit when adjusting environment/service behavior |
| `resources/` | Frontend source code & server templates | `resources/js/` (React + TypeScript), `resources/css/`, `resources/views/` (Blade) | **Primary frontend & template directory** |
| `storage/` | Runtime files & logs | `app/private/` (protected PDFs), `app/public/` (avatars & book covers), `logs/` | Managed by the application at runtime |
| `tests/` | Automated test suite (Pest) | `tests/Feature/` (15 workflow & RBAC suites), `tests/Unit/` | Edit when adding or updating automated tests |
| `vendor/` | Third-party PHP packages installed by Composer | Laravel, Inertia, Fortify, DomPDF, Pest | **Do not edit** (overwritten on install/update) |
| `node_modules/` | Third-party JavaScript packages installed by npm | React, Tailwind CSS, Radix UI, Vite | **Do not edit** (overwritten on install/update) |

> **Important:** Never manually edit files inside `vendor/` or `node_modules/`. These directories are managed automatically by `composer.json` and `package.json`, excluded from Git, and overwritten whenever dependencies are reinstalled or updated.

---

## 3. Application Directory (`app/`) Reference

All custom PLBS backend PHP classes live under `app/`:

| Subdirectory | Responsibility | Key Files in PLBS |
| :--- | :--- | :--- |
| `app/Http/Controllers/` | Handle HTTP requests, delegate business work to Models/Services, return Inertia pages, redirects, JSON, or file downloads | `CatalogController`, `CirculationController`, `PhysicalBookCopyController`, `AccountManagementController`, `ProfileUpdateRequestController`, `DashboardController`, `StudentDashboardController`, `LibraryReportingController`, `DigitalUsageAnalyticsController`, `Settings/ProfileController`, `Settings/SecurityController` |
| `app/Http/Middleware/` | Filter or enrich HTTP requests before controllers execute | `HandleInertiaRequests`, `EnsureAccountIsActive`, `EnsureUserHasRole`, `HandleAppearance` |
| `app/Http/Requests/` | Encapsulate input validation rules (Form Requests) | `Settings/ProfileUpdateRequest`, `ProfileAvatarUpdateRequest`, `PasswordUpdateRequest`, `ProfileDeleteRequest`, `TwoFactorAuthenticationRequest` |
| `app/Http/Responses/` | Custom HTTP response implementations | `RegisterResponse` (redirects pending accounts after registration) |
| `app/Models/` | Eloquent ORM models mapping to PostgreSQL tables, relationships, casts, and query scopes | `User`, `Role`, `Book`, `BookCategory`, `PhysicalBookCopy`, `DigitalBookFile`, `BorrowingRequest`, `BorrowingTransaction`, `ProfileUpdateRequest`, `DigitalBookActivity` |
| `app/Services/` | Domain business logic, calculations, transactions, and report generation | `BorrowingService`, `InventoryService`, `CatalogBookMedia`, `DashboardAnalytics`, `DigitalActivityLogger`, `DigitalUsageAnalyticsService`, `DigitalUsageReportService`, `DigitalReportChartRenderer` |
| `app/Enums/` | PHP 8.3 backed enums defining valid domain states | `RoleName`, `AccountStatus`, `BookCondition`, `CopyStatus`, `BorrowingRequestStatus`, `BorrowingTransactionStatus`, `DigitalActivityType`, `ProfileUpdateRequestStatus` |
| `app/Providers/` | Startup configuration and authorization Gate registration | `AppServiceProvider`, `FortifyServiceProvider` |
| `app/Actions/Fortify/` | Single-purpose authentication actions invoked by Laravel Fortify | `CreateNewUser`, `ResetUserPassword` |
| `app/Concerns/` | Reusable PHP traits for shared validation logic | `PasswordValidationRules`, `ProfileValidationRules` |

---

## 4. Core Backend Building Blocks

### 4.1 Enums (`app/Enums/`)

An **Enum** defines a strict, finite set of valid values used across models, services, and database columns. Using enums instead of raw strings (e.g., `RoleName::Borrower` instead of `'borrower'`) prevents typo bugs and enables static type checking.

**Example — `app/Enums/RoleName.php`:**
```php
<?php

namespace App\Enums;

enum RoleName: string
{
    case Administrator = 'administrator';
    case Librarian = 'librarian';
    case Borrower = 'borrower';

    public static function staff(): array
    {
        return [self::Administrator, self::Librarian];
    }
}
```
- The `: string` declaration makes this a **backed enum**, meaning each case maps directly to a string value persisted in PostgreSQL.
- `RoleName::staff()` provides a single source of truth for which roles have staff privileges.

---

### 4.2 Models (`app/Models/`)

A **Model** represents a single database table via Laravel's Eloquent ORM. Models define mass-assignable columns (`$fillable`), type casts (`casts()`), relationships (`belongsTo`, `hasMany`), and reusable query helpers.

**Example — `app/Models/Role.php`:**
```php
<?php

namespace App\Models;

use App\Enums\RoleName;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    protected $fillable = [
        'name',
        'display_name',
        'description',
    ];

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public static function findByName(RoleName|string $name): ?self
    {
        $value = $name instanceof RoleName ? $name->value : $name;

        return static::query()->where('name', $value)->first();
    }
}
```

---

### 4.3 Controllers (`app/Http/Controllers/`)

A **Controller** acts as the HTTP coordinator. It receives the validated `Request`, gathers data from Models or delegates domain operations to Services, and returns an HTTP response (typically an Inertia page or redirect).

**Example — `app/Http/Controllers/StudentDashboardController.php`:**
```php
namespace App\Http\Controllers;

use App\Enums\BorrowingRequestStatus;
use App\Models\Book;
use App\Models\BorrowingRequest;
use App\Models\BorrowingTransaction;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StudentDashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        return Inertia::render('student/dashboard', [
            'dashboardData' => $this->borrowerDashboard($request->user()),
        ]);
    }
```
- Implementing `__invoke()` allows the class to be registered directly as a single-action controller in `routes/web.php` (`Route::get('student', StudentDashboardController::class)`).

---

### 4.4 Services (`app/Services/`)

A **Service** encapsulates complex domain logic that does not belong inside a Controller—such as database transactions, concurrency locking, multi-model state transitions, and policy constants.

- **Why Services are separate from Controllers:** Keeping business rules in `app/Services/` prevents controllers from becoming bloated and hard to debug, allows logic to be reused across multiple entry points, and makes business rules easier to test in isolation.
- **Concrete example:** Library borrowing policies—such as `DEFAULT_PICKUP_DAYS = 3` and `DEFAULT_BORROWING_DAYS = 7`—are defined in `app/Services/BorrowingService.php`, not in controllers or frontend components.

---

## 5. Autoloading & Naming Conventions

### 5.1 PSR-4 Namespace Mapping (`composer.json`)

PLBS uses the **PSR-4** autoloading standard configured in `composer.json`:

```json
"autoload": {
    "psr-4": {
        "App\\": "app/",
        "Database\\Factories\\": "database/factories/",
        "Database\\Seeders\\": "database/seeders/"
    }
}
```

**Rule:** A class's namespace must match its directory path (with `App\` mapping to `app/`), and the filename must match the class name.

| File Path | Required Namespace | Fully Qualified Class Name |
| :--- | :--- | :--- |
| `app/Enums/RoleName.php` | `namespace App\Enums;` | `App\Enums\RoleName` |
| `app/Models/Role.php` | `namespace App\Models;` | `App\Models\Role` |
| `app/Services/InventoryService.php` | `namespace App\Services;` | `App\Services\InventoryService` |
| `app/Http/Controllers/CatalogController.php` | `namespace App\Http\Controllers;` | `App\Http\Controllers\CatalogController` |

---

### 5.2 Model & Database Table Naming

Laravel follows a **singular-to-plural** convention between PHP Models and PostgreSQL tables:

| Eloquent Model (Singular, PascalCase) | PostgreSQL Table (Plural, snake_case) |
| :--- | :--- |
| `Role` | `roles` |
| `User` | `users` |
| `Book` | `books` |
| `BookCategory` | `book_categories` |
| `BorrowingRequest` | `borrowing_requests` |

---

### 5.3 Inertia Page Component Mapping

When a backend controller returns an Inertia response:

```php
Inertia::render('books/show', ['book' => $book]);
```

Inertia resolves the component string directly to a React file under `resources/js/pages/`:

| Controller Call | Resolved React Page File |
| :--- | :--- |
| `Inertia::render('welcome')` | `resources/js/pages/welcome.tsx` |
| `Inertia::render('student/dashboard')` | `resources/js/pages/student/dashboard.tsx` |
| `Inertia::render('staff/dashboard')` | `resources/js/pages/staff/dashboard.tsx` |
| `Inertia::render('books/index')` | `resources/js/pages/books/index.tsx` |
| `Inertia::render('books/show')` | `resources/js/pages/books/show.tsx` |

---

## 6. Backend vs. Frontend Responsibility Matrix

Use this matrix to locate the correct directory when investigating or modifying a feature:

| Change or Investigation Type | Target Location | Rationale |
| :--- | :--- | :--- |
| Visual layout, buttons, forms, or UI text | `resources/js/pages/` or `resources/js/components/` | Frontend React layer rendered in the browser. |
| URL paths, HTTP methods, or route middleware | `routes/web.php` or `routes/settings.php` | Route table and endpoint protection rules. |
| Request coordination & Inertia props | `app/Http/Controllers/` | Translates HTTP requests into responses. |
| Business policies & workflows (e.g., pickup deadlines, copy reservation) | `app/Services/` | Authoritative server-side business logic. |
| Table columns, foreign keys, & relationships | `database/migrations/` & `app/Models/` | Database schema and ORM data layer. |
| Allowed system roles or status values | `app/Enums/` | Centralized domain state definitions. |
