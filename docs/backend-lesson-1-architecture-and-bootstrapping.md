# PLBS Backend Architecture & Application Bootstrapping

This document describes the high-level backend architecture of the **PLP Library Borrowing System (PLBS)**, how the Laravel application initializes ("bootstraps") on each incoming HTTP request, and how the server hands rendered pages to the React frontend via Inertia.js.

---

## 1. System Overview

PLBS is built as a **server-driven monolith** — a single codebase containing both the backend server and the frontend user interface:

- **Backend (Server):** Written in **PHP 8.3+** using **Laravel 13** (`app/`, `bootstrap/`, `routes/`, `database/`, `config/`). Responsible for routing, authentication, authorization, business logic, file storage, PDF generation, and all communication with PostgreSQL.
- **Frontend (Client):** Written in **React 19 + TypeScript** (`resources/js/`). Responsible for rendering the user interface in the user's browser and dispatching user actions back to the server.
- **Bridge Layer:** **Inertia.js v3** connects Laravel controllers directly to React page components, allowing the backend to return page names and typed data ("props") without building or maintaining a separate JSON REST API.

> **Security Boundary:** Frontend code executes inside the user's browser and can be inspected or modified by anyone. All authentication, role enforcement, account status checks, and data validation are enforced strictly on the backend.

---

## 2. Core Concepts & Terminology

| Concept | Description | Role in PLBS |
| :--- | :--- | :--- |
| **Client (Browser) & Server** | The browser sends messages asking for pages or actions; the server processes those messages and talks to the database centrally. | Users interact with Chrome/Edge/Safari while the PHP/Laravel server handles all library operations. |
| **HTTP Request & Response** | Every web interaction consists of a **request** sent from the browser (URL, HTTP method, headers, cookies, form inputs) and a **response** returned by the server (HTML, Inertia JSON, redirect, file download, or error status). | Every page load, search filter, and book borrowing action follows this request–response cycle. |
| **Bootstrapping** | The process of initializing the Laravel framework—loading configuration, routes, middleware, and service providers—before handling a request. | PHP executes per request: it wakes up, bootstraps Laravel, processes one HTTP request, sends the response, and terminates in milliseconds. |
| **Composer Autoloader** | A generated PHP loader (`vendor/autoload.php`) that automatically locates and loads classes on demand when referenced by namespace. | Eliminates manual `require`/`include` statements across the codebase. |
| **Route** | A mapping between an HTTP method + URL path (e.g., `GET /`) and the handler that responds to it. | Registered in `routes/web.php` and `routes/settings.php`. |
| **Middleware** | Request interceptors that execute before a route's handler runs. | Enforces sessions, CSRF protection, authentication (`auth`), account approval (`active`), role checks (`role`), and shared Inertia props (`HandleInertiaRequests`). |
| **Service Provider** | Startup configuration classes loaded during bootstrapping to register application-wide bindings and policies. | `AppServiceProvider` defines authorization Gates; `FortifyServiceProvider` configures authentication and rate limiting. |

---

## 3. Application Entry Point & Bootstrap Pipeline

Every HTTP request to PLBS passes through a strict startup sequence before reaching any route or controller.

### 3.1 Single Entry Point: `public/index.php`

All web traffic enters through `public/index.php`. Centralizing entry ensures no request can bypass framework initialization or security middleware.

```php
<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

// Register the Composer autoloader...
require __DIR__.'/../vendor/autoload.php';

// Bootstrap Laravel and handle the request...
/** @var Application $app */
$app = require_once __DIR__.'/../bootstrap/app.php';

$app->handleRequest(Request::capture());
```

