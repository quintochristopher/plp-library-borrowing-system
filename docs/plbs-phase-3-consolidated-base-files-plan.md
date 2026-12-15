# PLBS Phase 3: Consolidated UI Base-Files Plan & Changes Summary (F1–F32)

> Historical implementation plan. The approved role revision supersedes the original F10 and F30–F32 role assignments. Administrators create and edit titles and access library-wide history and both reports. Librarians view and archive titles and maintain physical copies. Borrowers retain personal history.

This document consolidates the UI/UX base-file plans and implemented changes across **Phases 3.1, 3.2, 3.4, 3.5, and 3.6** into a single reference. All paths are relative to `my-app/`.

---

## 1. Feature Scope & Current Status

| Phase   | Features                                                                                                                                       | Role(s)                                    | UI Base Status                                                                                                  | Live Backend Status                                                                                                                  |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **3.1** | **F1** Login/Logout, **F2** Registration, **F3** RBAC, **F4** Admin Account Management, **F5** Profile Management                              | All, Student/Borrower, Administrator       | F1, F2 (UI), F5, branding & accessibility updated in existing files. F3/F4 admin pages pending.                 | Fortify auth & profile routes exist; `CreateNewUser.php` needs alignment to `full_name`/`password_hash`. Role/status routes pending. |
| **3.2** | **F6** Catalog, **F7** Search, **F8** Filtering, **F9** Book Details, **F10** Book Management, **F11** Category Management                     | All, Librarian, Administrator              | All 17 UI base files created (`types/book.ts`, book/category components, catalog/librarian/admin pages).        | Domain models/migrations exist; catalog/librarian/admin routes & controllers pending.                                                |
| **3.4** | **F17** Borrow Request, **F18** Request Monitoring, **F19** Approve/Reject, **F20** Release, **F21** Due Date, **F22** Return, **F23** Overdue | Student/Borrower, Librarian                | All 14 UI base files created + sidebar, capabilities, and `books/show.tsx` updated.                             | `BorrowingService` & models/migrations exist; routes, controllers, requests, and policies pending.                                   |
| **3.5** | **F24** Copy Management, **F25** Auto Availability, **F26** Condition Recording, **F27** Inventory Monitoring                                  | All, Librarian                             | All 9 UI base files created + `BookTable`, sidebar, and capabilities updated.                                   | `InventoryService` & `PhysicalBookCopy` exist; copy/inventory routes & controllers pending.                                          |
| **3.6** | **F28** Borrower Dashboard, **F29** Staff Dashboard, **F30** Borrowing History, **F31** Borrowing Reports, **F32** Inventory Reports           | Student/Borrower, Librarian, Administrator | All 17 UI base files created + `dashboard.tsx`, `BorrowingTransactionTable`, sidebar, and capabilities updated. | Dashboard controller, history/report routes, and aggregate queries pending.                                                          |

---

## 2. All New UI Base Files Created (By Phase)

### Phase 3.2 — Book Catalog & Categories (F6–F11)

- `resources/ts/types/book.ts` — `Book`, `BookCategory`, `BookAvailabilityStatus`, `BookFilters`, `PaginatedBooks`, `BookFormData`, `BookCategoryFormData`, `BookPermissions`.
- `resources/ts/components/books/book-cover.tsx` — Cover image with `alt` text or decorative `aria-hidden` placeholder.
- `resources/ts/components/books/book-availability-badge.tsx` — Icon + text availability badge with optional copy counts.
- `resources/ts/components/books/book-card.tsx` — Catalog card linking to `/books/{id}`.
- `resources/ts/components/books/book-catalog-toolbar.tsx` — Search + Category, Publication Year, and Availability filters.
- `resources/ts/components/books/book-details.tsx` — Bibliographic detail view with permission-gated Edit/Archive actions.
- `resources/ts/components/books/book-table.tsx` — Responsive librarian book table (desktop table / mobile cards).
- `resources/ts/components/books/book-form.tsx` — Shared add/edit book form (excludes derived copy counts).
- `resources/ts/components/books/archive-book-dialog.tsx` — Reversible archive confirmation dialog.
- `resources/ts/components/admin/categories/category-table.tsx` — Responsive administrator category list.
- `resources/ts/components/admin/categories/category-form-dialog.tsx` — Create/edit category modal dialog.
- `resources/ts/pages/books/index.tsx` — All-role catalog page with URL-synced filters and pagination.
- `resources/ts/pages/books/show.tsx` — All-role book detail page.
- `resources/ts/pages/librarian/books/index.tsx` — Librarian book list with active/archived toggle.
- `resources/ts/pages/librarian/books/create.tsx` — Librarian add-book page.
- `resources/ts/pages/librarian/books/edit.tsx` — Librarian edit-book page.
- `resources/ts/pages/admin/categories/index.tsx` — Administrator category management page.

### Phase 3.4 — Physical Book Borrowing (F17–F23)

