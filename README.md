<div align="center">

<img src="public/assets/plp-lrc-logo.png" alt="PLP Learning Resource Center Logo" width="120" height="120" />

# PLP Library Borrowing System

**A modern, full-stack library circulation, digital borrowing, and inventory management platform for the Pamantasan ng Lungsod ng Pasig (PLP) Learning Resource Center.**

<p>
  <a href="https://laravel.com"><img src="https://img.shields.io/badge/Laravel-13-FF2D20?style=flat-square&logo=laravel&logoColor=white" alt="Laravel 13" /></a>
  <a href="https://inertiajs.com"><img src="https://img.shields.io/badge/Inertia.js-v3-9553E9?style=flat-square&logo=inertia&logoColor=white" alt="Inertia.js v3" /></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" /></a>
  <a href="https://www.php.net"><img src="https://img.shields.io/badge/PHP-8.3+-777BB4?style=flat-square&logo=php&logoColor=white" alt="PHP 8.3+" /></a>
  <a href="#license"><img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <a href="#features">Features</a> &bull;
  <a href="#tech-stack">Tech Stack</a> &bull;
  <a href="#getting-started">Getting Started</a> &bull;
  <a href="#seeded-demo-accounts">Demo Accounts</a> &bull;
  <a href="#available-scripts">Scripts</a> &bull;
  <a href="#documentation">Documentation</a> &bull;
  <a href="#troubleshooting">Troubleshooting</a>
</p>

</div>

---

## Overview

The **PLP Library Borrowing System (PLBS)** streamlines physical and digital book circulation for students, librarians, and administrators at **Pamantasan ng Lungsod ng Pasig**. Built on a monolithic **Laravel 13 + Inertia.js v3 + React 19** architecture with end-to-end TypeScript routing via **Laravel Wayfinder**, it combines responsive single-page interactivity with server-driven authorization, policy enforcement, and printable PDF reporting.

---

## Features

### Role-Based Workspaces

| Role              | Core Capabilities                                                                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Borrower**      | Browse & search the catalog, preview digital titles, submit/cancel physical & digital borrow requests, track due dates & notifications, view personal history. |
| **Librarian**     | Review & approve/reject borrow requests, release physical copies, record returns, monitor overdue loans, manage books & physical copies, manage borrower status. |
| **Administrator** | Full system oversight: account & profile-update approvals, category management, configurable borrowing rules, library-wide analytics, PDF reports, audit trail. |

### Highlights

- **Hybrid Physical & Digital Catalog** — Searchable catalog with college and category filters, real-time physical copy availability, in-browser digital previews, and temporary digital borrowing access.
- **Complete Circulation Lifecycle** — Structured request-to-return pipeline (`Pending` → `Approved` / `Rejected` → `Released` → `Returned` / `Overdue`) with cancellation support and configurable borrowing limits.
- **Inventory & Copy-Level Tracking** — Manage book metadata (with archive, restore, and permanent deletion) alongside individual physical copy accession records and conditions.
- **Analytics, PDF Reports & Audit Trail** — Interactive usage charts powered by **Recharts**, exportable PDF reports for borrowing, inventory, digital usage, and administrator audit logs via **DomPDF**.
- **Account Approval & Security** — Powered by **Laravel Fortify** with email verification, Two-Factor Authentication (2FA), Passkeys (`@laravel/passkeys`), staff-reviewed registration approvals, and granular policy gates.

---

## Tech Stack

| Layer                  | Technologies                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Backend**            | PHP `^8.3`, Laravel `^13.17`, Laravel Fortify (Auth, 2FA, Passkeys), Laravel Wayfinder, DomPDF                    |
| **Frontend**           | React 19, Inertia.js v3, TypeScript 5.7, Tailwind CSS v4, Radix UI, Lucide Icons, Recharts, Sonner, Vite+ (`vp`) |
| **Database**           | SQLite (zero-config local dev) or PostgreSQL 16 (Docker Compose included)                                         |
| **Quality & Testing**  | Pest v5, Laravel Pint, PHPStan / Larastan, TypeScript (`tsc`), Vite+ Check (`vp check`)                           |

---

## Getting Started

### Prerequisites

Make sure the following tools are installed before setting up the project:

- **PHP `^8.3`** with `pdo_sqlite` (for SQLite) or `pdo_pgsql` (for PostgreSQL), plus standard Laravel extensions (`mbstring`, `openssl`, `fileinfo`, `xml`, `ctype`, `bcmath`, `zip`)
- **Composer**
- **Node.js `v22+`** and **npm**
- **SQLite** (bundled with PHP, recommended for quick local setup) **or** **PostgreSQL 16** (local or via Docker)

