# File Upload Troubleshooting Guide (Book Covers & PDFs)

This guide explains how to fix PHP file upload errors when uploading book covers and digital book PDFs in local development for the **PLP Library Borrowing System (PLBS)**.

---

## Common Symptoms

- Uploading a book cover or PDF fails immediately, and the dev server logs show:
  ```text
  [server] PHP Warning: PHP Request Startup: File upload error - unable to create a temporary file in Unknown on line 0
  ```
- Uploading a larger PDF (for example, > 8 MB) fails silently, resets the form, or returns a validation error claiming the file is missing even after increasing `upload_max_filesize`.

---

## Why This Happens

1. **`upload_tmp_dir` and `sys_temp_dir` are not explicitly set (Windows):**
   When running `composer run dev` / `php artisan dev` / `php artisan serve`, Laravel spawns the built-in PHP server with a restricted set of environment variables. On Windows, `TMP` and `TEMP` are not passed through by default. If `upload_tmp_dir` is commented out in `php.ini`, PHP falls back to a system directory (such as `C:\Windows\Temp`) that is not writable by standard users, causing the `unable to create a temporary file` warning.

2. **`post_max_size` is smaller than `upload_max_filesize`:**
   PHP's default `post_max_size` is `8M`. Even if `upload_max_filesize` is raised to `100M`, any request whose total payload (cover image + PDF + form fields) exceeds `post_max_size` will be dropped by PHP before Laravel receives it.

---

## Step-by-Step Fix

### Step 1: Find Your Active `php.ini`

Run the following command in your terminal:

```bash
php --ini
```

Look for the **Loaded Configuration File** path, for example:
- **Windows (Laravel Herd):** `C:\Users\<YourUsername>\.config\herd\bin\php85\php.ini`
- **Windows (Standalone PHP / XAMPP / Laragon):** `C:\php\php.ini` or `C:\xampp\php\php.ini`
- **macOS (Laravel Herd):** `~/Library/Application Support/Herd/config/php/85/php.ini`

### Step 2: Update Upload & Temp Directory Settings in `php.ini`

Open your `php.ini` file and update (or uncomment by removing the leading `;`) the following directives:

#### Windows

Replace `<YourUsername>` with your actual Windows username (or run `echo $env:TEMP` in PowerShell to see your exact temp folder path):

```ini
file_uploads = On
upload_max_filesize = 100M
post_max_size = 128M
sys_temp_dir = "C:\Users\<YourUsername>\AppData\Local\Temp"
upload_tmp_dir = "C:\Users\<YourUsername>\AppData\Local\Temp"
```

#### macOS / Linux

```ini
file_uploads = On
upload_max_filesize = 100M
post_max_size = 128M
sys_temp_dir = "/tmp"
upload_tmp_dir = "/tmp"
```

> **Note:** Always set `post_max_size` slightly larger than `upload_max_filesize` (for example, `128M` for a `100M` max file size) to leave room for multiple files and form data in the same request.

### Step 3: Restart Your Dev Server

PHP only reads `php.ini` when the server process starts. Stop your running dev server (`Ctrl+C`) and start it again:

```bash
composer run dev
```

*(If you are serving the site through Laravel Herd's Nginx/PHP-FPM instead of `php artisan serve`, restart Herd services from the Herd menu.)*

---

## Verify Your Configuration

Run the command below to confirm PHP loads the updated settings even without `TMP`/`TEMP` environment variables:

```powershell
# Windows (PowerShell)
$env:TMP = ''; $env:TEMP = ''; php -r "echo 'upload_tmp_dir: ', ini_get('upload_tmp_dir'), PHP_EOL, 'sys_temp_dir: ', ini_get('sys_temp_dir'), PHP_EOL, 'upload_max_filesize: ', ini_get('upload_max_filesize'), PHP_EOL, 'post_max_size: ', ini_get('post_max_size'), PHP_EOL;"
```

```bash
# macOS / Linux / Git Bash
php -r "echo 'upload_tmp_dir: ', ini_get('upload_tmp_dir'), PHP_EOL, 'sys_temp_dir: ', ini_get('sys_temp_dir'), PHP_EOL, 'upload_max_filesize: ', ini_get('upload_max_filesize'), PHP_EOL, 'post_max_size: ', ini_get('post_max_size'), PHP_EOL;"
```

Expected output (with your own temp path):

```text
upload_tmp_dir: C:\Users\<YourUsername>\AppData\Local\Temp
sys_temp_dir: C:\Users\<YourUsername>\AppData\Local\Temp
upload_max_filesize: 100M
post_max_size: 128M
```

---

## Additional Checklist

If uploads succeed without PHP warnings but cover images do not render in the browser, ensure the public storage symlink exists:

```bash
php artisan storage:link
```
