
# PostgreSQL Setup Guide (Docker Desktop)

This guide walks developers through setting up and running the local PostgreSQL database for the **PLP Library Borrowing System (PLBS)** using **Docker Desktop**.

---


## Default Configuration

The repository's `compose.yaml` and `.env.example` are pre-configured with these local development defaults:

| Setting            | Value                   |
| ------------------ | ----------------------- |
| **Image**          | `postgres:16-alpine`    |
| **Container Name** | `plbs-postgres`         |
| **Volume**         | `plbs_pgdata`           |
| **Driver**         | `pgsql`                 |
| **Host**           | `127.0.0.1`             |
| **Port**           | `5432`                  |
| **Database**       | `plp_library`           |
| **Username**       | `postgres`              |
| **Password**       | `password`              |

---

## Prerequisites

1. **Docker Desktop**
    - Download and install [Docker Desktop](https://www.docker.com/products/docker-desktop/) for Windows, macOS, or Linux.
    - Launch Docker Desktop and wait until the bottom-left status indicator shows **Engine running** (green).
    - _(Windows users)_ Make sure WSL 2 is enabled when prompted by Docker Desktop.
    - Verify Docker is available in your terminal:
        ```bash
        docker --version
        docker compose version
        ```

1. **PHP `^8.3` with PostgreSQL extensions (`pdo_pgsql` and `pgsql`)**
    - Verify in your terminal:
        ```powershell
        # Windows (PowerShell)
        php -m | Select-String -Pattern "pgsql"
        ```
        ```bash
        # macOS / Linux / Git Bash
        php -m | grep pgsql
        ```
    - You should see both `pdo_pgsql` and `pgsql`.
    - If you use **Laravel Herd**, these extensions are enabled by default. If you installed PHP manually, run `php --ini`, open `php.ini`, uncomment `extension=pdo_pgsql` and `extension=pgsql`, and restart your terminal.

---


## Step 1: Start PostgreSQL in Docker Desktop

3. Open **Docker Desktop** and confirm the Docker engine is running.
4. Open a terminal in the project root (`plp-library-borrowing-system`) and run:
    ```bash
    docker compose up -d
    ```
   Docker will pull `postgres:16-alpine` (first run only), start the `plbs-postgres` container in the background, create the `plp_library` database, and attach the `plbs_pgdata` volume so your data persists across restarts.
6. Confirm the container is running:
    ```bash
    docker compose ps
    ```
    You will also see `plbs-postgres` listed as **Running** under the **Containers** tab in Docker Desktop.

---

## Step 2: Configure Laravel (`.env`)

1. If you do not have a `.env` file yet, copy `.env.example`:

    ```powershell
    # Windows (PowerShell)
    Copy-Item .env.example .env
    ```

    ```bash
    # macOS / Linux / Git Bash
    cp .env.example .env
    ```

    Then generate the Laravel application key:

    ```bash
    php artisan key:generate
    ```

1. Open `.env` and verify the database variables match `compose.yaml`:
    ```env
    DB_CONNECTION=pgsql
    DB_HOST=127.0.0.1
    DB_PORT=5432
    DB_DATABASE=plp_library
    DB_USERNAME=postgres
    DB_PASSWORD=password
    ```

---

## Step 3: Verify the Connection & Run Migrations

1. Clear any cached config and test Laravel's connection to PostgreSQL:

    ```bash
    php artisan config:clear
    php artisan db:show
    ```

    Confirm the output shows **PostgreSQL** connected to `plp_library` on `127.0.0.1:5432`.

1. Run the database migrations:

    ```bash
    php artisan migrate
    ```

1. _(Optional)_ Seed sample data:
    ```bash
    php artisan db:seed
    ```

---

## Day-to-Day Workflow

Docker Desktop only hosts the PostgreSQL server in the background. **All schema updates and data changes are done through Laravel Artisan commands**, not manually inside Docker.

### Laravel Database Commands

| Command                            | What it does                                                          |
| ---------------------------------- | --------------------------------------------------------------------- |
| `php artisan migrate`              | Applies any new migrations (run this after `git pull`).               |
| `php artisan migrate:fresh`        | Drops all tables and re-runs all migrations from scratch.             |
| `php artisan migrate:fresh --seed` | Resets all tables and runs all seeders.                               |
| `php artisan migrate:reset`        | Rolls back all migrations (leaves only the empty `migrations` table). |
| `php artisan db:wipe`              | Drops all tables, leaving `plp_library` completely empty.             |
| `php artisan db:show`              | Shows the current database connection details and table list.         |


### Docker Desktop / Compose Commands

You can start or stop `plbs-postgres` directly from the **Containers** tab in Docker Desktop, or from the terminal:

| Command                           | What it does                                                         |
| --------------------------------- | -------------------------------------------------------------------- |
| `docker compose up -d`            | Starts PostgreSQL in the background.                                 |
| `docker compose stop`             | Stops PostgreSQL (keeps your data).                                  |
| `docker compose down`             | Stops and removes the container (keeps your data in `plbs_pgdata`).  |
| `docker compose down -v`          | Stops the container **and permanently deletes all database data**.   |
| `docker compose logs -f postgres` | Streams live PostgreSQL logs.                                        |

---

## Inspecting & Querying the Database

### 1. Interactive `psql` Shell (via Docker)

Run `psql` directly inside the container — no local PostgreSQL install needed:

```bash
docker compose exec postgres psql -U postgres -d plp_library
```

Useful `psql` commands:

- `\dt` — list all tables
- `\d table_name` — inspect columns, data types, and constraints of a table
- `SELECT * FROM migrations;` — run a SQL query _(end queries with `;`)_
- `\q` — exit `psql`

### 2. Laravel Tinker

```bash
php artisan tinker
```

```php
DB::select('SELECT version()');
DB::table('migrations')->get();
App\Models\User::all();
```

### 3. Visual GUI Client (DBeaver, pgAdmin 4, TablePlus, or IDE Extension)

Connect to your Docker PostgreSQL instance using:

- **Host:** `127.0.0.1`
- **Port:** `5432`
- **Database:** `plp_library`
- **Username:** `postgres`
- **Password:** `password`

---

## Troubleshooting

- **`error during connect` / Docker daemon is not running**
    - Open **Docker Desktop** and wait until the engine status is green before running `docker compose up -d`.

- **`could not find driver` when running `php artisan migrate`**
    - PHP does not have `pdo_pgsql` enabled. Run `php --ini` to find your `php.ini`, uncomment `extension=pdo_pgsql` and `extension=pgsql`, and restart your terminal.

- **`SQLSTATE[08006] Connection refused` on port `5432`**
    - The `plbs-postgres` container is stopped. Start it in Docker Desktop or run `docker compose up -d`.

- **`Bind for 0.0.0.0:5432 failed: port is already allocated`**
    - Another PostgreSQL instance is already using port `5432` on your machine. Stop the other PostgreSQL service (on Windows: open **Services** → stop `postgresql-x64-*`), then run `docker compose up -d` again.

- **`password authentication failed for user "postgres"`**
    - `DB_PASSWORD` in `.env` does not match the password saved in the `plbs_pgdata` volume.
    - Note: Editing `POSTGRES_PASSWORD` in `compose.yaml` does not change the password of an existing volume. To reset the volume with the password in `compose.yaml`, run:
        ```bash
        docker compose down -v
        docker compose up -d
        php artisan migrate
        ```