**Execution steps:**
1. **Maintenance Check (lines 9–11):** Halts execution immediately and serves a maintenance response if the application is down for maintenance.
2. **Autoloader Registration (line 14):** Loads `vendor/autoload.php` so Laravel and `App\` classes resolve automatically.
3. **Application Initialization (line 18):** Requires `bootstrap/app.php`, which constructs and configures the Laravel `Application` instance (`$app`).
4. **Request Handling (line 20):**
   - `Request::capture()` reads the incoming HTTP request from PHP's request state (URL, method, cookies, headers, form fields).
   - `$app->handleRequest(...)` dispatches that request through the middleware pipeline, router, and controller, then emits the HTTP response.

---

### 3.2 Application Configuration: `bootstrap/app.php`

`bootstrap/app.php` wires together routing files, middleware stacks, middleware aliases, and exception rendering.

```php
return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        $middleware->web(append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        // Reusable route middleware aliases for PLBS RBAC and account status checks
        $middleware->alias([
            'role' => EnsureUserHasRole::class,
            'active' => EnsureAccountIsActive::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
```

**Configuration breakdown:**
- **`withRouting(...)`:** Registers `routes/web.php` for browser routes, `routes/console.php` for Artisan CLI commands, and a built-in `/up` health-check endpoint.
- **`encryptCookies(except: [...])`:** Encrypts cookies by default for tamper protection, while leaving `appearance` (light/dark theme) and `sidebar_state` unencrypted so frontend JavaScript can read them directly.
- **`$middleware->web(append: [...])`:** Appends three middleware classes to every web request:
  - `HandleAppearance` — shares theme preference with the Blade layout.
  - `HandleInertiaRequests` — builds Inertia responses and injects global shared props (`auth.user`, `capabilities`, navigation URLs).
  - `AddLinkHeadersForPreloadedAssets` — adds HTTP `Link` headers to speed up browser asset loading.
- **`$middleware->alias([...])`:** Registers short, readable route aliases so route definitions can write `'role:librarian'` or `'active'` instead of full class names.
- **`withExceptions(...)`:** Formats error responses as JSON when requested via `api/*` or an `Accept: application/json` header; otherwise renders web error pages.

---

### 3.3 Service Providers: `bootstrap/providers.php`

During bootstrapping, Laravel loads the custom service providers listed in `bootstrap/providers.php`:

```php
return [
    AppServiceProvider::class,
    FortifyServiceProvider::class,
];
```

- **`AppServiceProvider` (`app/Providers/AppServiceProvider.php`):** Registers all 12 authorization Gates (e.g., `manage-books`, `manage-borrowing`, `request-physical-borrowing`) and configures production defaults (immutable `CarbonImmutable` dates, strict password rules in production, and prohibiting destructive database commands in production).
- **`FortifyServiceProvider` (`app/Providers/FortifyServiceProvider.php`):** Configures user creation, password resets, active-account login verification (`$user->isActive()`), Inertia authentication views, and rate limiting for login, two-factor authentication, and passkeys.

---

### 3.4 Route Resolution: `routes/web.php`

Once bootstrapping finishes, Laravel matches the incoming URL against `routes/web.php`. For example, line 15 defines the public landing page:

```php
Route::inertia('/', 'welcome')->name('home');
```

- Matches `GET /` and instructs Inertia to render the `welcome` React page component.
- `->name('home')` assigns a stable internal route name used by Laravel and Wayfinder to generate URLs safely.

---

## 4. End-to-End Request Flow (`GET /`)

The diagram below traces an initial browser visit to `http://localhost:8000/`:

```mermaid
flowchart TD
    A["Browser sends GET /"] --> B["public/index.php\nLoads vendor/autoload.php & captures Request"]
    B --> C["bootstrap/app.php & bootstrap/providers.php\nRegisters routes, middleware & service providers"]
    C --> D["routes/web.php\nMatches '/' -> Inertia page 'welcome'"]
    D --> E["Web Middleware Stack\nHandleInertiaRequests attaches shared props"]
    E --> F["resources/views/app.blade.php\nRenders root HTML shell with Inertia mount point"]
    F --> G["resources/js/app.tsx\nInitializes React via createInertiaApp()"]
    G --> H["resources/js/pages/welcome.tsx\nRenders PLP Library Landing Page"]
```

### Ordering Constraint
`bootstrap/app.php` **always** executes before route matching in `routes/web.php`. Laravel cannot inspect any route until `bootstrap/app.php` registers `routes/web.php` during bootstrapping.

---

## 5. Server-to-Client Handoff (Inertia.js)

On the first full page visit, Laravel renders the root Blade shell (`resources/views/app.blade.php`), which loads the compiled Vite assets and mounts Inertia:

```html
@vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
<x-inertia::head>
    <title>{{ config('app.name', 'Laravel') }}</title>
</x-inertia::head>
...
<body class="font-sans antialiased">
    <x-inertia::app />
</body>
```

1. **Dynamic Page Resolution:** When Laravel renders `'welcome'`, `{$page['component']}` resolves to `resources/js/pages/welcome.tsx`.
2. **Client Initialization (`resources/js/app.tsx`):** `createInertiaApp(...)` selects the appropriate layout wrapper (`null` for `welcome`, `AuthLayout` for `auth/*`, `[AppLayout, SettingsLayout]` for `settings/*`, and `AppLayout` for all other pages) and mounts the React component.
3. **Consuming Server Props (`resources/js/pages/welcome.tsx`):**
   ```tsx
   export default function Welcome() {
       const { auth } = usePage().props;
       const isAuthenticated = Boolean(auth?.user);
   ```
   The React component reads `auth` directly from the props shared by `HandleInertiaRequests` on the backend to determine whether to display login controls or dashboard links.

---

## 6. Unmatched Routes (`404 Not Found`)

If a requested URL does not match any definition in `routes/web.php` or `routes/settings.php`:
1. `public/index.php` and `bootstrap/app.php` **still execute normally**.
2. Laravel boots, inspects all registered routes, determines no route matches the URL, and generates an **HTTP 404 Not Found** response.

---

## 7. Quick Reference

| Concern | File Path |
| :--- | :--- |
| HTTP entry point | `public/index.php` |
| Framework wiring (routes, middleware, exceptions) | `bootstrap/app.php` |
| Service provider registry | `bootstrap/providers.php` |
| Authorization Gates & app defaults | `app/Providers/AppServiceProvider.php` |
| Authentication & rate-limiting setup | `app/Providers/FortifyServiceProvider.php` |
| Web route definitions | `routes/web.php`, `routes/settings.php` |
| Shared Inertia props middleware | `app/Http/Middleware/HandleInertiaRequests.php` |
| Root HTML template | `resources/views/app.blade.php` |
| Frontend React/Inertia entry point | `resources/js/app.tsx` |