<details>
<summary><strong>Windows Tip: Fast setup with Laravel Herd</strong></summary>

The quickest way to install PHP, Composer, and all required extensions on Windows is **[Laravel Herd](https://herd.laravel.com/windows)** (or via `winget install BeyondCode.Herd`). After opening Herd once to finish setup, restart your terminal and verify your toolchain:

```powershell
php -v
composer -V
node -v
npm -v
```

</details>

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/quintochristopher/plp-library-borrowing-system.git
cd plp-library-borrowing-system

composer install
npm install
```

### 2. Configure Environment & Application Key

Copy `.env.example` to `.env`:

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Generate the application key and link public storage (required for book covers and digital media):

```bash
php artisan key:generate
php artisan storage:link
```

### 3. Configure the Database

Choose one of the options below and update `.env` accordingly:

<details open>
<summary><strong>Option A: SQLite (Fastest for local development)</strong></summary>

1. Update `DB_CONNECTION` in `.env` and leave the remaining `DB_*` variables commented out:

    ```env
    DB_CONNECTION=sqlite
    # DB_HOST=127.0.0.1
    # DB_PORT=5432
    # DB_DATABASE=plp_library
    # DB_USERNAME=postgres
    # DB_PASSWORD=password
    ```

2. Create the SQLite database file:

    ```bash
    # macOS / Linux / Git Bash
    touch database/database.sqlite

    # Windows (PowerShell)
    New-Item -ItemType File -Path database/database.sqlite -Force
    ```

</details>

<details>
<summary><strong>Option B: PostgreSQL via Docker Compose (Recommended for production parity)</strong></summary>

1. Start the included PostgreSQL 16 container (`compose.yaml`):

    ```bash
    docker compose up -d
    ```

2. Configure `.env` to match `compose.yaml`:

    ```env
    DB_CONNECTION=pgsql
    DB_HOST=127.0.0.1
    DB_PORT=5432
    DB_DATABASE=plp_library
    DB_USERNAME=postgres
    DB_PASSWORD=password
    ```

</details>

<details>
<summary><strong>Option C: Local PostgreSQL Installation</strong></summary>

1. Ensure your PostgreSQL service is running and create a database (e.g., `plp_library`).
2. Update `.env` with your local credentials:

    ```env
    DB_CONNECTION=pgsql
    DB_HOST=127.0.0.1
    DB_PORT=5432
    DB_DATABASE=plp_library
    DB_USERNAME=postgres
    DB_PASSWORD=your_password
    ```

See the [PostgreSQL Setup Guide](docs/Setups-Guide/postgresql-setup.md) for detailed instructions.

</details>

### 4. Migrate & Seed the Database

```bash
php artisan migrate --seed
```

> [!NOTE]
> `composer.json` also provides a `composer setup` shortcut that installs dependencies, creates `.env`, generates the app key, runs migrations, links storage, and builds frontend assets. Only run it after your target database in `.env` is configured and reachable.

### 5. Run the Application

Start the Laravel server, queue worker, and Vite+ dev server concurrently with one command:

```bash
composer dev
```

Or run them in separate terminals:

```bash
# Terminal 1 — Laravel server
php artisan serve

# Terminal 2 — Vite+ frontend dev server
npm run dev
```

Visit **[http://localhost:8000](http://localhost:8000)** in your browser.

---

## Seeded Demo Accounts

Running `php artisan db:seed` populates roles, sample catalog titles, physical copies, circulation history, and test accounts across all roles and statuses. All seeded accounts use the password **`password`**.

| Role              | Name                  | Email                       | Status |
| ----------------- | --------------------- | --------------------------- | ------ |
| **Administrator** | Library Administrator | `admin@plp.edu.ph`          | Active |
| **Librarian**     | Maria Santos          | `librarian@plp.edu.ph`      | Active |
| **Borrower**      | Juan Dela Cruz        | `juan.delacruz@plp.edu.ph`  | Active |
| **Borrower**      | Ana Cruz              | `ana.cruz@plp.edu.ph`       | Pending (for approval flow testing) |

> [!TIP]
> Additional seeded accounts (active borrowers across colleges, rejected registrations, and inactive accounts) are defined in [`database/seeders/UserSeeder.php`](database/seeders/UserSeeder.php).

---

## Available Scripts

### Backend & Full-Stack (`composer`)

| Command                | Description                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `composer dev`         | Start the Laravel server, queue worker, and Vite+ dev server (`php artisan dev`)                 |
| `composer test`        | Clear config cache, run Pint lint check, PHPStan static analysis, and Pest test suite            |
| `composer lint`        | Auto-format PHP code with Laravel Pint                                                           |
| `composer lint:check`  | Verify PHP code formatting without modifying files                                               |
| `composer types:check` | Run static analysis with PHPStan / Larastan                                                      |
| `composer ci:check`    | Run all frontend checks (`npm run check`, `npm run types:check`) and the full backend test suite |

### Frontend (`npm`)

| Command               | Description                                             |
| --------------------- | ------------------------------------------------------- |
| `npm run dev`         | Start the Vite+ (`vp`) development server               |
| `npm run build`       | Build production frontend assets                        |
| `npm run build:ssr`   | Build production frontend and SSR bundles               |
| `npm run check`       | Run frontend linting and formatting checks (`vp check`) |
| `npm run check:fix`   | Auto-fix frontend lint and formatting issues            |
| `npm run types:check` | Run TypeScript type checking (`tsc --noEmit`)           |

---

## Project Structure

```text
plp-library-borrowing-system/
├── app/                # Models, Controllers, Actions, Enums, Policies, Services
├── config/             # Laravel & package configuration files
├── database/           # Migrations, factories, seeders, and SQLite database
├── docs/               # Architecture, security, user flows, and setup guides
├── public/             # Entry point, static assets, and compiled build output
├── resources/          # React/TypeScript app (resources/ts), CSS, and Blade views
├── routes/             # Web, settings, and console route definitions
├── tests/              # Pest feature and unit test suites
└── compose.yaml        # Docker Compose definition for PostgreSQL 16
```

---

## Documentation

Comprehensive technical documentation is maintained in the [`docs/`](docs/) directory:

| Area               | Document                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| **System Design**  | [PLBS System Design Document](docs/plbs-system-design-document.md)                             |
| **Backend**        | [Backend Architecture & Bootstrapping](docs/backend-architecture-and-bootstrapping.md) · [Request–Response Lifecycle](docs/backend-request-response-lifecycle.md) · [Directory Structure & Conventions](docs/backend-directory-structure-and-naming-conventions.md) |
| **Frontend**       | [Frontend Architecture](docs/Frontend/frontend-architecture.md) · [Frontend User Flows](docs/Frontend/frontend-user-flows.md) · [Account Management UI](docs/Frontend/account-management-ui.md) |
| **Security**       | [System Security](docs/system-security.md)                                                     |
| **Setup Guides**   | [PostgreSQL Setup](docs/Setups-Guide/postgresql-setup.md) · [Book Media Local Setup](docs/Setups-Guide/book-media-local-setup.md) · [Local Domain Setup](docs/local-domain-setup.md) · [File Upload Troubleshooting](docs/Setups-Guide/file-upload-troubleshooting.md) |

---

## Troubleshooting

<details>
<summary><strong><code>'composer' is not recognized</code> (Windows)</strong></summary>

PHP or Composer is not installed or not on your `PATH`. Install [Laravel Herd](https://herd.laravel.com/windows) (or PHP + Composer separately), then close and reopen your terminal.

</details>

<details>
<summary><strong><code>'vp' is not recognized</code> when running <code>composer dev</code></strong></summary>

Frontend dependencies have not been installed yet. Run `npm install` and try again.

</details>

<details>
<summary><strong><code>MissingAppKeyException</code></strong></summary>

`.env` is missing or `APP_KEY` is empty. Copy `.env.example` to `.env` and run `php artisan key:generate`.

</details>

<details>
<summary><strong><code>SQLSTATE[08006] Connection refused</code> on port <code>5432</code></strong></summary>

Laravel is configured for PostgreSQL, which is not currently running. Either start PostgreSQL (via `docker compose up -d` or your local service) and verify `.env` credentials, or switch `DB_CONNECTION=sqlite` in `.env` and create `database/database.sqlite`.

</details>

<details>
<summary><strong>Book covers or PDF uploads fail or do not appear</strong></summary>

Ensure the storage symlink exists (`php artisan storage:link`), and review [Book Media Local Setup](docs/Setups-Guide/book-media-local-setup.md) and [File Upload Troubleshooting](docs/Setups-Guide/file-upload-troubleshooting.md).

</details>

---

## Contributing

1. Create a feature branch from `main`.
2. Make your changes following the backend and frontend conventions documented in [`docs/`](docs/).
3. Run the full quality gate before opening a pull request:

    ```bash
    composer ci:check
    ```

---

## License

This project is open-sourced software licensed under the **MIT License**.
