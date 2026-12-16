# PLBS Request–Response Lifecycle (Laravel, Inertia.js & Wayfinder)

This document explains how HTTP requests travel from the React frontend to the Laravel backend and back in the **PLP Library Borrowing System (PLBS)**, including HTTP methods, Route Model Binding, Dependency Injection, Inertia.js response modes, the `POST → Redirect → GET` pattern, flash notifications, error handling, and Laravel Wayfinder.

---

## 1. HTTP Methods (Action Verbs)

Every HTTP request carries a method indicating the intended operation on a resource:

| HTTP Method | Meaning | Typical Backend Response | PLBS Example |
| :--- | :--- | :--- | :--- |
| **`GET`** | Read-only data retrieval (safe to refresh) | `Inertia::render(...)`, JSON, or PDF stream | `GET /books/5` (view book details) |
| **`POST`** | Create a new record or trigger a state change | `RedirectResponse` (`return back()`) | `POST /books/5/borrow-requests` (submit borrow request) |
| **`PUT` / `PATCH`** | Update an existing record | `RedirectResponse` | `PATCH /borrower/requests/{borrowingRequest}/cancel` |
| **`DELETE`** | Remove or archive a record | `RedirectResponse` | `DELETE /librarian/books/{book}` (archive book) |

---

## 2. Inertia.js Response Modes

Inertia.js operates in two modes depending on whether the browser is loading the application for the first time or navigating inside the running app:

1. **Initial Page Visit (Full HTML):**
   - Triggered when a user types a URL directly or performs a full browser refresh.
   - Laravel renders `resources/views/app.blade.php` (full HTML document + CSS/JS assets) and embeds the initial React component name and props.
2. **Subsequent Inertia Navigation (`X-Inertia: true`):**
   - Triggered when a user clicks an Inertia `<Link>` or submits a request via `router.post()` / `router.patch()` / `router.delete()`.
   - Inertia sends the `X-Inertia: true` request header.
   - Instead of returning HTML, Laravel returns a **lightweight JSON payload** containing only the target React component name and its updated props. React swaps the UI in place without a full browser reload.

---

## 3. Core Laravel Controller Mechanisms

### 3.1 Route Parameters & Route Model Binding

Routes can declare dynamic URL placeholders such as `{book}`:

```php
// routes/web.php
Route::post('books/{book}/borrow-requests', [CirculationController::class, 'submit'])
    ->middleware('can:request-physical-borrowing')
    ->name('books.requests.store');
```

When the controller method type-hints an Eloquent model matching the parameter name (`Book $book`), Laravel's **Route Model Binding** automatically:
1. Reads `{book}` from the URL (e.g., `5` from `/books/5/borrow-requests`).
2. Queries PostgreSQL for the matching `Book` record (`SELECT * FROM books WHERE id = 5`).
3. Passes the loaded `Book` instance directly into the controller.
4. Throws a `ModelNotFoundException`—automatically converted into an **HTTP 404 Not Found** response—before the controller runs if no matching record exists.

### 3.2 Dependency Injection (DI)

Controller methods can type-hint framework objects (`Request`) and application services (`BorrowingService`) in their method signature:

```php
// app/Http/Controllers/CirculationController.php
public function submit(Request $request, Book $book, BorrowingService $borrowing): RedirectResponse
```

Laravel's service container automatically instantiates `BorrowingService` (along with its own dependency, `InventoryService`) and injects it into `submit()`. Controllers do not manually instantiate service classes with `new`.

---

## 4. Mutation Pattern: `POST → Redirect → GET`

In PLBS, write operations (`POST`, `PUT`, `PATCH`, `DELETE`) **never** render an Inertia page directly. Instead, they follow the **POST → Redirect → GET** pattern:

1. The browser sends a mutation (`POST /books/5/borrow-requests`).
2. The backend validates the request, executes business logic in PostgreSQL, and optionally attaches a one-time **flash message**.
3. The backend returns an HTTP redirect (`return back();`), pointing the browser back to `GET /books/5`.
4. Inertia follows the redirect automatically via `GET /books/5` (`X-Inertia: true`) and refreshes the page props.

> **Why this pattern matters:** If the browser remained on a `POST` response and the user pressed **Refresh (F5)**, the browser would re-submit the `POST` request and create a **duplicate** record. Redirecting to a `GET` route guarantees that refreshing the page only performs a safe read.

---

## 5. Controller Implementation: Success & Error Paths

In `app/Http/Controllers/CirculationController.php`, all borrowing mutations delegate to a shared `perform()` helper:

```php
public function submit(Request $request, Book $book, BorrowingService $borrowing): RedirectResponse
{
    return $this->perform(
        fn () => $borrowing->submitRequest($request->user(), $book),
        'Borrowing request submitted.',
        action: [
            'label' => 'View my requests',
            'href' => route('borrower.requests.index', absolute: false),
        ],
    );
}
```

```php
private function perform(callable $operation, string $message, string $field = 'request', ?array $action = null): RedirectResponse
{
    try {
        $operation();
    } catch (DomainException $error) {
        throw ValidationException::withMessages([$field => $error->getMessage()]);
    }

    Inertia::flash('toast', [
        'type' => 'success',
        'message' => $message,
        ...($action !== null ? ['action' => $action] : []),
    ]);

    return back();
}
```

