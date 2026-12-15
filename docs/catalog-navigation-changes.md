# Catalog Navigation Changes

> Current role rules. Both staff roles see Manage Books. Administrators create, edit, and restore catalog titles. Both staff roles can archive titles. The route gates enforce these actions.

## Summary

This change prepares the shared frontend types and sidebar navigation for the book catalog and role-specific management links.

### Shared catalog types

`resources/ts/types/catalog.ts` defines the shared catalog contracts:

- `BookFormat`, `Book`, and `CatalogFilters` for catalog data and filtering.
- `CatalogCapabilities` for the server-provided flags that control which navigation links are shown.

`resources/ts/types/index.ts` re-exports these types for use through the shared `@/types` entry point. `resources/ts/types/auth.ts` also re-exports `CatalogCapabilities` for existing auth-type imports, and `resources/ts/types/global.d.ts` adds the capability flags to the shared Inertia page props.

### Sidebar navigation

`resources/ts/components/app-sidebar.tsx` always shows Dashboard. It shows Catalog when `canViewCatalog` is true, Manage Books when `canManageBooks` is true, and Categories when `canManageCategories` is true. The existing `nav-main.tsx` already supports links with icons, so it did not require a change.

### Server-provided capabilities

`app/Http/Middleware/HandleInertiaRequests.php` shares the capability flags with Inertia pages. Catalog viewing is currently enabled for all users. The management flags use Laravel's `manage-books` and `manage-categories` authorization abilities. These UI flags only control visibility; server routes and policies must enforce access.

## How to check

Run the TypeScript check from the project directory:

```powershell
npm.cmd run types:check
```

Then start the app, sign in, and inspect the sidebar. Dashboard should be visible. Catalog should be visible while `canViewCatalog` is true. Manage Books and Categories appear only when their corresponding Laravel abilities return true.

## Pending server integration

The catalog and management routes, controllers, and authorization abilities are not included in this change. Until they are added and configured, the navigation can be checked but the links do not lead to implemented catalog pages. `types:check` validates TypeScript types; it does not test browser rendering or server authorization.