- `resources/ts/types/borrowing.ts` — `BorrowingRequest`, `BorrowingTransaction`, `BookReturnRecord`, `PhysicalBookCopySummary`, canonical status/condition unions (`pending/approved/rejected`, `borrowed/returned/overdue`, `good/damaged/lost`), filters, pagination, and form data.
- `resources/ts/components/borrowing/request-status-badge.tsx` — Icon + text badge for `pending`, `approved`, `rejected`.
- `resources/ts/components/borrowing/transaction-status-badge.tsx` — Icon + text badge for `borrowed`, `returned`, `overdue`.
- `resources/ts/components/borrowing/borrow-request-action.tsx` — Book-detail physical borrowing request button and state feedback.
- `resources/ts/components/borrowing/borrow-request-card.tsx` — Borrower request summary card including released loan/due date.
- `resources/ts/components/borrowing/borrow-request-table.tsx` — Responsive librarian request queue with Approve/Reject for `pending` rows only.
- `resources/ts/components/borrowing/request-review-dialog.tsx` — Approve/Reject confirmation dialog (approval does not reserve a copy).
- `resources/ts/components/borrowing/book-release-dialog.tsx` — Counter release dialog with copy selection and 7-day default loan period.
- `resources/ts/components/borrowing/book-return-form.tsx` — Return inspection form (`good`, `damaged`, `lost` + optional remarks).
- `resources/ts/components/borrowing/borrowing-transaction-table.tsx` — Responsive table for active loans, overdue loans, and read-only history.
- `resources/ts/pages/borrower/requests/index.tsx` — Borrower request monitoring page.
- `resources/ts/pages/librarian/requests/index.tsx` — Librarian request review queue page.
- `resources/ts/pages/librarian/circulation/index.tsx` — Librarian release and return desk page.
- `resources/ts/pages/librarian/overdue/index.tsx` — Librarian overdue monitoring page (Should priority).

### Phase 3.5 — Inventory Management (F24–F27)

- `resources/ts/types/inventory.ts` — Copy rows, `CopyStatus`, inventory filters, `InventorySummary`, pagination, and accession form payload.
- `resources/ts/components/inventory/copy-status-badge.tsx` — Non-color-only badge for `available`, `borrowed`, `damaged`, `lost`.
- `resources/ts/components/inventory/copy-condition-badge.tsx` — Badge for `good`, `damaged`, `lost` condition.
- `resources/ts/components/inventory/physical-book-copy-table.tsx` — Responsive copy table/cards with optional accession edit action.
- `resources/ts/components/inventory/physical-book-copy-form-dialog.tsx` — Register/edit copy dialog (accession number only).
- `resources/ts/components/inventory/inventory-filter-bar.tsx` — Search by title/accession and filter by status/condition.
- `resources/ts/components/inventory/inventory-summary-cards.tsx` — Server-driven status total cards.
- `resources/ts/pages/librarian/books/copies.tsx` — Per-book physical copy management page.
- `resources/ts/pages/librarian/inventory/index.tsx` — Librarian inventory monitoring page.

### Phase 3.6 — Dashboard & Reporting (F28–F32)

- `resources/ts/types/dashboard.ts` — Role-discriminated borrower and staff dashboard props, metrics, and authorized action URLs.
- `resources/ts/types/reporting.ts` — History filters, report period contracts, borrowing report rows, and inventory report rows.
- `resources/ts/components/dashboard/dashboard-summary-card.tsx` — Labelled metric card distinguishing missing data from `0`.
- `resources/ts/components/dashboard/borrower-dashboard.tsx` — Personal request/loan counts, due loans, and authorized links.
- `resources/ts/components/dashboard/staff-dashboard.tsx` — Aggregate operational metrics and inventory summary for Librarian/Administrator.
- `resources/ts/components/reports/history-filter-bar.tsx` — Status, release date range, and librarian search controls.
- `resources/ts/components/reports/borrowing-history-view.tsx` — Shared read-only history layout.
- `resources/ts/components/reports/report-query-form.tsx` — GET filter submission, clearing, and date-order validation.
- `resources/ts/components/reports/results-pagination.tsx` — Server pagination preserving applied query params.
- `resources/ts/components/reports/report-period-filter.tsx` — Inclusive start/end date filter for borrowing reports.
- `resources/ts/components/reports/borrowing-report-summary.tsx` — Period release/return totals separate from optional current loan totals.
- `resources/ts/components/reports/borrowing-report-table.tsx` — Aggregate borrowing breakdown by title.
- `resources/ts/components/reports/inventory-report-table.tsx` — Per-title copy status breakdown and borrowable counts.
- `resources/ts/pages/borrower/history/index.tsx` — Personal borrowing history page.
- `resources/ts/pages/librarian/history/index.tsx` — Librarian borrowing history page.
- `resources/ts/pages/librarian/reports/borrowing.tsx` — Borrowing activity report page.
- `resources/ts/pages/librarian/reports/inventory.tsx` — Current physical inventory report page.

---

## 3. All Existing Files Updated

