# Account Management UI Changes

## Overview

The account-management frontend adds reusable form and account components, shared account types, and administrator account list, detail, and edit pages. The new UI follows the project's existing styling and Inertia conventions.

## Files Added

- `resources/js/components/forms/form-field.tsx` — labelled field wrapper that associates a control with helper text and inline validation errors.
- `resources/js/components/forms/form-error-summary.tsx` — focusable validation summary with links to the affected fields.
- `resources/js/types/account.ts` — account role, status, list, detail, and pagination types.
- `resources/js/components/accounts/account-role-badge.tsx` — consistent Administrator and Student / Borrower labels.
- `resources/js/components/accounts/account-status-badge.tsx` — readable Active and Inactive labels that do not rely on color alone.
- `resources/js/components/accounts/account-status-action-dialog.tsx` — confirmation dialog for account activation and deactivation.
- `resources/js/components/admin/accounts/account-table.tsx` — account table on wider screens and stacked cards on narrow screens.
- `resources/js/components/admin/accounts/account-section-tabs.tsx` — navigation between Accounts and Data change requests.
- `resources/js/components/admin/accounts/account-edit-form.tsx` — administrator form for updating a name, email address, or role.
- `resources/js/components/ui/table.tsx` — semantic table primitives.
- `resources/js/pages/admin/accounts/index.tsx` — account list with search, role and status filters, pagination, and loading and empty states.
- `resources/js/pages/admin/accounts/requests.tsx` — pending profile change requests with approve and reject actions.
- `resources/js/pages/admin/accounts/show.tsx` — account details and capability-gated actions.
- `resources/js/pages/admin/accounts/edit.tsx` — account edit page.

The shared account types are exported through `resources/js/types/index.ts`.

## Profile Change Request Workflow

- Submitting a name or email change from Profile settings creates a pending request; it does not immediately modify the account.
- Administrators review requests in the separate **Data change requests** tab under **Accounts**. Approvals apply the requested values, while rejections require a reason and leave account data unchanged.
- Only administrators can review requests, and an administrator cannot review their own request. At most one request per user can be pending at a time.
- The review compares the account's current values against the request snapshot so a stale request cannot overwrite later account changes.

Profile picture uploads remain a separate profile action.

## Validation

The following checks passed after the UI changes:

- `npm run types:check`
- `npx vp check` on the changed frontend files
- `npm run build`
- `git diff --check`

The development app was started at `http://127.0.0.1:8001`; port `8000` was already in use.
