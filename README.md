# PLP Library Borrowing System

A modern web application for managing library borrowing operations at Pamantasan ng Lungsod ng Pasig (PLP), built with **Laravel 13**, **Inertia.js v3**, **React 19**, **TypeScript**, and **Tailwind CSS v4**.

---

## Key Features

- **Role-Based Dashboards:** Dedicated workspaces for **Borrowers (Students)**, **Librarians**, and **Administrators**.
- **Book Catalog & Digital Borrowing:** Browse and search the catalog, check physical copy availability, and request temporary access to digital titles.
- **Borrowing & Circulation Workflow:** Submit and cancel borrow requests, approve or reject requests, release physical copies, record returns, and track overdue loans.
- **Inventory & Category Management:** Manage book records, individual physical copies, and catalog categories.
- **Account Management & Reporting:** Manage user accounts and statuses, review personal and library-wide borrowing history, and view borrowing and inventory reports.

---

## Frontend Documentation

- [Frontend Architecture](docs/Frontend/frontend-architecture.md) explains layouts, data flow, shared components, and where to make changes.
- [Frontend User Flows](docs/Frontend/frontend-user-flows.md) walks through the Borrower, Librarian, and Administrator screens.

## Tech Stack

| Layer                 | Technologies                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------ |
| **Backend**           | PHP `^8.3`, Laravel `^13.17`, Laravel Fortify (Auth, 2FA, Passkeys), Laravel Wayfinder     |
| **Frontend**          | React 19, Inertia.js v3, TypeScript, Tailwind CSS v4, Radix UI, Lucide Icons, Vite+ (`vp`) |
| **Database**          | SQLite (quick local setup) or PostgreSQL                                                   |
| **Quality & Testing** | Pest v5, Laravel Pint, PHPStan / Larastan, TypeScript (`tsc`), Vite+ Check                 |

---

## Prerequisites

Ensure the following are installed on your machine before starting:

- **PHP `^8.3`** with `pdo_sqlite` (for SQLite) or `pdo_pgsql` (for PostgreSQL), plus standard Laravel extensions (`mbstring`, `openssl`, `fileinfo`, `xml`, `ctype`, `bcmath`, `zip`)
- **Composer**
- **Node.js `v22+`** and **npm**
- **SQLite** (built into PHP, recommended for quick local development) **or** **PostgreSQL**

> **Windows Tip (Recommended):** The fastest way to install PHP, Composer, and all required extensions on Windows is **[Laravel Herd](https://herd.laravel.com/windows)** (or via `winget install BeyondCode.Herd`). After opening Herd once to finish setup, restart your terminal and verify your installation with:
>
> ```powershell
> php -v
> composer -V
> node -v
> npm -v
> ```

---

## Local Setup

Run the following steps from the project root directory (`plp-library-borrowing-system`):

### 1. Install Dependencies

Install both PHP and frontend packages:

```bash
composer install
npm install
```

### 2. Configure Environment & Application Key

Copy `.env.example` to `.env`:

- **Windows (PowerShell):**
    ```powershell
    Copy-Item .env.example .env
    ```
- **macOS / Linux / Git Bash:**
    ```bash
    cp .env.example .env
    ```

Generate the application encryption key:

```bash
php artisan key:generate
```

### 3. Configure the Database

Open `.env` and choose one of the two options below.

#### Option A: SQLite (Recommended for Local Development)

1. Update `DB_CONNECTION` in `.env` from `pgsql` to `sqlite` and leave the remaining `DB_*` variables commented out:
    ```env
    DB_CONNECTION=sqlite
    # DB_HOST=127.0.0.1
    # DB_PORT=5432
    # DB_DATABASE=my_app
    # DB_USERNAME=root
    # DB_PASSWORD=
    ```
2. Create the SQLite database file:
    - **Windows (PowerShell):**
        ```powershell
        New-Item -ItemType File -Path database/database.sqlite -Force
        ```
    - **macOS / Linux / Git Bash:**
        ```bash
        touch database/database.sqlite
        ```

#### Option B: PostgreSQL

1. Make sure PostgreSQL is installed and its service is running.
2. Create a local database (for example, `plp_library`).
3. Uncomment and update the database variables in `.env` to match your PostgreSQL credentials:
    ```env
    DB_CONNECTION=pgsql
    DB_HOST=127.0.0.1
    DB_PORT=5432
    DB_DATABASE=plp_library
    DB_USERNAME=postgres
    DB_PASSWORD=your_password
    ```

### 4. Run Database Migrations & Optional Seeding

Apply the database schema:

```bash
php artisan migrate
```

Optionally, seed a sample user account (`test@example.com` / `password`):

```bash
php artisan db:seed
```

> **Note on `composer setup`:** `composer.json` includes a `composer setup` shortcut that installs dependencies, creates `.env`, generates the app key, runs `php artisan migrate --force`, and builds frontend assets. Only use it if your database in `.env` / `.env.example` is already configured and running.

---

## Running the Application

Start the full development environment (Laravel server, queue listener, and Vite+ dev server) with a single command:

```bash
composer dev
```

Alternatively, run the backend and frontend servers in separate terminals:

```bash
# Terminal 1 — Laravel server
php artisan serve

# Terminal 2 — Vite+ frontend dev server
npm run dev
```

Once running, open **[http://localhost:8000](http://localhost:8000)** in your browser.

---

## Available Scripts

### Backend (Composer)

| Command                | Description                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `composer dev`         | Start the Laravel server, queue worker, and Vite+ dev server (`php artisan dev`)                 |
| `composer test`        | Clear config cache, run Pint lint check, PHPStan analysis, and Pest tests                        |
| `composer lint`        | Auto-format PHP code with Laravel Pint                                                           |
| `composer lint:check`  | Check PHP formatting without modifying files                                                     |
| `composer types:check` | Run static analysis with PHPStan / Larastan                                                      |
| `composer ci:check`    | Run all frontend checks (`npm run check`, `npm run types:check`) and the full backend test suite |

### Frontend (npm)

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
├── app/                # Laravel application logic (Models, Controllers, Actions, etc.)
├── config/             # Application and package configuration files
├── database/           # Migrations, factories, seeders, and SQLite database file
├── public/             # Publicly served entry point and compiled assets
├── resources/          # React/TypeScript frontend (resources/ts), CSS, and Blade views
├── routes/             # Web, settings, and console route definitions
└── tests/              # Pest feature and unit tests
```

---

## Troubleshooting

- **`'composer' is not recognized` (Windows):** PHP/Composer is not installed or not on `PATH`. Install [Laravel Herd](https://herd.laravel.com/windows) (or PHP + Composer separately), then close and reopen your terminal.
- **`'vp' is not recognized` when running `composer dev`:** Frontend dependencies have not been installed yet. Run `npm install` and try again.
- **`MissingAppKeyException`:** `.env` is missing or `APP_KEY` is empty. Copy `.env.example` to `.env` and run `php artisan key:generate`.
- **`SQLSTATE[08006] Connection refused` on port `5432`:** Laravel is trying to connect to PostgreSQL, which is not running. Either start your PostgreSQL service and update `.env` credentials, or switch `DB_CONNECTION=sqlite` in `.env` and create `database/database.sqlite`.
