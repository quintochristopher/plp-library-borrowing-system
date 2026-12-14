# PLP Library Borrowing System (PLBS) — System Design Document (Revised Database Architecture)

> **Version:** 2.0 (Revised)  
> **Target DBMS:** PostgreSQL 16 (with SQLite compatibility for automated testing)  
> **Framework:** Laravel 13 + Fortify + Inertia.js (React/TypeScript)  
> **Scope:** Complete relational database architecture aligned with the actual PLBS front-end workflows, covering Role-Based Access Control (RBAC), student registration & approval, centralized physical/digital book catalog, borrowing requests, circulation (release, return, integrated overdue monitoring), profile update requests, and reporting.

---

## 1. Database Design Overview

The revised PLBS database is organized into **9 domain tables** and **7 Laravel/Fortify infrastructure tables** (`password_reset_tokens`, `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, plus `passkeys` for WebAuthn security).

### Core Design Principles

1. **Normalized, Centralized Master Catalog (`books`)**  
   Every book title has **exactly one record** in `books`, regardless of format. Physical inventory lives in `physical_book_copies` (1-to-many) and digital PDFs live in `digital_book_files` (1-to-0..1 enforced via `UNIQUE(book_id)`). A title can therefore be physical-only, digital-only, or both without ever duplicating catalog records.
2. **Clean Separation of Borrowing Requests vs. Circulation Loans**  
   `borrowing_requests` tracks the request lifecycle (`pending` -> `approved` / `rejected` / `cancelled` -> `released`). `borrowing_transactions` is created **only** when staff physically release an approved book at the Circulation Desk and stores the complete loan lifecycle (`released_at`, `due_at`, `returned_at`, `return_condition`, `status`).
3. **Single-Role RBAC (`roles` + `users.role_id`)**  
   Every user belongs to exactly one of three roles (`administrator`, `librarian`, `borrower`), simplifying role-based login redirects and middleware enforcement while eliminating unnecessary many-to-many pivot overhead.
4. **Derived Overdue Identification (No Stale Status, No Separate Overdue Page)**  
   Overdue status is never stored as a separate enum value that could drift out of sync. A loan is overdue whenever `status = 'borrowed' AND returned_at IS NULL AND due_at < NOW()`. Overdue filtering is integrated directly into the Circulation page's Return tab and Reporting queries.
5. **Database-Enforced Data Integrity**  
   PostgreSQL `CHECK` constraints and partial unique indexes guarantee that:
    - No two accounts share an `email` or `student_id`.
    - No borrower has two open (`pending`/`approved`) requests for the same book.
    - No physical copy is reserved for more than one `approved` request at a time.
    - No physical copy is checked out on more than one active (`borrowed`) loan at a time.
    - Return metadata (`returned_at`, `return_condition`) is always consistent with `status`.
    - Historical borrowing records are protected via `RESTRICT` foreign keys and book archiving (`archived_at`).
6. **Laravel & Fortify Convention Alignment**  
   Standard `id` primary keys and `users.name` / `users.password` columns ensure seamless compatibility with Laravel Fortify (authentication, password reset, two-factor auth, passkeys) and Inertia.js front-end contracts.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    roles ||--o{ users : "assigns role to"
    users ||--o{ users : "account_reviewed_by"
    users ||--o{ borrowing_requests : "submits (user_id)"
    users ||--o{ borrowing_requests : "reviews (reviewed_by)"
    users ||--o{ borrowing_transactions : "releases (released_by)"
    users ||--o{ borrowing_transactions : "receives (received_by)"
    users ||--o{ digital_book_files : "uploads (uploaded_by)"
    users ||--o{ profile_update_requests : "submits (user_id)"
    users ||--o{ profile_update_requests : "reviews (reviewed_by)"
    users ||--o{ passkeys : "registers"

    book_categories ||--o{ books : "categorizes"
    books ||--o{ physical_book_copies : "has physical copies"
    books ||--o| digital_book_files : "has at most one PDF"
    books ||--o{ borrowing_requests : "requested in"

    physical_book_copies ||--o{ borrowing_requests : "reserved for"
    physical_book_copies ||--o{ borrowing_transactions : "checked out in"

    borrowing_requests ||--o| borrowing_transactions : "fulfilled by"

    roles {
        bigint id PK
        varchar name UK
        varchar display_name
        varchar description
        timestamp created_at
        timestamp updated_at
    }

    users {
        bigint id PK
        bigint role_id FK
        varchar student_id UK
        varchar name
        varchar email UK
        timestamp email_verified_at
        varchar password
        enum account_status
        bigint account_reviewed_by FK
        timestamp account_reviewed_at
        varchar rejection_reason
        timestamp created_at
        timestamp updated_at
    }

    book_categories {
        bigint id PK
        varchar name UK
        varchar slug UK
        varchar description
        timestamp created_at
        timestamp updated_at
    }

    books {
        bigint id PK
        bigint category_id FK
        varchar title
        varchar author
        varchar isbn UK
        varchar publisher
        smallint publication_year
        text description
        varchar cover_image_path
        timestamp archived_at
        timestamp created_at
        timestamp updated_at
    }

    physical_book_copies {
        bigint id PK
        bigint book_id FK
        varchar accession_number UK
        enum status
        varchar notes
        timestamp created_at
        timestamp updated_at
    }

    digital_book_files {
        bigint id PK
        bigint book_id FK, UK
        varchar original_name
        varchar file_path UK
        varchar mime_type
        bigint file_size
        bigint uploaded_by FK
        timestamp created_at
        timestamp updated_at
    }

    borrowing_requests {
        bigint id PK
        bigint user_id FK
        bigint book_id FK
        bigint physical_book_copy_id FK
        enum status
        timestamp requested_at
        bigint reviewed_by FK
        timestamp reviewed_at
        varchar rejection_reason
        date pickup_deadline
        timestamp cancelled_at
        timestamp created_at
        timestamp updated_at
    }

    borrowing_transactions {
        bigint id PK
        bigint borrowing_request_id FK, UK
        bigint physical_book_copy_id FK
        bigint released_by FK
        timestamp released_at
        timestamp due_at
        bigint received_by FK
        timestamp returned_at
        enum return_condition
        varchar return_remarks
        enum status
        timestamp created_at
        timestamp updated_at
    }

    profile_update_requests {
        bigint id PK
        bigint user_id FK
        varchar requested_student_id
        varchar requested_name
        varchar requested_email
        varchar current_student_id
        varchar current_name
        varchar current_email
        varchar reason
        enum status
        bigint reviewed_by FK
        timestamp reviewed_at
        varchar rejection_reason
        timestamp created_at
        timestamp updated_at
    }

    passkeys {
        bigint id PK
        bigint user_id FK
        varchar name
        varchar credential_id UK
        json credential
        timestamp last_used_at
        timestamp created_at
        timestamp updated_at
    }
```

---

## 3. Table Descriptions

### Domain Tables

| Table                     | Purpose                                                                                                                                                 | Primary Workflows / Screens                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `roles`                   | Lookup table defining the 3 system roles (`administrator`, `librarian`, `borrower`).                                                                    | Login redirect, RBAC middleware (`role:`), Borrowers & Account Management.                                                       |
| `users`                   | Unified user store for administrators, librarians/staff, and student borrowers, including registration approval/rejection audit fields.                 | Registration, Login, Account Approval (Borrowers page), Dashboards, Profile.                                                     |
| `book_categories`         | Catalog genres/categories with URL-friendly slugs.                                                                                                      | Catalog category filter, Books Management, Category Management.                                                                  |
| `books`                   | Centralized master catalog storing one bibliographic record per title, cover image path, and archive timestamp.                                         | Student Catalog, Book Details, Books Management, Staff Dashboard, Reports.                                                       |
| `physical_book_copies`    | Individual physical inventory copies tracked by unique accession number and live circulation status.                                                    | Book Details ("Request Book"), Books Management (Physical Copies tab), Requests approval, Circulation Release & Return, Reports. |
| `digital_book_files`      | Single downloadable PDF file attached to a master book title (`UNIQUE(book_id)`).                                                                       | Book Details ("Download PDF"), Books Management (Digital File tab), Reports.                                                     |
| `borrowing_requests`      | Tracks student requests for physical books from submission through staff approval/rejection, copy reservation, cancellation, or handoff to circulation. | Book Details, My Borrowings, Borrower Dashboard, Staff Dashboard, Requests page, Circulation > Release tab, Reports.             |
| `borrowing_transactions`  | Records active and completed physical loans (release date, due date, return date, inspected condition, and staff audit trail).                          | Borrower Dashboard, My Borrowings, Circulation > Release & Return tabs (with overdue filter), Staff Dashboard, Reports.          |
| `profile_update_requests` | Stores student-submitted requests to change `student_id`, `name`, or `email` until reviewed and approved/rejected by staff.                             | Borrower Profile page, Staff Borrowers Management page.                                                                          |

### Framework / Infrastructure Tables

| Table                                | Purpose                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------- |
| `password_reset_tokens`              | Stores password reset tokens for Laravel Fortify's forgot-password flow.  |
| `sessions`                           | Stores active HTTP sessions (`SESSION_DRIVER=database`).                  |
| `cache`, `cache_locks`               | Database cache and Fortify rate-limiter storage (`CACHE_STORE=database`). |
| `jobs`, `job_batches`, `failed_jobs` | Asynchronous queue storage (`QUEUE_CONNECTION=database`).                 |
| `passkeys`                           | Stores WebAuthn passkey credentials for Fortify's Security Settings page. |

---

## 4. Column Definitions / Data Dictionary

### 4.1 `roles`

- **Purpose:** Defines the RBAC roles in PLBS.
- **Primary Key:** `id`
- **Foreign Keys:** None
- **Relationships:** Has many `users` (`users.role_id`).
- **Used By:** Authentication/login redirect, `EnsureUserHasRole` middleware, Account Management.

| Column         | Type           | Nullable | Default        | Constraints / Notes                                                    |
| -------------- | -------------- | -------- | -------------- | ---------------------------------------------------------------------- |
| `id`           | `BIGINT`       | No       | Auto-increment | Primary key                                                            |
| `name`         | `VARCHAR(50)`  | No       | —              | `UNIQUE`. Machine identifier: `administrator`, `librarian`, `borrower` |
| `display_name` | `VARCHAR(100)` | No       | —              | Human-readable label (e.g., `Librarian / Staff`)                       |
| `description`  | `VARCHAR(255)` | Yes      | `NULL`         | Summary of role permissions                                            |
| `created_at`   | `TIMESTAMP`    | Yes      | `NULL`         | Record creation timestamp                                              |
| `updated_at`   | `TIMESTAMP`    | Yes      | `NULL`         | Last update timestamp                                                  |

---

### 4.2 `users`

- **Purpose:** Stores all user accounts across all roles along with borrower registration approval/rejection state.
- **Primary Key:** `id`
- **Foreign Keys:**
    - `role_id` -> `roles.id` (`ON DELETE RESTRICT`)
    - `account_reviewed_by` -> `users.id` (`ON DELETE SET NULL`)
- **Relationships:** Belongs to `roles`; self-references `users` (reviewer); has many `borrowing_requests`, `borrowing_transactions` (via requests), `profile_update_requests`, `passkeys`; acts as staff actor on reviewed requests, released/returned loans, and uploaded digital files.
- **Used By:** Registration, Login, RBAC, Borrowers Management, Borrower Profile, Dashboards, Reports.

| Column                      | Type           | Nullable | Default        | Constraints / Notes                                                                     |
| --------------------------- | -------------- | -------- | -------------- | --------------------------------------------------------------------------------------- |
| `id`                        | `BIGINT`       | No       | Auto-increment | Primary key                                                                             |
| `role_id`                   | `BIGINT`       | No       | —              | FK -> `roles.id` (`RESTRICT`). Composite index `(role_id, account_status)`              |
| `student_id`                | `VARCHAR(30)`  | Yes      | `NULL`         | `UNIQUE`. Required for borrowers; `NULL` for staff accounts                             |
| `name`                      | `VARCHAR(255)` | No       | —              | Full name of the user                                                                   |
| `email`                     | `VARCHAR(255)` | No       | —              | `UNIQUE`. Login username and contact email                                              |
| `email_verified_at`         | `TIMESTAMP`    | Yes      | `NULL`         | Timestamp when email was verified                                                       |
| `password`                  | `VARCHAR(255)` | No       | —              | Hashed password (bcrypt/argon2)                                                         |
| `two_factor_secret`         | `TEXT`         | Yes      | `NULL`         | Fortify 2FA secret                                                                      |
| `two_factor_recovery_codes` | `TEXT`         | Yes      | `NULL`         | Fortify 2FA recovery codes                                                              |
| `two_factor_confirmed_at`   | `TIMESTAMP`    | Yes      | `NULL`         | Fortify 2FA confirmation timestamp                                                      |
| `account_status`            | `ENUM`         | No       | `'pending'`    | Indexed. One of: `pending`, `active`, `rejected`, `inactive`                            |
| `account_reviewed_by`       | `BIGINT`       | Yes      | `NULL`         | FK -> `users.id` (`SET NULL`). Staff who approved/rejected registration                 |
| `account_reviewed_at`       | `TIMESTAMP`    | Yes      | `NULL`         | Timestamp of account approval/rejection                                                 |
| `rejection_reason`          | `VARCHAR(255)` | Yes      | `NULL`         | Reason for rejection. `CHECK (rejection_reason IS NULL OR account_status = 'rejected')` |
| `remember_token`            | `VARCHAR(100)` | Yes      | `NULL`         | Laravel "Remember Me" token                                                             |
| `created_at`                | `TIMESTAMP`    | Yes      | `NULL`         | Registration timestamp                                                                  |
| `updated_at`                | `TIMESTAMP`    | Yes      | `NULL`         | Last update timestamp                                                                   |

---

### 4.3 `book_categories`

- **Purpose:** Organizes catalog books into searchable and filterable genres/categories.
- **Primary Key:** `id`
- **Foreign Keys:** None
- **Relationships:** Has many `books` (`books.category_id`).
- **Used By:** Catalog filters, Books Management, Category Management.

| Column        | Type           | Nullable | Default        | Constraints / Notes                                        |
| ------------- | -------------- | -------- | -------------- | ---------------------------------------------------------- |
| `id`          | `BIGINT`       | No       | Auto-increment | Primary key                                                |
| `name`        | `VARCHAR(100)` | No       | —              | `UNIQUE`. Category display name (e.g., `Computer Science`) |
| `slug`        | `VARCHAR(120)` | No       | —              | `UNIQUE`. URL/filter identifier (e.g., `computer-science`) |
| `description` | `VARCHAR(255)` | Yes      | `NULL`         | Optional category summary                                  |
| `created_at`  | `TIMESTAMP`    | Yes      | `NULL`         | Creation timestamp                                         |
| `updated_at`  | `TIMESTAMP`    | Yes      | `NULL`         | Last update timestamp                                      |

---

### 4.4 `books`

- **Purpose:** Centralized master catalog containing one bibliographic record per book title.
- **Primary Key:** `id`
- **Foreign Keys:** `category_id` -> `book_categories.id` (`ON DELETE SET NULL`)
- **Relationships:** Belongs to `book_categories`; has many `physical_book_copies`; has at most one `digital_book_files`; has many `borrowing_requests`; has many `borrowing_transactions` (through `physical_book_copies`).
- **Used By:** Student Catalog, Book Details, Books Management, Staff Dashboard, Reports.

| Column             | Type           | Nullable | Default        | Constraints / Notes                                                                                  |
| ------------------ | -------------- | -------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| `id`               | `BIGINT`       | No       | Auto-increment | Primary key                                                                                          |
| `category_id`      | `BIGINT`       | Yes      | `NULL`         | FK -> `book_categories.id` (`SET NULL`). `NULL` displays as "Uncategorized"                          |
| `title`            | `VARCHAR(255)` | No       | —              | Indexed. Book title                                                                                  |
| `author`           | `VARCHAR(255)` | No       | —              | Indexed. Primary author(s)                                                                           |
| `isbn`             | `VARCHAR(20)`  | Yes      | `NULL`         | `UNIQUE`. Optional ISBN-10 or ISBN-13                                                                |
| `publisher`        | `VARCHAR(255)` | Yes      | `NULL`         | Publisher name                                                                                       |
| `publication_year` | `SMALLINT`     | Yes      | `NULL`         | Indexed. `CHECK (publication_year IS NULL OR publication_year BETWEEN 1000 AND 9999)`                |
| `description`      | `TEXT`         | Yes      | `NULL`         | Synopsis or bibliographic notes                                                                      |
| `cover_image_path` | `VARCHAR(255)` | Yes      | `NULL`         | Relative storage path on `public` disk for uploaded book cover                                       |
| `archived_at`      | `TIMESTAMP`    | Yes      | `NULL`         | Indexed. `NULL` = active title; non-null = archived (hidden from student catalog, history preserved) |
| `created_at`       | `TIMESTAMP`    | Yes      | `NULL`         | Creation timestamp                                                                                   |
| `updated_at`       | `TIMESTAMP`    | Yes      | `NULL`         | Last update timestamp                                                                                |

---

### 4.5 `physical_book_copies`

- **Purpose:** Tracks each individual physical copy of a book title so circulation can assign, reserve, release, and inspect exact copies.
- **Primary Key:** `id`
- **Foreign Keys:** `book_id` -> `books.id` (`ON DELETE CASCADE`)
- **Relationships:** Belongs to `books`; has many `borrowing_requests`; has many `borrowing_transactions`.
- **Used By:** Catalog availability counts, Book Details, Books Management (Physical Copies tab), Requests approval, Circulation Release & Return, Inventory Reports.

| Column             | Type           | Nullable | Default        | Constraints / Notes                                                 |
| ------------------ | -------------- | -------- | -------------- | ------------------------------------------------------------------- |
| `id`               | `BIGINT`       | No       | Auto-increment | Primary key                                                         |
| `book_id`          | `BIGINT`       | No       | —              | FK -> `books.id` (`CASCADE`). Composite index `(book_id, status)`   |
| `accession_number` | `VARCHAR(50)`  | No       | —              | `UNIQUE`. Library barcode / accession identifier (e.g., `PLP-0042`) |
| `status`           | `ENUM`         | No       | `'available'`  | One of: `available`, `reserved`, `borrowed`, `damaged`, `lost`      |
| `notes`            | `VARCHAR(255)` | Yes      | `NULL`         | Shelf location or physical condition notes                          |
| `created_at`       | `TIMESTAMP`    | Yes      | `NULL`         | Creation timestamp                                                  |
| `updated_at`       | `TIMESTAMP`    | Yes      | `NULL`         | Last update timestamp                                               |

---

### 4.6 `digital_book_files`

- **Purpose:** Stores the single downloadable PDF file associated with a master catalog title.
- **Primary Key:** `id`
- **Foreign Keys:**
    - `book_id` -> `books.id` (`ON DELETE CASCADE`, `UNIQUE`)
    - `uploaded_by` -> `users.id` (`ON DELETE SET NULL`)
- **Relationships:** Belongs to one `books` record (1:0..1); belongs to `users` (uploader).
- **Used By:** Catalog digital badge/filter, Book Details ("Download PDF" button), Books Management (Digital File tab), Digital Inventory Reports.

| Column          | Type           | Nullable | Default             | Constraints / Notes                                                     |
| --------------- | -------------- | -------- | ------------------- | ----------------------------------------------------------------------- |
| `id`            | `BIGINT`       | No       | Auto-increment      | Primary key                                                             |
| `book_id`       | `BIGINT`       | No       | —                   | `UNIQUE` FK -> `books.id` (`CASCADE`). Enforces at most 1 PDF per title |
| `original_name` | `VARCHAR(255)` | No       | —                   | Original filename used for download headers                             |
| `file_path`     | `VARCHAR(255)` | No       | —                   | `UNIQUE`. Private storage path on the `local` disk                      |
| `mime_type`     | `VARCHAR(100)` | No       | `'application/pdf'` | MIME type of the uploaded file                                          |
| `file_size`     | `BIGINT`       | Yes      | `NULL`              | File size in bytes                                                      |
| `uploaded_by`   | `BIGINT`       | Yes      | `NULL`              | FK -> `users.id` (`SET NULL`). Staff who uploaded or replaced the PDF   |
| `created_at`    | `TIMESTAMP`    | Yes      | `NULL`              | Initial upload timestamp                                                |
| `updated_at`    | `TIMESTAMP`    | Yes      | `NULL`              | Last replacement timestamp                                              |

---

### 4.7 `borrowing_requests`

- **Purpose:** Manages the full lifecycle of physical book borrowing requests before a loan is released.
- **Primary Key:** `id`
- **Foreign Keys:**
    - `user_id` -> `users.id` (`ON DELETE RESTRICT`)
    - `book_id` -> `books.id` (`ON DELETE RESTRICT`)
    - `physical_book_copy_id` -> `physical_book_copies.id` (`ON DELETE RESTRICT`)
    - `reviewed_by` -> `users.id` (`ON DELETE SET NULL`)
- **Relationships:** Belongs to `users` (borrower), `books`, `physical_book_copies` (reserved copy), `users` (reviewer); has at most one `borrowing_transactions`.
- **Used By:** Book Details ("Request Book"), My Borrowings, Borrower Dashboard, Staff Dashboard, Requests page, Circulation > Release tab, Reports.

| Column                  | Type           | Nullable | Default             | Constraints / Notes                                                                                |
| ----------------------- | -------------- | -------- | ------------------- | -------------------------------------------------------------------------------------------------- |
| `id`                    | `BIGINT`       | No       | Auto-increment      | Primary key                                                                                        |
| `user_id`               | `BIGINT`       | No       | —                   | FK -> `users.id` (`RESTRICT`). Submitting borrower. Index `(user_id, status)`                      |
| `book_id`               | `BIGINT`       | No       | —                   | FK -> `books.id` (`RESTRICT`). Requested title. Index `(book_id, status)`                          |
| `physical_book_copy_id` | `BIGINT`       | Yes      | `NULL`              | FK -> `physical_book_copies.id` (`RESTRICT`). Reserved copy assigned on approval                   |
| `status`                | `ENUM`         | No       | `'pending'`         | One of: `pending`, `approved`, `rejected`, `cancelled`, `released`. Index `(status, requested_at)` |
| `requested_at`          | `TIMESTAMP`    | No       | `CURRENT_TIMESTAMP` | When the student submitted the request                                                             |
| `reviewed_by`           | `BIGINT`       | Yes      | `NULL`              | FK -> `users.id` (`SET NULL`). Staff who approved or rejected                                      |
| `reviewed_at`           | `TIMESTAMP`    | Yes      | `NULL`              | Timestamp of staff decision                                                                        |
| `rejection_reason`      | `VARCHAR(255)` | Yes      | `NULL`              | Explanation recorded when `status = 'rejected'`                                                    |
| `pickup_deadline`       | `DATE`         | Yes      | `NULL`              | Last date to claim an `approved` book at the desk                                                  |
| `cancelled_at`          | `TIMESTAMP`    | Yes      | `NULL`              | Timestamp when cancelled by borrower                                                               |
| `created_at`            | `TIMESTAMP`    | Yes      | `NULL`              | Creation timestamp                                                                                 |
| `updated_at`            | `TIMESTAMP`    | Yes      | `NULL`              | Last update timestamp                                                                              |

**Table-Level Integrity Constraints (`borrowing_requests`):**

- Partial Unique Index: `(user_id, book_id) WHERE status IN ('pending', 'approved')` — prevents duplicate open requests by the same student for the same title.
- Partial Unique Index: `(physical_book_copy_id) WHERE status = 'approved'` — prevents reserving the same copy for two approved requests simultaneously.
- `CHECK`: `status NOT IN ('approved', 'released') OR physical_book_copy_id IS NOT NULL`
- `CHECK`: `status NOT IN ('approved', 'rejected', 'released') OR reviewed_at IS NOT NULL`
- `CHECK`: `(status = 'cancelled') = (cancelled_at IS NOT NULL)`
- `CHECK`: `reviewed_at IS NULL OR reviewed_at >= requested_at`

---

### 4.8 `borrowing_transactions`

- **Purpose:** Records every physical book release and return (active loans, overdue loans, and borrowing history).
- **Primary Key:** `id`
- **Foreign Keys:**
    - `borrowing_request_id` -> `borrowing_requests.id` (`ON DELETE RESTRICT`, `UNIQUE`)
    - `physical_book_copy_id` -> `physical_book_copies.id` (`ON DELETE RESTRICT`)
    - `released_by` -> `users.id` (`ON DELETE SET NULL`)
    - `received_by` -> `users.id` (`ON DELETE SET NULL`)
- **Relationships:** Belongs to one `borrowing_requests` (1:0..1), one `physical_book_copies`, and staff actors (`released_by`, `received_by`). Reaches borrower via `borrowing_requests.user_id` and book via `physical_book_copies.book_id`.
- **Used By:** Circulation > Release & Return tabs (including overdue filter), Borrower Dashboard, My Borrowings, Staff Dashboard, Reports.

| Column                  | Type           | Nullable | Default        | Constraints / Notes                                                             |
| ----------------------- | -------------- | -------- | -------------- | ------------------------------------------------------------------------------- |
| `id`                    | `BIGINT`       | No       | Auto-increment | Primary key                                                                     |
| `borrowing_request_id`  | `BIGINT`       | No       | —              | `UNIQUE` FK -> `borrowing_requests.id` (`RESTRICT`). 1 request = at most 1 loan |
| `physical_book_copy_id` | `BIGINT`       | No       | —              | FK -> `physical_book_copies.id` (`RESTRICT`). Exact copy handed to borrower     |
| `released_by`           | `BIGINT`       | Yes      | `NULL`         | FK -> `users.id` (`SET NULL`). Staff who released the book                      |
| `released_at`           | `TIMESTAMP`    | No       | —              | Indexed. Date/time the physical copy was handed to the borrower                 |
| `due_at`                | `TIMESTAMP`    | No       | —              | Due date/time assigned upon release. Composite index `(status, due_at)`         |
| `received_by`           | `BIGINT`       | Yes      | `NULL`         | FK -> `users.id` (`SET NULL`). Staff who processed the return                   |
| `returned_at`           | `TIMESTAMP`    | Yes      | `NULL`         | Indexed. Actual return timestamp (`NULL` while borrowed)                        |
| `return_condition`      | `ENUM`         | Yes      | `NULL`         | Inspected condition on return: `good`, `damaged`, `lost`                        |
| `return_remarks`        | `VARCHAR(255)` | Yes      | `NULL`         | Optional staff notes on return                                                  |
| `status`                | `ENUM`         | No       | `'borrowed'`   | One of: `borrowed`, `returned` (overdue is derived from `status` + `due_at`)    |
| `created_at`            | `TIMESTAMP`    | Yes      | `NULL`         | Creation timestamp                                                              |
| `updated_at`            | `TIMESTAMP`    | Yes      | `NULL`         | Last update timestamp                                                           |

**Table-Level Integrity Constraints (`borrowing_transactions`):**

- Partial Unique Index: `(physical_book_copy_id) WHERE status = 'borrowed'` — guarantees a physical copy cannot be actively borrowed by two people at once.
- `CHECK`: `due_at > released_at`
- `CHECK`: `returned_at IS NULL OR returned_at >= released_at`
- `CHECK`: `(status = 'borrowed' AND returned_at IS NULL AND return_condition IS NULL) OR (status = 'returned' AND returned_at IS NOT NULL AND return_condition IS NOT NULL)`

---

### 4.9 `profile_update_requests`

- **Purpose:** Captures borrower-initiated requests to change their `student_id`, `name`, or `email` for staff review before modifying `users`.
- **Primary Key:** `id`
- **Foreign Keys:**
    - `user_id` -> `users.id` (`ON DELETE CASCADE`)
    - `reviewed_by` -> `users.id` (`ON DELETE SET NULL`)
- **Relationships:** Belongs to `users` (requester) and `users` (reviewer).
- **Used By:** Borrower Profile page, Staff Borrowers Management page.

| Column                 | Type           | Nullable | Default        | Constraints / Notes                                                     |
| ---------------------- | -------------- | -------- | -------------- | ----------------------------------------------------------------------- |
| `id`                   | `BIGINT`       | No       | Auto-increment | Primary key                                                             |
| `user_id`              | `BIGINT`       | No       | —              | FK -> `users.id` (`CASCADE`). Borrower requesting the change            |
| `requested_student_id` | `VARCHAR(30)`  | Yes      | `NULL`         | Desired new Student ID (`NULL` = unchanged)                             |
| `requested_name`       | `VARCHAR(255)` | Yes      | `NULL`         | Desired new full name (`NULL` = unchanged)                              |
| `requested_email`      | `VARCHAR(255)` | Yes      | `NULL`         | Desired new email address (`NULL` = unchanged)                          |
| `current_student_id`   | `VARCHAR(30)`  | Yes      | `NULL`         | Snapshot of `users.student_id` when submitted                           |
| `current_name`         | `VARCHAR(255)` | No       | —              | Snapshot of `users.name` when submitted                                 |
| `current_email`        | `VARCHAR(255)` | No       | —              | Snapshot of `users.email` when submitted                                |
| `reason`               | `VARCHAR(255)` | Yes      | `NULL`         | Optional student explanation                                            |
| `status`               | `ENUM`         | No       | `'pending'`    | One of: `pending`, `approved`, `rejected`. Index `(status, created_at)` |
| `reviewed_by`          | `BIGINT`       | Yes      | `NULL`         | FK -> `users.id` (`SET NULL`). Staff who approved or rejected           |
| `reviewed_at`          | `TIMESTAMP`    | Yes      | `NULL`         | Timestamp of staff decision                                             |
| `rejection_reason`     | `VARCHAR(255)` | Yes      | `NULL`         | Reason if rejected                                                      |
| `created_at`           | `TIMESTAMP`    | Yes      | `NULL`         | Submission timestamp                                                    |
| `updated_at`           | `TIMESTAMP`    | Yes      | `NULL`         | Last update timestamp                                                   |

**Table-Level Integrity Constraints (`profile_update_requests`):**

- Partial Unique Index: `(user_id) WHERE status = 'pending'` — prevents flooding staff with multiple simultaneous pending requests from the same student.
- `CHECK`: `requested_student_id IS NOT NULL OR requested_name IS NOT NULL OR requested_email IS NOT NULL`
- `CHECK`: `status = 'pending' OR reviewed_at IS NOT NULL`

---

## 5. Primary Keys and Foreign Keys

| Table                     | Primary Key | Foreign Keys & Delete Behavior                                                                                                                                                                                                  |
| ------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `roles`                   | `id`        | —                                                                                                                                                                                                                               |
| `users`                   | `id`        | `role_id` -> `roles.id` (`RESTRICT`); `account_reviewed_by` -> `users.id` (`SET NULL`)                                                                                                                                          |
| `book_categories`         | `id`        | —                                                                                                                                                                                                                               |
| `books`                   | `id`        | `category_id` -> `book_categories.id` (`SET NULL`)                                                                                                                                                                              |
| `physical_book_copies`    | `id`        | `book_id` -> `books.id` (`CASCADE`)                                                                                                                                                                                             |
| `digital_book_files`      | `id`        | `book_id` -> `books.id` (`CASCADE`, `UNIQUE`); `uploaded_by` -> `users.id` (`SET NULL`)                                                                                                                                         |
| `borrowing_requests`      | `id`        | `user_id` -> `users.id` (`RESTRICT`); `book_id` -> `books.id` (`RESTRICT`); `physical_book_copy_id` -> `physical_book_copies.id` (`RESTRICT`); `reviewed_by` -> `users.id` (`SET NULL`)                                         |
| `borrowing_transactions`  | `id`        | `borrowing_request_id` -> `borrowing_requests.id` (`RESTRICT`, `UNIQUE`); `physical_book_copy_id` -> `physical_book_copies.id` (`RESTRICT`); `released_by` -> `users.id` (`SET NULL`); `received_by` -> `users.id` (`SET NULL`) |
| `profile_update_requests` | `id`        | `user_id` -> `users.id` (`CASCADE`); `reviewed_by` -> `users.id` (`SET NULL`)                                                                                                                                                   |
| `passkeys`                | `id`        | `user_id` -> `users.id` (`CASCADE`)                                                                                                                                                                                             |

---

## 6. Table Relationships and Cardinalities

| Relationship                                       | Cardinality | Explanation                                                                                            |
| -------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------ |
| `roles` -> `users`                                 | `1 : N`     | Each role can be assigned to many users; every user has exactly one role.                              |
| `users` (reviewer) -> `users` (borrower)           | `1 : 0..N`  | A staff member may review many borrower registrations; each registration has 0 or 1 reviewer.          |
| `book_categories` -> `books`                       | `1 : 0..N`  | A category contains many titles; a title belongs to 0 or 1 category.                                   |
| `books` -> `physical_book_copies`                  | `1 : 0..N`  | A title can have zero (digital-only) or many physical copies.                                          |
| `books` -> `digital_book_files`                    | `1 : 0..1`  | A title has zero (physical-only) or at most one downloadable PDF file.                                 |
| `users` (borrower) -> `borrowing_requests`         | `1 : 0..N`  | A borrower submits zero or many physical book requests over time.                                      |
| `books` -> `borrowing_requests`                    | `1 : 0..N`  | A book title can be requested many times across borrowers and dates.                                   |
| `physical_book_copies` -> `borrowing_requests`     | `1 : 0..N`  | A copy can be reserved across different requests over time (at most 1 `approved` at any instant).      |
| `borrowing_requests` -> `borrowing_transactions`   | `1 : 0..1`  | A request produces at most one loan (created only upon physical release).                              |
| `physical_book_copies` -> `borrowing_transactions` | `1 : 0..N`  | A physical copy circulates through many loans over its lifetime (at most 1 `borrowed` at any instant). |
| `users` (borrower) -> `profile_update_requests`    | `1 : 0..N`  | A borrower may submit profile update requests over time (at most 1 `pending` at any instant).          |

---

## 7. Account Registration and Approval Flow

1. **Student Registration (`/register`)**  
   The student enters **Full Name** (`name`), **Student ID** (`student_id`), **Email Address** (`email`), and **Password** (`password`).
    - `CreateNewUser` validates uniqueness of `email` and `student_id`, assigns the `borrower` role (`users.role_id`), and sets `users.account_status = 'pending'`.
2. **Staff Review (Borrowers Management Page)**  
   Authorized staff query `User::borrowers()->withAccountStatus(AccountStatus::Pending)` to see pending registrations alongside approved (`active`) and rejected (`rejected`) accounts.
3. **Approval**  
   Staff set `account_status = 'active'`, `account_reviewed_by = staff.id`, `account_reviewed_at = now()`, `rejection_reason = NULL`. The student can now access the borrower portal.
4. **Rejection**  
   Staff set `account_status = 'rejected'`, `account_reviewed_by = staff.id`, `account_reviewed_at = now()`, and optionally `rejection_reason`. The record stays in `users` for administrative tracking.
5. **Deactivation**  
   Previously active accounts can be set to `account_status = 'inactive'` to revoke access while preserving borrowing history.

---

## 8. Authentication and RBAC Flow

1. **Authentication**  
   Laravel Fortify authenticates credentials against `users.email` and `users.password` (with optional 2FA and WebAuthn passkeys via `passkeys`).
2. **Account Status Gate (`active` middleware -> `EnsureAccountIsActive`)**  
   Blocks any user whose `account_status !== 'active'`, logging them out and returning a status-specific message (`pending`, `rejected`, or `inactive`).
3. **Role-Based Dashboard Redirect & Route Guards (`role:` middleware -> `EnsureUserHasRole`)**  
   After login, the user's single `users.role_id` -> `roles.name` determines their destination and permissions:
    - `borrower` -> Borrower Dashboard, Catalog, My Borrowings, Profile.
    - `librarian` -> Staff Dashboard, Requests, Circulation (Release & Return), Books (view and archive), Physical Copy Inventory, Borrowers.
    - `administrator` -> Staff Dashboard, full User/Account & Borrower Management, Books & Categories Management, Requests, Circulation, library-wide Borrowing History (/admin/history), Borrowing Reports (/admin/reports/borrowing), and Inventory Reports (/admin/reports/inventory).

---

## 9. Book Catalog and Physical/Digital Book Management

### Centralized Master Record

- Every catalog title is stored once in `books` with bibliographic fields (`title`, `author`, `isbn`, `publisher`, `publication_year`, `description`, `cover_image_path`, `category_id`).
- Archiving sets `books.archived_at = now()`, hiding the book from `Book::active()` queries in the student catalog while keeping all copies, digital files, and past loans intact.

### Determining Format & Front-End Actions

Using `Book::active()->withCatalogAvailability()`:

- **Physical Format Available:** `total_copies > 0` (rows exist in `physical_book_copies`).
- **Physical Copy Requestable ("Request Book" button):** `archived_at IS NULL` AND `available_copies > 0` (`physical_book_copies.status = 'available'`). If `available_copies === 0`, the button is disabled/hidden.
- **Digital Format Available ("Download PDF" button):** `archived_at IS NULL` AND `digitalFile !== null` (row exists in `digital_book_files`).
- **Search & Filter:** `Book::search($term)` filters across `title`, `author`, `isbn`, `publisher`, and `category.name`. Format filters use `Book::hasPhysicalFormat()`, `Book::hasDigitalFormat()`, and `Book::availableForRequest()`.

### Books Management (Staff/Admin)

- **Details Tab:** Administrators create/edit `books` metadata, upload cover image (`cover_image_path`), and restore archived titles. Administrators and librarians can archive titles.
- **Physical Copies Tab:** Add/edit/remove `physical_book_copies` with unique `accession_number` and view live `status`.
- **Digital File Tab:** Upload or replace the title's single PDF in `digital_book_files` (stored privately on the `local` disk and served via authenticated download route).

---

## 10. Borrowing Request Workflow

```
[Student clicks "Request Book"]
        │
        ▼
borrowing_requests.status = 'pending'
(physical_book_copy_id = NULL)
        │
        ├──► [Staff Rejects] ──► status = 'rejected', reviewed_by/at, rejection_reason
        │
        ├──► [Student Cancels] ─► status = 'cancelled', cancelled_at
        │
        └──► [Staff Approves] ──► status = 'approved'
                                  physical_book_copy_id = <selected available copy>
                                  physical_book_copies.status = 'reserved'
                                  pickup_deadline = today + 3 days
                                  (Appears in Circulation > Release & "Ready for Pickup")
```

- **Data Integrity:** `BorrowingService::submitRequest()` checks `InventoryService::hasAvailableCopy()` and prevents duplicate open requests (backed by the DB partial unique index on `(user_id, book_id) WHERE status IN ('pending', 'approved')`).
- **Cancellation After Approval:** `BorrowingService::cancelRequest()` sets `status = 'cancelled'` and restores the reserved `physical_book_copies.status` back to `'available'` inside a database transaction.

---

## 11. Book Release and Return Workflow

### A. Release (Circulation > Release Tab)

1. Staff view `BorrowingRequest::readyForPickup()->with(['borrower', 'book', 'copy'])`.
2. Staff verify the borrower's Student ID and confirm (or swap) the physical copy.
3. Inside a database transaction (`BorrowingService::releaseBook()`):
    - Inserts a new row into `borrowing_transactions` (`borrowing_request_id`, `physical_book_copy_id`, `released_by`, `released_at`, `due_at = released_at + 7 days`, `status = 'borrowed'`).
    - Updates `borrowing_requests.status = 'released'`.
    - Updates `physical_book_copies.status = 'borrowed'`.

### B. Return (Circulation > Return Tab)

1. Staff view `BorrowingTransaction::active()->with(['request.borrower', 'copy.book'])`.
2. Staff record the return condition (`good`, `damaged`, or `lost`) and optional `return_remarks`.
3. Inside a database transaction (`BorrowingService::recordReturn()`):
    - Updates `borrowing_transactions`: `received_by`, `returned_at = now()`, `return_condition`, `return_remarks`, `status = 'returned'`.
    - Updates `physical_book_copies.status` using `BookCondition::toCopyStatus()`:
        - `good` -> `available` (immediately returns to borrowable inventory)
        - `damaged` -> `damaged` (excluded from borrowable inventory)
        - `lost` -> `lost` (excluded from borrowable inventory)

---

## 12. Overdue Loan Identification

There is **no separate Overdue page** and **no stale `overdue` column/status** in the database.

- **Rule:** A loan is overdue if and only if:
    ```sql
    status = 'borrowed' AND returned_at IS NULL AND due_at < NOW()
    ```
- **Model Scopes & Helpers:**
    - `BorrowingTransaction::overdue()` -> returns active loans past `due_at`.
    - `BorrowingTransaction::notOverdue()` -> returns active loans where `due_at >= NOW()`.
    - `$transaction->isOverdue()` and `$transaction->daysOverdue()` -> compute exact overdue state and day count in real time.
- **Indexing:** Composite index `borrowing_transactions(status, due_at)` makes both the Circulation > Return tab filter (All / Overdue / On-Time) and Staff Dashboard overdue KPI instant.

---

## 13. Profile Update Request Workflow

1. **Submission (Borrower Profile Page)**  
   A student cannot directly mutate `users.student_id`, `users.name`, or `users.email`. Submitting the profile update form creates a `profile_update_requests` row with `status = 'pending'`, storing only the requested changed fields alongside a snapshot of the current values (`current_student_id`, `current_name`, `current_email`).
2. **Review (Staff Borrowers Page)**  
   Staff view `ProfileUpdateRequest::pending()->with('user')` and compare `current_*` vs. `requested_*`.
3. **Approval**  
   In a single transaction, staff validate uniqueness of any changed `student_id` or `email`, apply `$request->changes()` to `users`, and mark the request `approved` with `reviewed_by` and `reviewed_at`.
4. **Rejection**  
   Staff mark the request `rejected` with `reviewed_by`, `reviewed_at`, and `rejection_reason`; the `users` record remains untouched.

---

## 14. Reporting and Statistics

Every dashboard KPI and Reports page metric is computed directly from the normalized schema without redundant summary tables:

| Metric / Report                       | Source Table(s) & Query Logic                                                                                                                                                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Total Registered Borrowers**        | `User::borrowers()->count()` (with breakdown by `account_status`: `active`, `pending`, `rejected`, `inactive`)                                                                                                                                               |
| **Total Catalog Titles**              | `Book::active()->count()` (and `Book::archived()->count()` for archived)                                                                                                                                                                                     |
| **Physical Book Inventory**           | `PhysicalBookCopy::selectRaw('status, COUNT(*)')->groupBy('status')`                                                                                                                                                                                         |
| **Digital Book Inventory**            | `DigitalBookFile::count()` (or `Book::active()->hasDigitalFormat()->count()`)                                                                                                                                                                                |
| **Pending Borrowing Requests**        | `BorrowingRequest::pending()->count()`                                                                                                                                                                                                                       |
| **Ready for Pickup**                  | `BorrowingRequest::readyForPickup()->count()`                                                                                                                                                                                                                |
| **Currently Borrowed (Active Loans)** | `BorrowingTransaction::active()->count()`                                                                                                                                                                                                                    |
| **Overdue Loans**                     | `BorrowingTransaction::overdue()->count()`                                                                                                                                                                                                                   |
| **Returned Books**                    | `BorrowingTransaction::returned()->count()` (optionally grouped by `return_condition`)                                                                                                                                                                       |
| **Most Borrowed Books**               | `Book::withCount('borrowingTransactions')->orderByDesc('borrowing_transactions_count')`                                                                                                                                                                      |
| **Borrowing Activity in Date Range**  | `BorrowingTransaction::releasedBetween($from, $to)` (and `returned_at BETWEEN $from AND $to`)                                                                                                                                                                |
| **Borrower Dashboard KPIs**           | Scoped to `auth()->id()`: active loans (`$user->borrowingTransactions()->active()`), pending requests (`$user->borrowingRequests()->pending()`), ready for pickup (`$user->borrowingRequests()->readyForPickup()`), upcoming due dates (`orderBy('due_at')`) |