| File                                                                               | Summary of Changes Across Phases                                                                                                                                                                             |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `resources/css/app.css`                                                            | Set PLBS library-green semantic `--primary`, `--ring`, and `--sidebar-primary*` tokens for light/dark themes.                                                                                                |
| `resources/ts/app.tsx`                                                             | Changed default app title fallback from `'Laravel'` to `'PLBS'`.                                                                                                                                             |
| `resources/ts/components/app-logo-icon.tsx` & `app-logo.tsx`                       | Replaced starter-kit logo mark with PLBS open-book icon and `'PLBS'` fallback name.                                                                                                                          |
| `resources/ts/layouts/auth-layout.tsx` & `auth/auth-split-layout.tsx`              | Switched to PLBS-branded split auth layout with responsive mobile header.                                                                                                                                    |
| `resources/ts/components/password-input.tsx`                                       | Made password toggle keyboard-reachable (removed `tabIndex={-1}`), added `aria-pressed`, and enforced `min-w-11` touch target.                                                                               |
| `resources/ts/components/input-error.tsx`                                          | Added `role="alert"` for accessible error announcement via `aria-describedby`.                                                                                                                               |
| `resources/ts/pages/auth/login.tsx` & `register.tsx`                               | Added focusable `AlertError` summaries, `aria-invalid`/`aria-describedby` wiring, 44px touch targets, and PLBS copy.                                                                                         |
| `resources/ts/pages/settings/profile.tsx`                                          | Added focusable `AlertError` summary, ARIA error wiring, 44px touch targets, and removed `<DeleteUser />` per F5 scope.                                                                                      |
| `resources/ts/pages/welcome.tsx`                                                   | Replaced demo-only login/register form on `/` with live links to `/login` and `/register` (kept remaining wireframe as visual reference only).                                                               |
| `resources/ts/pages/dashboard.tsx`                                                 | Replaced starter placeholders with authorized `BorrowerDashboard` / `StaffDashboard` rendering and unavailable fallback.                                                                                     |
| `resources/ts/pages/books/show.tsx`                                                | Composed `BorrowRequestAction` below `BookDetails` for F17.                                                                                                                                                  |
| `resources/ts/pages/librarian/books/index.tsx` & `components/books/book-table.tsx` | Added permission-gated **Manage copies** links/URLs for F24.                                                                                                                                                 |
| `resources/ts/pages/borrower/requests/index.tsx`                                   | Added authorized link to personal borrowing history (F30).                                                                                                                                                   |
| `resources/ts/components/borrowing/borrowing-transaction-table.tsx`                | Added read-only history mode, optional borrower visibility, and return date/condition columns.                                                                                                               |
| `resources/ts/components/app-sidebar.tsx`                                          | Removed starter-kit repo/docs links; added capability-gated links for Catalog, Manage Books, Categories, My Requests, My History, Requests, Circulation, Overdue, Inventory, Borrowing History, and Reports. |
| `resources/ts/types/index.ts`, `catalog.ts`, `global.d.ts`                         | Re-exported new type modules and extended `CatalogCapabilities` + shared Inertia prop types with borrowing, inventory, history, and reporting flags/URLs.                                                    |
| `app/Http/Middleware/HandleInertiaRequests.php`                                    | Shared server-derived capability flags and authorized route URLs using `Route::has()` + `$user?->can(...)` Gates (UI affordance only; not authorization).                                                    |

---

## 4. Shared Business Rules & UI Conventions

- **Server-authoritative state:** Approval (`pending` → `approved`) does **not** reserve a copy; counter release creates the borrowing transaction with a **7-day default loan period** (`BorrowingService::DEFAULT_BORROWING_DAYS`) and server-computed `due_date`.
- **Return & inventory coupling:** Returns record `good`, `damaged`, or `lost` condition plus optional remarks; `damaged` and `lost` copies become unavailable automatically on the server.
- **Overdue & history rules:** Overdue status comes from server-side due-date/unreturned checks, never the browser clock. Borrowing history begins at physical release (`BorrowingTransaction`), not at request approval.
- **Accessibility & responsiveness:** All status badges pair icons/text with color, forms use focusable `AlertError` summaries and `aria-describedby` inline errors, touch targets are `>= 44px` (`h-11` / `min-h-11`), and all management/report tables switch to stacked cards on mobile.

---

## 5. Remaining Backend Integration & Blockers

1. **Critical `user_roles` Schema Mismatch:** `database/migrations/2026_12_09_034938_create_user_roles_table.php` defines `$table->id('user_id')` without a foreign key to `users.user_id`, whereas `app/Models/UserRole.php` expects `user_role_id`. Reconcile this before relying on `role:*` route middleware.
2. **Fortify Registration Alignment:** `app/Actions/Fortify/CreateNewUser.php` still uses `name` and `password` instead of `full_name` and `password_hash` on `users`.
3. **Authorization Gates & Routes:** Define the capability Gates referenced in `HandleInertiaRequests.php` (e.g., in `AppServiceProvider`), add controllers/requests/policies/routes in `routes/web.php` for Phases 3.1–3.6, and regenerate Wayfinder helpers (`resources/ts/routes/`).
4. **Pending Phase 3.1 Admin Account UI:** Creating `resources/ts/pages/admin/accounts/{index,show,edit}.tsx` and their controller/policy remains pending confirmation of account status transitions and student-ID rules.
