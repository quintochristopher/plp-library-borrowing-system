# PLBS Frontend Architecture

This is the master guide to the frontend of the PLP Library Borrowing System. It explains what each layer does, why it exists, and how to follow a screen from its URL to the data it shows. All paths are relative to `my-app`.

For click-by-click walkthroughs, see [Frontend User Flows](frontend-user-flows.md).

The guide describes the current checkout. Older plans may refer to `resources/js`, a single dashboard page, or librarian reporting routes. The current source uses `resources/ts`, separate student and staff dashboard screens, and administrator permissions for library-wide physical history and reports.

## Contents

1. [The mental model](#1-the-mental-model)
2. [Where the code lives](#2-where-the-code-lives)
   - [File and function reference](#file-and-function-reference)
3. [How a page opens and updates](#3-how-a-page-opens-and-updates)
4. [Layouts, navigation, and roles](#4-layouts-navigation-and-roles)
5. [Feature map and workflows](#5-feature-map-and-workflows)
   - [Worked example: request, approve, release, and return a book](#worked-example-request-approve-release-and-return-a-book)
6. [Data, state, and feedback](#6-data-state-and-feedback)
7. [Design system and accessibility](#7-design-system-and-accessibility)
8. [Development and troubleshooting](#8-development-and-troubleshooting)
9. [How to extend the frontend](#9-how-to-extend-the-frontend)
10. [Presentation explanation](#10-presentation-explanation)

## 1. The mental model

PLBS is a Laravel application with a React frontend connected through Inertia. **Laravel decides which screen a user may open and supplies its data. React turns that data into an interface and sends the user's actions back to Laravel.** Inertia connects the two so the site can navigate between screens without a full browser reload on every link click. The application can use server-generated HTML through the configured SSR entry when SSR is enabled.

```mermaid
flowchart LR
    Browser["Browser URL or user action"] --> Route["Laravel route and access checks"]
    Route --> Controller["Controller validates, queries, or calls a service"]
    Controller --> Inertia["Inertia page name and props"]
    Inertia --> Page["React page and layout"]
    Page --> Components["Feature components and shared UI"]
    Components --> Browser
```

For example, the catalog search field belongs to React. The search query travels to Laravel in the URL. Laravel decides which books match and calculates their availability. React displays the returned results. This division lets a reload reproduce the same search and keeps availability consistent with circulation and inventory.

| Technology | What it does in PLBS | Why it matters |
| --- | --- | --- |
| Laravel and Blade | Resolve routes, check sessions and access, supply data, handle writes, and serve the initial HTML shell. | Keeps permissions and library rules tied to the persisted data. |
| Inertia | Connects Laravel responses to React pages. Provides navigation, forms, shared props, and progress feedback. | Lets server routes drive the interface while keeping navigation interactive. |
| React and TypeScript | Compose screens from reusable components and describe expected data shapes. | Helps detect mismatched fields during development and keeps similar screens consistent. |
| Vite+ and Wayfinder | Build frontend assets and generate typed links and form actions from Laravel route definitions. | Keeps route helpers aligned with PHP routes and supports rapid local editing. |
| Tailwind CSS, Radix UI, Lucide, and Sonner | Provide theme utilities, interaction primitives, icons, and toast feedback. | Give forms, menus, dialogs, and feedback a common visual language. |
| Recharts | Renders chart series in staff dashboards and digital usage analytics. | Makes server-calculated trends and comparisons easier to read. |

## 2. Where the code lives

| Location | Purpose and what to look for |
| --- | --- |
| [`resources/ts/app.tsx`](../../resources/ts/app.tsx) | Frontend entry. Creates the Inertia app, chooses default layouts, configures page titles and progress, and installs the tooltip and toast providers. |
| [`resources/views/app.blade.php`](../../resources/views/app.blade.php) | Initial HTML. Loads the stylesheet, frontend entry and requested page through Vite, sets up the Inertia mount, and applies the initial dark preference. |
| [`resources/ts/pages/`](../../resources/ts/pages/) | Top-level screens selected by Laravel. Pages read props, coordinate navigation or submissions, and assemble feature components. |
| [`resources/ts/components/`](../../resources/ts/components/) | Reusable interfaces. Domain folders cover accounts, books, borrowing, inventory, dashboards, reports, digital analytics, and the landing page. `components/ui` holds shared primitives and `components/forms` holds reusable field and error wrappers. |
| [`resources/ts/layouts/`](../../resources/ts/layouts/) | Shared shells for authenticated screens, public authentication flows, and settings subnavigation. |
| [`resources/ts/hooks/`](../../resources/ts/hooks/) and [`resources/ts/lib/`](../../resources/ts/lib/) | Reusable browser behavior and utilities such as appearance, mobile navigation, current URL, clipboard, debounced search, flash toasts, and class merging. |
| [`resources/ts/types/`](../../resources/ts/types/) | TypeScript contracts for auth, navigation, books, borrowing, copies, dashboards, reports, and analytics. `global.d.ts` describes shared Inertia props. |
| [`resources/css/app.css`](../../resources/css/app.css) and [`public/assets/`](../../public/assets/) | Theme variables, typography, animation, and repository assets such as logos and landing imagery. |
| [`routes/web.php`](../../routes/web.php), [`routes/settings.php`](../../routes/settings.php), and [`app/Http/Controllers/`](../../app/Http/Controllers/) | The frontend's server boundary. Check these to find the actual URL, HTTP method, access rules, and props or file response. |
| [`vite.config.ts`](../../vite.config.ts), [`tsconfig.json`](../../tsconfig.json), and [`package.json`](../../package.json) | Build settings, React and Inertia plugins, type checking, and scripts. Both Vite and TypeScript resolve `@/` to `resources/ts/`. |

`resources/ts/routes`, `resources/ts/actions`, and `resources/ts/wayfinder` are generated and ignored by Git. Change the PHP route or controller and regenerate helpers through the project tooling if a helper needs to change. Compiled browser assets go under `public/build`. The Vite configuration points Inertia SSR at the same `resources/ts/app.tsx` entry.

### File and function reference

Source paths below are relative to `my-app`. This reference covers the files you are most likely to open when tracing a screen or making a change. In TypeScript, a component renders UI, a hook shares state or browser behavior, and a type describes the data that crosses a boundary.

#### Application entry and navigation

| File | Main functions or components | What the file owns and when to edit it |
| --- | --- | --- |
| [`resources/views/app.blade.php`](../../resources/views/app.blade.php) | Inertia mount, Vite directives, initial appearance script | Supplies the first HTML document, loads the frontend assets, and applies the initial theme. Start here for startup HTML or a theme flash before React mounts. |
| [`resources/ts/app.tsx`](../../resources/ts/app.tsx) | `createInertiaApp()`, `layout` and `withApp` callbacks | Starts React through Inertia. The layout callback selects the shell for each page family, and the wrapper installs providers such as tooltips and toasts. Edit here for app-wide startup or layout defaults. |
| [`resources/ts/layouts/app-layout.tsx`](../../resources/ts/layouts/app-layout.tsx) and [`app/app-sidebar-layout.tsx`](../../resources/ts/layouts/app/app-sidebar-layout.tsx) | `AppLayout()`, `AppSidebarLayout()` | Pass page content and metadata such as `headerHeading`, breadcrumbs, and back links to the authenticated sidebar shell. Start here if a layout prop reaches the page but never reaches the header. |
| [`resources/ts/components/app-sidebar.tsx`](../../resources/ts/components/app-sidebar.tsx) | `AppSidebar()` | Builds the navigation from shared session data and authorized destinations. Edit here to change how links are grouped or displayed. Check the Laravel route and Gate when access itself needs to change. |
| [`resources/ts/components/app-sidebar-header.tsx`](../../resources/ts/components/app-sidebar-header.tsx) | `AppSidebarHeader()` | Renders the top bar, including page headings, breadcrumbs, and borrower notifications. Edit the page's layout metadata to change a single page title. Edit this component for a shared top-bar change. |
| [`app/Http/Middleware/HandleInertiaRequests.php`](../../app/Http/Middleware/HandleInertiaRequests.php) | `share()` | Supplies the shared session props used by layouts and pages. Trace this method when the signed-in user, an ability flag, or an authorized destination looks wrong. |
| [`vite.config.ts`](../../vite.config.ts) and [`tsconfig.json`](../../tsconfig.json) | Vite plugins and TypeScript compiler options | Configure asset builds, Inertia, Wayfinder, and the `@/` import alias. Inspect these files for build or import-resolution problems. Generated route helpers come from the Laravel routes. |

#### Page files and their feature components

| File | Main functions or components | What the file owns and when to edit it |
| --- | --- | --- |
| [`resources/ts/pages/books/index.tsx`](../../resources/ts/pages/books/index.tsx) | `BooksIndex()` | Assembles the catalog from the server's books and filter props. Start here for catalog search controls, display-mode coordination, and the placement of book cards or list rows. |
| [`resources/ts/pages/student/dashboard.tsx`](../../resources/ts/pages/student/dashboard.tsx) and [`pages/staff/dashboard.tsx`](../../resources/ts/pages/staff/dashboard.tsx) | `StudentDashboard()`, `StaffDashboardPage()` | Compose the borrower and staff dashboards from `dashboardData`. Edit the page or its child component for presentation. Trace the supplying controller for a wrong count or missing metric. |
| [`resources/ts/pages/admin/accounts/requests.tsx`](../../resources/ts/pages/admin/accounts/requests.tsx) | `ProfileChangeRequests()`, `ProfileChangeRequests.layout()` | Renders the Data change requests tabs and review interface. The layout callback passes the title and description through `AppLayout` to `AppSidebarHeader`. Change that callback to edit this page's top-bar text. |
| [`resources/ts/pages/admin/reports/borrowing.tsx`](../../resources/ts/pages/admin/reports/borrowing.tsx) and [`pages/admin/reports/inventory.tsx`](../../resources/ts/pages/admin/reports/inventory.tsx) | `AdminBorrowingReport()`, `AdminInventoryReport()` | Combine the applied filters, report summaries, paginated rows, and PDF action. Edit the appropriate page to change its toolbar, section order, or the filters listed in the export dialog. |
| [`resources/ts/components/reports/report-period-filter.tsx`](../../resources/ts/components/reports/report-period-filter.tsx) | `ReportPeriodFilter()` | Defines the borrowing report's start and end date fields and passes them to the shared form. Edit here for the field labels or widths. Date filtering rules also live on the server. |
| [`resources/ts/components/reports/report-query-form.tsx`](../../resources/ts/components/reports/report-query-form.tsx) | `ReportQueryForm()`, internal `apply()` | Renders shared filter controls and Clear filters. `apply()` reads the form, checks date order, debounces search, and issues an Inertia GET visit. Check other callers when changing this shared behavior. |
| [`resources/ts/components/reports/results-pagination.tsx`](../../resources/ts/components/reports/results-pagination.tsx) | `ResultsPagination()` | Renders report page navigation from the server's previous and next URLs. If a filter disappears while paging, inspect the URLs returned by Laravel. |
| [`resources/ts/components/reports/generate-library-report-dialog.tsx`](../../resources/ts/components/reports/generate-library-report-dialog.tsx) | `GenerateLibraryReportDialog()` | Displays the applied filters, opens the inline PDF in a new tab, and links to the download. Edit here for wording and actions shared by both physical reports. |
| [`app/Http/Controllers/LibraryReportingController.php`](../../app/Http/Controllers/LibraryReportingController.php) and [`resources/views/reports/library-report-pdf.blade.php`](../../resources/views/reports/library-report-pdf.blade.php) | `borrowingReport()`, `inventoryReport()`, and their corresponding `*ReportPdf()` actions | The controller shares filtering and aggregate logic between the Inertia pages and PDFs. The web tables paginate, and the PDFs include every matching row. Edit the controller for totals or filter semantics and the Blade template for the printed layout. |
| [`resources/ts/pages/staff/digital-usage-analytics.tsx`](../../resources/ts/pages/staff/digital-usage-analytics.tsx) and [`components/digital-analytics/generate-report-dialog.tsx`](../../resources/ts/components/digital-analytics/generate-report-dialog.tsx) | `DigitalUsageAnalyticsPage()` and the digital report dialog | Assemble digital metrics and charts and let staff configure the digital PDF export. The export goes to `DigitalUsageAnalyticsController::exportPdf()`. |
| [`resources/ts/pages/settings/appearance.tsx`](../../resources/ts/pages/settings/appearance.tsx) | `Appearance()` | Renders appearance controls for theme, accent, text size, and staff table spacing. Edit here to change the settings screen. Follow the appearance hook to change how those settings take effect. |

#### Shared hooks, styles, and contracts

| File | Main functions or exports | What the file owns and when to edit it |
| --- | --- | --- |
| [`resources/ts/hooks/use-appearance.tsx`](../../resources/ts/hooks/use-appearance.tsx) | `initializeTheme()`, `useAppearance()`, `useAppearancePreferences()` | Initializes the theme and exposes appearance preferences to React. Start here when a preference saves incorrectly or the page root fails to reflect it. |
| [`resources/ts/hooks/use-debounced-page-search.ts`](../../resources/ts/hooks/use-debounced-page-search.ts) | `useDebouncedPageSearch()` | Coordinates delayed search visits on screens that use the hook. The report form has its own `apply()` logic, so check what a page imports before changing shared search behavior. |
| [`resources/ts/hooks/use-current-url.ts`](../../resources/ts/hooks/use-current-url.ts) | `useCurrentUrl()` | Provides URL matching helpers for active navigation. Start here when a link highlights on the wrong page. |
| [`resources/ts/hooks/use-flash-toast.ts`](../../resources/ts/hooks/use-flash-toast.ts) | `useFlashToast()` | Connects server flash feedback to the toaster. Check the controller's flash response when feedback is missing after a save or approval. |
| [`resources/ts/components/ui/`](../../resources/ts/components/ui/) and [`resources/css/app.css`](../../resources/css/app.css) | Shared primitives and CSS theme tokens | Use a primitive's variants or edit its caller for a screen-specific change. Change a primitive or semantic color token when the change should apply to every screen using it. |
| [`resources/ts/types/reporting.ts`](../../resources/ts/types/reporting.ts) and [`resources/ts/types/global.d.ts`](../../resources/ts/types/global.d.ts) | Report props, filters and row types, and shared Inertia declarations | Describe what React expects from Laravel. Update the matching type when adding or changing a serialized field, then check the components that read it. |

## 3. How a page opens and updates

1. **The browser requests a URL.** Laravel matches it to a route. Middleware checks authentication, account status, and any required role or ability.
2. **The controller prepares the response.** It validates input, performs any necessary query or service call, and returns a page name and props. For instance, `Inertia::render('books/index', [...])` selects `resources/ts/pages/books/index.tsx`.
3. **Inertia combines shared and page-specific data.** Shared props include the session user, capability flags, authorized destinations, and sidebar preference. Catalog results and other feature records are supplied by the page's controller.
4. **The React page renders.** The selected layout adds the surrounding navigation. The page passes relevant props to cards, tables, filters, forms, or charts.
5. **Actions return to the server.** `Link` visits a page, `router.get()` refreshes query results, and Inertia `Form` or `useForm` submits a write. Laravel returns validation feedback or redirects to a fresh page response. The next render reflects what the server accepted.

**Example: follow the catalog from URL to row.** `GET /books` enters `CatalogController::index`. That method prepares the filtered, paginated books and supporting props. `pages/books/index.tsx` coordinates search and display mode. The catalog toolbar and book cards or list render those props, and `BookAvailabilityBadge` displays the availability values. If the number is wrong, trace the controller's count or copy state first. If the number is right but looks wrong, trace the badge and the props passed to it.

Some endpoints return a different response type. The borrower notification bell fetches JSON. The catalog PDF endpoints stream stored files, while Digital Analytics, Borrowing Reports, and Inventory Reports generate PDFs on the server. These requests use browser links, an iframe, or `fetch`, depending on the interaction.

## 4. Layouts, navigation, and roles

`app.tsx` gives `welcome` its own public layout, sends `auth/*` through the split authentication layout, wraps `settings/*` in the application and settings layouts, and gives other pages the main sidebar layout. `AppShell` initializes the sidebar preference. `AppSidebarHeader` renders page breadcrumbs or headings, and includes the borrower notification bell for the relevant user. A page can provide layout metadata such as breadcrumbs or a back link.

The [Inertia middleware](../../app/Http/Middleware/HandleInertiaRequests.php) shares capabilities and destinations. The sidebar uses them to decide which links to show. The [route definitions](../../routes/web.php), [Gates](../../app/Providers/AppServiceProvider.php), and controller queries enforce access, including when a user types a URL manually. The controller must scope private data before serialization because Inertia props can be read in the browser even if a component hides them.

| Role | Main areas in the current checkout |
| --- | --- |
| Guest | Public landing page, registration and pending approval, login, password recovery, and authentication challenges when applicable. |
| Active borrower | Student dashboard, catalog and available digital materials, physical borrowing requests, personal history, borrowing notifications, and personal settings. History and notifications are scoped to the signed-in borrower. |
| Active librarian | Staff dashboard, borrower management, catalog and its permitted management actions, request review and circulation, physical copy inventory, digital usage analytics, and settings. |
| Active administrator | Staff dashboard with additional analytics, account management and profile change review, catalog authoring and restoration, category management, request review and circulation, library-wide history and physical reports, digital usage analytics, and settings. |

The named `dashboard` route dispatches users to `/student` or `/staff`. A URL prefix is a naming convention. For example, both staff roles can enter the circulation routes under `/librarian`, while `/admin/reports` requires the administrator ability. Both staff roles can manage the book list and archive titles. Creating, editing, and restoring titles is reserved for administrators, and physical copy management uses a separate librarian Gate.

## 5. Feature map and workflows

### Public site, accounts, and settings

The landing page is assembled from `components/landing` sections. It uses the presence of a session user to choose calls to action. Authentication screens live under `pages/auth`; Laravel Fortify selects their views and handles authentication operations. Pending approval is a real account state surfaced through its own page. Settings allow users to manage their profile, avatar, appearance, password, and supported account security features such as passkeys and two-factor authentication.

Profile edits and avatar uploads are separate flows. Profile details can generate a change request for administrator review. Avatar uploads use a dedicated endpoint. Administrator account management and librarian borrower management reuse account presentation where appropriate, with different routes and permitted actions. See [account management UI](../account-management-ui.md), the [Fortify provider](../../app/Providers/FortifyServiceProvider.php), and [settings routes](../../routes/settings.php).

### Catalog and digital reading

The catalog lives in `pages/books`. `components/books` contains the search toolbar, cover presentation, detail view, availability badge, title form, and PDF viewer. The catalog browse and detail pages are for authenticated, active users. A librarian or administrator can use the management list within their permissions. Archiving changes title visibility and borrowability while preserving the catalog record.

Borrowers request temporary viewing access from the book detail page and track it under **My Requests → Digital Requests**. Staff review requests under **Digital Borrowing → Borrowing Requests**. Approval grants viewing access until the expiry time, and Laravel checks access when the reader opens the protected PDF preview. The preview records digital usage for analytics. Covers use public assets or URLs. When editing a book with files, the form submits multipart data using POST with `_method=put`. Normal edits can use PUT. See [media setup](../book-media-local-setup.md) and [upload troubleshooting](../file-upload-troubleshooting.md).

### Requests, pickup, release, and return

The borrower follows the request in **My Requests**. Staff review requests in **Borrowing Requests** and handle pickup and returns in **Circulation**. Three records matter: the request starts the process, the physical copy is the item being reserved and handed out, and the borrowing transaction is the loan created at release.

A standalone `pages/librarian/overdue/index.tsx` file remains in the source. The current named overdue route redirects to the Return tab in Circulation with the overdue filter applied.

#### Worked example: request, approve, release, and return a book

Suppose a borrower opens book **42**, which has one available physical copy with accession number **PLP-0042**. The IDs below are illustrative. The application generates the request and transaction IDs as the workflow progresses. The POST routes are defined in [`routes/web.php`](../../routes/web.php). The borrower must pass `request-physical-borrowing`. Approval, release, and return require `manage-borrowing`, which both active librarians and administrators can use.

##### 1. The borrower requests book 42

1. **Open the book.** `CatalogController::show()` loads the title and availability, checks for an existing open request from the signed-in borrower, and returns the `books/show` Inertia page with its `borrowing` props. `BooksShow` passes those props to `BorrowRequestAction`. [Catalog controller](../../app/Http/Controllers/CatalogController.php) · [Book detail page](../../resources/ts/pages/books/show.tsx)
2. **Click Request physical copy and confirm.** In `BorrowRequestAction`, `handleOpenConfirm()` opens the confirmation dialog. `handleConfirmRequest()` calls Inertia `router.post()` with an empty body at `POST /books/42/borrow-requests`. The book comes from the URL and the borrower comes from the authenticated session. [Request action](../../resources/ts/components/borrowing/borrow-request-action.tsx)
3. **Save a pending request.** `CirculationController::submit()` calls `BorrowingService::submitRequest()`. The service checks for a duplicate open request and uses `InventoryService::hasAvailableCopy()` to verify availability. It creates request **108** with status **Pending**. The copy remains **Available** and no loan exists yet. The success toast links to **My Requests**, where `CirculationController::borrowerRequests()` loads the current user's requests. [Circulation controller](../../app/Http/Controllers/CirculationController.php) · [Borrowing service](../../app/Services/BorrowingService.php) · [My Requests page](../../resources/ts/pages/borrower/requests/index.tsx)

##### 2. Staff approve request 108

1. **Review the pending request.** `CirculationController::staffRequests()` supplies the staff queue, which defaults to pending requests. In `LibrarianRequestsIndex`, the `BorrowRequestTable` approve callback selects request **108** and opens `RequestReviewDialog`. On confirmation, `handleConfirmReview()` calls `router.post()` at `POST /librarian/requests/108/approve`. [Staff requests page](../../resources/ts/pages/librarian/requests/index.tsx) · [Request table](../../resources/ts/components/borrowing/borrow-request-table.tsx) · [Review dialog](../../resources/ts/components/borrowing/request-review-dialog.tsx)
2. **Reserve a copy.** `CirculationController::approve()` calls `BorrowingService::approveRequest()`. The service rechecks that the request is pending and the title is active, selects a copy using `InventoryService::findFirstAvailableCopy()`, and calls `markCopyAsReserved()`. Request **108** becomes **Approved**, copy **PLP-0042** becomes **Reserved**, and the request gets the default **three-day pickup deadline**. Since this was the last available copy, it is excluded from the catalog's available count. The request now appears in the Release queue, with loan creation still ahead. [Circulation controller](../../app/Http/Controllers/CirculationController.php) · [Borrowing service](../../app/Services/BorrowingService.php) · [Inventory service](../../app/Services/InventoryService.php)

##### 3. Staff release the copy at the desk

1. **Open Circulation → Release.** `CirculationController::circulation()` queries ready-for-pickup requests and supplies `approvedRequests`. In `LibrarianCirculationIndex`, `openReleaseDialog()` prepares the form and opens `BookReleaseDialog`. When staff click **Confirm release**, `handleReleaseSubmit()` uses `releaseForm.post()` to send `copy_id` and `borrowing_days` to `POST /librarian/requests/108/release`. Leaving `copy_id` empty uses the reserved copy. [Circulation page](../../resources/ts/pages/librarian/circulation/index.tsx) · [Release dialog](../../resources/ts/components/borrowing/book-release-dialog.tsx)
2. **Create the loan.** `CirculationController::release()` validates the form and calls `BorrowingService::releaseBook()`. The service verifies the request is approved and unreleased, then creates transaction **207** with a due date **seven days after release**. It changes request **108** to **Released** and calls `InventoryService::markCopyAsBorrowed()` for the copy. If staff choose another available copy of the same title, the service frees the original reservation. Borrowing history can now show transaction **207**. [Circulation controller](../../app/Http/Controllers/CirculationController.php) · [Borrowing service](../../app/Services/BorrowingService.php)

##### 4. Staff record the return

1. **Open Circulation → Return.** `CirculationController::circulation()` supplies the selected set of active loans as `activeTransactions`. The `BorrowingTransactionTable` calls `openReturnDialog()` for loan **207**. Staff choose **Good**, optionally enter remarks, and submit `BookReturnForm`. `handleReturnSubmit()` sends `book_condition` and `remarks` via `returnForm.post()` to `POST /librarian/transactions/207/return`. The URL uses the **transaction ID** because the loan itself is being closed. [Transaction table](../../resources/ts/components/borrowing/borrowing-transaction-table.tsx) · [Return form](../../resources/ts/components/borrowing/book-return-form.tsx) · [Circulation page](../../resources/ts/pages/librarian/circulation/index.tsx)
2. **Close the loan and update the copy.** `CirculationController::recordReturn()` validates the condition and calls `BorrowingService::recordReturn()`. The service prevents a duplicate return and saves the receiver, timestamp, condition, and remarks on the transaction. It changes the loan to **Returned** and calls `InventoryService::markCopyAsReturned()`. Good makes the copy **Available**, while Damaged or Lost sets the corresponding copy status. The loan leaves the active Return queue. On the next catalog load, the Good copy counts as available again if the title is active. `BorrowingTransaction::toWorkflowData()` supplies the saved return date and condition for history. [Borrowing service](../../app/Services/BorrowingService.php) · [Condition-to-status mapping](../../app/Enums/BookCondition.php) · [Transaction model](../../app/Models/BorrowingTransaction.php) · [History controller](../../app/Http/Controllers/LibraryReportingController.php)

| After the action | Request 108 | Copy PLP-0042 | Loan 207 |
| --- | --- | --- | --- |
| Borrower submits | Pending | Available | No loan yet |
| Staff reject the pending request | Rejected | Available | No loan created |
| Borrower cancels while pending | Cancelled | Available | No loan created |
| Staff approve | Approved | Reserved | No loan yet |
| Pickup deadline passes without action | Approved | Still Reserved | No loan created |
| Borrower cancels after approval, before release | Cancelled | Available again | No loan created |
| Staff release the reserved copy | Released | Borrowed | Borrowed, with a due date |
| Staff record a Good return | Released | Available | Returned, with saved condition |

These write actions share `CirculationController::perform()`. On success it flashes a toast and redirects back, so the page reads the updated server props. If a business rule rejects the action, such as when another approval has already reserved the last copy, it converts the service's `DomainException` into an Inertia validation error that the relevant dialog or form can display. [Circulation controller](../../app/Http/Controllers/CirculationController.php) · [Toast hook](../../resources/ts/hooks/use-flash-toast.ts)

##### Sequence diagram

This diagram follows the same example, including the alternative paths for rejection and cancellation. Staff can reject a Pending request, and a borrower can cancel their own Pending or Approved request. Only an Approved request can already have a reservation. Cancelling it makes the assigned copy Available again if it is still Reserved. Inertia follows each successful redirect to load fresh page props. [Request card](../../resources/ts/components/borrowing/borrow-request-card.tsx) · [Borrowing service](../../app/Services/BorrowingService.php)

**If the borrower misses the pickup deadline, the copy does not become Available automatically.** The current code has no scheduled expiry, and `BorrowingRequest::scopeReadyForPickup()` filters by Approved status without checking the date. The request can therefore still appear in the pickup queue. `BorrowingService::releaseBook()` also has no deadline check, so staff can still release the copy if the other checks pass. If the borrower cancels instead, the existing cancellation path frees the assigned copy if it is still Reserved. [Request model](../../app/Models/BorrowingRequest.php) · [Borrowing service](../../app/Services/BorrowingService.php) · [Console routes](../../routes/console.php)

```mermaid
sequenceDiagram
    participant R as React page or dialog
    participant I as Inertia client
    participant L as Laravel controller and services
    participant D as Database

    rect rgba(37, 99, 235, 0.08)
        Note over R,D: 1. Borrower requests book 42
        R->>I: handleConfirmRequest calls router.post
        I->>L: POST /books/42/borrow-requests
        L->>D: submitRequest checks open requests and availability
        L->>D: Insert pending request 108
        D-->>L: Commit request
        L-->>I: Redirect back with success toast
        I->>L: GET book detail
        L->>D: Read title, availability, and open request
        L-->>I: Return Inertia page props
        I-->>R: Show Pending on the book detail page
    end

    alt Staff reject the pending request
        R->>I: handleConfirmReview calls router.post with an optional reason
        I->>L: POST /librarian/requests/108/reject
        L->>D: rejectRequest checks Pending and saves rejection details
        Note over L,D: No copy was reserved and no loan is created
        D-->>L: Commit request as Rejected
        L-->>I: Redirect back with success toast
        I->>L: GET staff request list
        L->>D: Read requests for the current filters
        L-->>I: Return refreshed request list
        I-->>R: Refresh the queue and close the review dialog
    else Borrower cancels while the request is pending
        R->>I: BorrowRequestCard calls cancellation.patch
        I->>L: PATCH /borrower/requests/108/cancel
        L->>L: Verify the signed-in borrower owns request 108
        L->>D: cancelRequest checks Pending and saves cancellation time
        Note over L,D: Pending requests have no reservation to release
        D-->>L: Commit request as Cancelled
        L-->>I: Redirect back with success toast
        I->>L: GET My Requests
        L->>D: Read the borrower's requests for the current filters
        L-->>I: Return refreshed personal request list
        I-->>R: Refresh My Requests
    else Staff approve the pending request
        Note over R,D: 2. Staff approve request 108
        R->>I: handleConfirmReview calls router.post
        I->>L: POST /librarian/requests/108/approve
        L->>D: approveRequest checks the request and selects an available copy
        L->>D: Reserve PLP-0042 and approve request 108 with a pickup deadline
        D-->>L: Commit approval and reservation
        L-->>I: Redirect back with success toast
        I->>L: GET staff request list
        L->>D: Read requests for the current filters
        L-->>I: Return refreshed request list
        I-->>R: Refresh the queue and close the review dialog
        opt Pickup deadline passes before release
            Note over R,D: Time passing triggers no request, expiry job, or database update
            Note over L,D: Request 108 stays Approved and copy PLP-0042 stays Reserved
            R->>I: Staff refresh the Release tab
            I->>L: GET /librarian/circulation?tab=release
            L->>D: readyForPickup selects Approved requests without a deadline filter
            D-->>L: Return request 108 with its past pickup date
            L-->>I: Return release queue props
            I-->>R: Request 108 remains in the pickup queue
        end
        alt Borrower cancels after approval and before release
            R->>I: BorrowRequestCard calls cancellation.patch
            I->>L: PATCH /borrower/requests/108/cancel
            L->>L: Verify the signed-in borrower owns request 108
            L->>D: cancelRequest checks Approved and locks the assigned copy
            opt PLP-0042 is still Reserved
                L->>D: markCopyAsAvailable changes PLP-0042 to Available
            end
            L->>D: Mark request 108 Cancelled and save cancellation time
            D-->>L: Commit cancellation and any copy change together
            L-->>I: Redirect back with success toast
            I->>L: GET My Requests
            L->>D: Read the borrower's requests for the current filters
            L-->>I: Return refreshed personal request list
            I-->>R: Refresh My Requests
            Note over R,D: No loan is created and the request leaves the pickup queue
        else Staff release the reserved copy
            Note over R,D: 3. Staff release the reserved copy
            R->>I: handleReleaseSubmit calls releaseForm.post
            I->>L: POST /librarian/requests/108/release
            L->>D: releaseBook checks the approved request and reserved copy
            L->>D: Create loan 207 with a due date and mark the copy Borrowed
            L->>D: Mark request 108 Released
            D-->>L: Commit loan, copy, and request changes
            L-->>I: Redirect back with success toast
            I->>L: GET Circulation Release tab
            L->>D: Read requests still awaiting pickup
            L-->>I: Return refreshed release queue
            I-->>R: Remove request 108 from the pickup queue
            Note over R,D: 4. Staff record a Good return
            R->>I: handleReturnSubmit calls returnForm.post
            I->>L: POST /librarian/transactions/207/return
            L->>D: recordReturn checks that loan 207 is open
            L->>D: Mark loan Returned and save the return date and condition
            L->>D: Mark copy PLP-0042 Available
            D-->>L: Commit loan and copy changes
            L-->>I: Redirect back with success toast
            I->>L: GET Circulation Return tab
            L->>D: Read active loans for the current filters
            L-->>I: Return refreshed active loans
            I-->>R: Remove loan 207 from the active Return queue
        end
    end
```

### Physical inventory

One catalog title can own several physical copies. An **accession number** identifies one copy. The per-title copy page registers copies and edits supported fields such as the accession number and repair flag. The librarian inventory screen shows copy status, condition, and overall totals, alongside a filtered and paginated list. Copy statuses include Available, Reserved, Borrowed, Damaged, and Lost. The condition display for current inventory is derived from copy status. A historical return condition comes from the transaction and can differ from a copy's present condition.

The inventory form leaves status transitions to circulation. The interface distinguishes a stored Available status from actual borrowability, which also depends on the title being active. A raw inventory count can therefore differ from how many copies can be requested in the catalog. See [copy controller](../../app/Http/Controllers/PhysicalBookCopyController.php) and [inventory service](../../app/Services/InventoryService.php).

### Dashboards, notifications, history, and reports

| Screen | What it presents | How it gets data |
| --- | --- | --- |
| `/student` | Personal request counts, ready-for-pickup items, due loans, recent requests, and new arrivals. | `StudentDashboardController` supplies `dashboardData`, scoped to the user for personal records. |
| `/staff` | Operational borrowing and inventory totals. Administrators also get analytics such as trends and most borrowed titles. | `DashboardController` supplies the common data and adds administrator analytics when allowed. |
| Borrower notification bell | Physical request and release updates, loan reminders, recorded returns, and digital submission, approval, and expiry. | `GET /borrower/notifications` returns borrower-scoped JSON. The bell refreshes on a timer, on focus or visibility changes, and after a digital request submission. Browser storage tracks seen and cleared items. |
| `/borrower/history` and `/admin/history` | Released physical loans and their return details. The personal screen includes personal summary tiles; the administrator view supports cross-borrower search. | `LibraryReportingController` scopes the query, applies filters to release dates and loan status, and paginates results. |
| `/admin/reports/borrowing` | Releases and returns in the chosen period, plus current outstanding and overdue counts. | Server totals cover the full dataset. Releases use `released_at`, returns use `returned_at`, and current metrics are independent of the period filter. |
| `/admin/reports/inventory` | Current copy totals for matching titles, including archived titles, and grouped title rows. | The server selects matching titles and aggregates their copies. A status filter selects titles with a copy in that status. It still counts all copies on those titles. This is a current snapshot. |
| `/staff/digital-borrowing` | Digital request review and usage analytics, including trends, ranked books, and activity rows. | Staff switch between **Borrowing Requests** and **Usage Analytics**. The analytics export uses [the digital report Blade template](../../resources/views/reports/digital-usage-pdf.blade.php). |

**Full notifications** expands the bell pane and fetches a paginated, 30-day timeline from `GET /borrower/notifications/history`. **Clear notifications** dismisses items in the compact view through browser storage. Active due and expiry reminders stay visible, and cleared activity remains in the expanded timeline. The shared header renders the compact view, and the history component handles the expanded list and pagination. [Bell UI](../../resources/ts/components/app-sidebar-header.tsx) · [History UI](../../resources/ts/components/borrower-notification-history.tsx)

In **Borrowing Reports** and **Inventory Reports**, **Generate Report** opens a dialog with **Preview PDF** and **Download PDF**. The export uses the applied filters and includes every matching row. Borrowing totals for releases and returns respect the chosen period, while outstanding and overdue counts describe current loans. Inventory totals describe current copies for matching titles. [Report controller](../../app/Http/Controllers/LibraryReportingController.php) · [Physical report PDF template](../../resources/views/reports/library-report-pdf.blade.php)

Digital activity measures file access. Physical history measures loan transactions. They answer different questions and use different date fields and response contracts.

One current display detail matters when reconciling inventory numbers. The summary cards show a Reserved count, and per-title totals include reserved copies. The per-title report table currently has no separate Reserved column, so its visible status columns may add up to less than the total. See [summary cards](../../resources/ts/components/inventory/inventory-summary-cards.tsx) and the [report table](../../resources/ts/components/reports/inventory-report-table.tsx).

## 6. Data, state, and feedback

| Kind of state | Examples | Where it belongs |
| --- | --- | --- |
| Authoritative records | Book details, reserved copies, return condition, account status, analytics counts | Laravel models, services, and queries. React renders returned props. |
| Shared session context | Signed-in user, visibility flags, authorized navigation links | Inertia shared props via `HandleInertiaRequests`. |
| Addressable page state | Search, category, status, date range, tab, sort, and page number | URL query where the screen supports it. Controllers return the applied filters and paginator URLs. |
| Temporary interaction | Open dialog, draft form, loading indicator, highlighted selection | React state or Inertia `useForm`. Validation feedback belongs near the affected controls. |
| Browser preference | Light/dark/system theme, accent and display settings, catalog view mode, seen notifications | Local storage or preference cookies. These values affect presentation and do not grant permissions. |

Many list screens send filters through Inertia GET visits. Some debounce search to avoid requesting on every keystroke. Pagination follows server-generated links so the active query survives navigation. When filters and results disagree, compare the URL, the controller's validated filters, and the props returned to the page.

Writes show pending state while Inertia awaits a response. Laravel validation errors appear in field messages or summaries. For success or contextual feedback, controllers can flash a toast and `use-flash-toast.ts` listens for it; the Sonner toaster displays it. Loading, zero results, unavailable data, and failure mean different things. Keep a real zero visible and show unavailable state when the server supplied no value.

TypeScript types define the data React expects. They do not validate the actual response at runtime or authorize an action. For example, a controller may serialize a model's `status` as the UI field `copy_status`. When adding a field, trace the PHP serializer and TypeScript type together. Use browser-only APIs such as `window` and `localStorage` in guarded or client-only code because the app also has an SSR entry.

## 7. Design system and accessibility

- **Theme.** [`app.css`](../../resources/css/app.css) defines the semantic color tokens and light/dark variants. The Blade shell applies initial dark mode and [`use-appearance.tsx`](../../resources/ts/hooks/use-appearance.tsx) handles changes and preferences. Accent, text size, and supported table spacing use attributes on the root element. Vite configures Instrument Sans.
- **Reusable controls.** Use existing buttons, inputs, labels, selects, tables, cards, dialogs, sheets, and status badges across screens. Radix primitives support keyboard and focus behavior in controls such as dialogs and menus. Product components add labels, error text, and task-specific rules.
- **Responsive presentation.** Large screens can show rows in semantic tables. Several history, inventory, and reporting screens use labelled cards at narrow widths. The sidebar has a mobile presentation. Preserve field labels and permitted actions across layouts.
- **Readable feedback.** Pair status colors with visible text, label icon buttons, connect input errors to their fields, and preserve visible focus. Use progress, loading, empty, and error states appropriate to each workflow. The public page includes a skip link, and the stylesheet provides reduced motion handling.
- **Charts.** Treat charts as views of the server series. Label axes, dates, and units consistently and keep the values or a table available where needed to understand the information.

## 8. Development and troubleshooting

Follow [the README setup](../../README.md) for dependencies, environment, database, and initialization. From `my-app`, `composer dev` starts the development processes together. Alternatively run `php artisan serve` and `npm run dev` in separate terminals and open the Laravel URL. Vite serves the frontend assets during development. `npm run build` builds production assets; `npm run build:ssr` also builds the SSR output. `npm run check` and `npm run types:check` are the repository's frontend quality commands.

| Symptom | Start here |
| --- | --- |
| A page is missing or the wrong screen opens | Check the Laravel route and the exact name passed to `Inertia::render`, then find its matching file under `pages/`. |
| A sidebar link is missing or access returns a denial | Check account status, route middleware, the Gate, and the shared props. A feature link can depend on both a capability and a destination. |
| A generated route import fails | Check `vite.config.ts`, run Wayfinder generation with the project tooling, and confirm the route is named in PHP. |
| A form submits but data is unchanged | Check the request method and payload, server validation, and returned Inertia errors or redirect. For file uploads check multipart handling and method spoofing on edit. |
| A count or badge looks wrong | Trace the controller response and query. Confirm what the count measures, then inspect the TypeScript contract and the component. Distinguish filtered totals, page rows, and current metrics. |
| A PDF or cover is missing | Check the specific media URL, storage setup, and server response. Public cover storage and protected PDF streaming use different paths. |
| The server response is correct but the layout is broken | Inspect the page, feature component, and CSS tokens. Check narrow and desktop layouts, dark theme, keyboard focus, and loading or empty states. |

Existing Pest feature files such as [`DashboardTest.php`](../../tests/Feature/DashboardTest.php), [`BorrowerInterfaceTest.php`](../../tests/Feature/BorrowerInterfaceTest.php), and [`LibraryWorkflowTest.php`](../../tests/Feature/LibraryWorkflowTest.php) show examples of expected server behavior and Inertia props. This guide comes from source inspection and does not represent a browser or test run.

## 9. How to extend the frontend

1. Find the nearest existing workflow using the [feature map](#5-feature-map-and-workflows). Start from its route, controller, page, and type.
2. Decide which fields the server must authorize or calculate, which inputs belong in the URL, and which state only belongs to the current interaction.
3. Reuse feature components and shared primitives. Let the page coordinate the screen, and give child components the specific data and callbacks they need.
4. Update the Laravel response and TypeScript contract together. Reuse a named route or server-provided authorized URL. Keep private fields out of shared props and out of any response where they are unnecessary.
5. Follow the full flow from opening the screen to filtering, saving, receiving an error, or seeing a result. Review role access as well as layout and feedback.

**Example.** To add a filter to a report, update Laravel validation and the query first. Add the filter to the TypeScript contract and the existing form. Return the applied value in the response and keep it in pagination URLs. Confirm the totals still describe the full filtered set rather than just the current page.

## 10. Presentation explanation

> Laravel checks who the user is, decides which records they can access, and sends them to the screen. React builds that screen from reusable forms, tables, and cards. Inertia connects Laravel and React so users can move between screens and submit changes smoothly. For example, when staff record a return, Laravel saves the condition and updates the physical copy's status. The catalog, inventory, and history screens then show the results from that shared data.

For server internals, continue with the [backend architecture guide](../base-backend-architecture.md). For domain requirements, see the [system design document](../plbs-system-design-document.md). Use the current route, controller, Gate, and component when an older document describes a different implementation.
