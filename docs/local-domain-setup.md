# Local Domain Setup (Laravel Herd)

This guide explains how to configure your local environment so you can access the app at `http://plbs.test` (or `https://plbs.test`) instead of `http://localhost:8000`.

## Prerequisites

- [Laravel Herd](https://herd.laravel.com/) installed on your machine.

## Steps

### 1. Link the Project in Herd

Open a terminal in the `my-app` directory and run:

```powershell
herd link plbs
```

*(Alternatively, in the Herd GUI, go to **Sites → Add → Link existing project**, select `my-app`, and name it `plbs`.)*

If you want **HTTPS** (`https://plbs.test`), also run:

```powershell
herd secure plbs
```

### 2. Update `.env`

In `my-app/.env`, update `APP_URL` to match the Herd domain:

```env
APP_URL=http://plbs.test
```

*(Use `https://plbs.test` if you ran `herd secure plbs`.)*

### 3. Vite Configuration

`my-app/vite.config.ts` is already configured with `detectTls: 'plbs.test'` in `laravel-vite-plugin` so Vite HMR works with both HTTP and HTTPS.

### 4. Clear Config & Start Vite

Since Herd serves PHP/Laravel automatically, you do not need `php artisan serve`. Run:

```powershell
php artisan config:clear
npm run dev
```

Then open **`http://plbs.test`** (or **`https://plbs.test`**) in your browser.
