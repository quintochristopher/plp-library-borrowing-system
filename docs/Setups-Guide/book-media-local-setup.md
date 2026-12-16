# Book Covers & PDFs Local Setup Guide

This guide explains how book covers and digital book PDFs are stored in the **PLP Library Borrowing System (PLBS)** and what developers need to do after pulling so seeded covers and PDFs reflect properly on their machines.

---

## How Book Media Is Stored

| Asset Type                 | Laravel Disk      | Storage Path                                            | Tracked in Git? |
| -------------------------- | ----------------- | ------------------------------------------------------- | --------------- |
| Seeded book covers         | `public`          | `storage/app/public/book-covers/<filename>`             | Yes             |
| Admin-uploaded book covers | `public`          | `storage/app/public/book-covers/<book_id>/<hash>.<ext>` | No (gitignored) |
| Seeded book PDFs           | `local` (private) | `storage/app/private/book-pdfs/<filename>.pdf`          | Yes             |
| Admin-uploaded book PDFs   | `local` (private) | `storage/app/private/book-pdfs/<book_id>/<hash>.pdf`    | No (gitignored) |

> **Why admin-uploaded files don't appear on other devs' machines:**
> Each developer runs a local database and local storage. Only the **seeded** catalog covers and PDFs are committed to Git. Files uploaded locally through the Admin Book Management UI are intentionally ignored by `.gitignore` and only exist on the machine where they were uploaded.

---

## Step-by-Step Setup After Pulling

### Step 1: Pull the Latest Changes

```bash
git pull
```

Confirm the seeded files exist locally:

- `storage/app/public/book-covers/` — `clean_code.jpg`, `discrete.jfif`, `dsa.jpg`, `history.jpg`, `psych.jpg`
- `storage/app/private/book-pdfs/` — `clean-code-reference.pdf`, `discrete-mathematics-and-applications.pdf`, `introduction-to-psychology.pdf`

### Step 2: Create the Public Storage Symlink

Public book covers are served from `/storage/book-covers/...` via the `public/storage` symlink (which is gitignored and must be created once per machine):

```bash
php artisan storage:link
```

_(Fresh clones using `composer setup` will run this automatically.)_

### Step 3: Match `APP_URL` in `.env` to Your Local Server URL

`Book::$cover_url` generates URLs using `APP_URL` from `.env`. Make sure `APP_URL` matches the exact host and port you open in your browser:

- **Using `composer dev` / `php artisan serve`:**
    ```dotenv
    APP_URL=http://localhost:8000
    ```
- **Using Laravel Herd:**
    ```dotenv
    APP_URL=http://plp-library-borrowing-system.test
    ```

If you updated `.env`, clear the config cache:

```bash
php artisan config:clear
```

### Step 4: Refresh Seeded Catalog Records

If your database was seeded before the storage paths changed (e.g. still referencing `assets/covers/...` or `digital-books/...`), re-run the catalog seeder:

```bash
php artisan db:seed --class=CatalogSeeder
```

Or reset and re-seed the entire local database:

```bash
php artisan migrate:fresh --seed
```

---

## Verify Everything Works

1. Run the catalog asset feature tests:
    ```bash
    php artisan test tests/Feature/BorrowerInterfaceTest.php
    ```
2. Start the app (`composer dev`) and visit `/books`:
    - Seeded books should display their cover images.
    - Books with seeded PDFs (_Clean Code_, _Introduction to Psychology_, _Discrete Mathematics and Its Applications_) should show the **Download PDF** button and download successfully.

---

## Troubleshooting

| Symptom                                                                    | Likely Cause                                              | Fix                                                                    |
| -------------------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------- |
| Covers show the fallback icon instead of images                            | `public/storage` symlink is missing                       | Run `php artisan storage:link`                                         |
| Cover image requests fail with connection refused / wrong port in DevTools | `APP_URL` in `.env` doesn't match the URL in your browser | Update `APP_URL` in `.env` and run `php artisan config:clear`          |
| **Download PDF** button is missing or returns `404` for seeded books       | Database still has old `digital-books/...` paths          | Run `php artisan db:seed --class=CatalogSeeder`                        |
| Uploading new covers or PDFs fails locally                                 | PHP `upload_tmp_dir` or `post_max_size` issue             | See [file-upload-troubleshooting.md](./file-upload-troubleshooting.md) |