### Success Path
1. `$operation()` executes `$borrowing->submitRequest(...)` without error.
2. `Inertia::flash('toast', [...])` attaches a one-time notification payload (including `type`, `message`, and optional `action` link) to the response.
3. `return back()` redirects to the previous URL so Inertia refreshes the page props and triggers the frontend `onSuccess` callback.

### Business Rule Error Path
1. If a domain rule fails (for example, the borrower already has an open request for the book or no physical copies are available), `BorrowingService` throws a `DomainException`.
2. `perform()` catches the `DomainException` and throws a Laravel `ValidationException`.
3. Because `throw` exits the method immediately, `Inertia::flash('toast', ...)` **does not run**.
4. Laravel redirects back with validation errors, which Inertia delivers to the frontend's `onError` callback.

---

## 6. End-to-End Request–Response Flow

The diagram below traces a borrower clicking **"Confirm request"** on `/books/5`:

```mermaid
flowchart TD
    A["React Component\nborrow-request-action.tsx\nrouter.post('/books/5/borrow-requests')"] --> B["Laravel Bootstrap & Middleware\nweb -> auth -> active -> can:request-physical-borrowing"]
    B --> C["Route Model Binding & DI\nFetches Book #5 & injects BorrowingService"]
    C --> D["CirculationController::submit() -> perform()\nCalls BorrowingService::submitRequest()"]
    D --> E{"Business Rules Valid?"}
    E -- "Yes" --> F["Insert pending row in PostgreSQL\nborrowing_requests table"]
    F --> G["Inertia::flash('toast', ...)\nreturn back() (Redirect to GET /books/5)"]
    G --> H["Inertia reloads GET /books/5 (JSON)\nuseFlashToast() shows success toast\nonSuccess closes dialog"]
    E -- "No (DomainException)" --> I["perform() throws ValidationException\n(Inertia::flash is NOT reached)"]
    I --> J["Inertia returns validation errors\nonError displays AlertError in dialog"]
```

---

## 7. Frontend Integration

### 7.1 Dispatching the Mutation (`resources/ts/components/borrowing/borrow-request-action.tsx`)

```tsx
const handleConfirmRequest = () => {
    if (!canRequestPhysical || processing) return;

    setErrors([]);
    const targetUrl = submitUrl ?? `/books/${book.id}/borrow-requests`;

    router.post(
        targetUrl,
        {},
        {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: () => setConfirmOpen(false),
            onFinish: () => setProcessing(false),
            onError: (serverErrors) => {
                const messages = Object.values(serverErrors).filter(
                    (msg): msg is string => Boolean(msg),
                );
                setErrors(
                    messages.length > 0
                        ? messages
                        : ['Unable to submit borrowing request.'],
                );
            },
        },
    );
};
```

- `preserveScroll: true` preserves the user's vertical scroll position across the Inertia reload.
- `onStart` / `onFinish` manage button loading state to prevent duplicate clicks.
- `onSuccess` runs only when no validation errors occurred.
- `onError` receives messages from `ValidationException` and renders them inside `<AlertError>`.

### 7.2 Consuming Backend Flash Toasts (`resources/ts/hooks/use-flash-toast.ts`)

```ts
export function useFlashToast(): void {
    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            toast[data.type](
                data.message,
                data.action
                    ? {
                          action: {
                              label: data.action.label,
                              onClick: () => router.visit(data.action!.href),
                          },
                      }
                    : undefined,
            );
        });
    }, []);
}
```

Any controller calling `Inertia::flash('toast', [...])` automatically triggers a Sonner toast notification globally through this hook.

---

## 8. Type-Safe Frontend Routing with Laravel Wayfinder

**Laravel Wayfinder** (configured via `@laravel/vite-plugin-wayfinder` in `vite.config.ts`) inspects `routes/web.php` and automatically generates TypeScript route helpers under `resources/ts/routes/` and `resources/ts/actions/`.

For example, `routes/web.php` line 78 automatically generates `resources/ts/routes/books/requests/index.ts`:

```ts
export const store = (
    args: { book: number | { id: number } } | [book: number | { id: number }] | number | { id: number },
    options?: RouteQueryOptions,
): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
});

store.definition = {
    methods: ['post'],
    url: '/books/{book}/borrow-requests',
} satisfies RouteDefinition<['post']>;
```

- **Auto-generated:** Do not edit files inside `resources/ts/routes/` or `resources/ts/actions/` manually.
- **Purpose:** Keeps URLs, route parameters (`{book}`), and HTTP methods (`post`) synchronized between PHP routes and TypeScript code at compile time.

---

## 9. Quick Reference

| Concern | Implementation |
| :--- | :--- |
| Read endpoints (`GET`) | Return `Inertia::render('page/path', [...props])` |
| Write endpoints (`POST`/`PUT`/`PATCH`/`DELETE`) | Execute Service → `Inertia::flash('toast', ...)` → `return back()` |
| Missing route model (`{book}`) | Automatic `ModelNotFoundException` → HTTP `404 Not Found` |
| Business rule violation | `BorrowingService` throws `DomainException` → `perform()` throws `ValidationException` → React `onError` |
| Global toast notifications | Backend `Inertia::flash('toast', ...)` → Frontend `resources/ts/hooks/use-flash-toast.ts` |
| Auto-generated TS route helpers | `resources/ts/routes/` and `resources/ts/actions/` (Laravel Wayfinder) |
