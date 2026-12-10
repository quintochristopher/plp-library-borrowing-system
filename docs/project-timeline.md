# PLBS Project Timeline & Deliverables (Dec 10 – Dec 16, 2026)

**Project:** PLP Library Borrowing System (PLBS)  
**Team:** Dauntless Wolves — Christopher Quinto (**Dev A**), Chris Folloso (**Dev B**), Joshua Daliva (**Dev C**)  
**Reference:** [plbs_system_design_document.pdf](../plbs_system_design_document.pdf)  
**Target Milestone:** Progress Presentation & Live System Demo — **Wednesday, December 16, 2026**

---

## Current Baseline (Completed as of Dec 9)

Before starting today's work, the following foundation is already in place on `main`:

- **Setup (Done):** Laravel backend, Inertia.js + React + Tailwind CSS frontend, PostgreSQL + Docker (`compose.yaml`), GitHub repository.
- **Task 1A — Database & Base Backend (Done):**
  - All 11 database migrations & Eloquent models (`users`, `roles`, `user_roles`, `book_categories`, `books`, `digital_book_files`, `physical_book_copies`, `borrowing_requests`, `borrowing_transactions`, `book_returns`, `digital_access_records`).
  - Domain enums (`AccountStatus`, `BookCondition`, `BookStatus`, `BorrowingRequestStatus`, `BorrowingTransactionStatus`, `CopyStatus`, `DigitalAccessStatus`, `RoleName`).
  - Seeders (`RoleSeeder`, `UserSeeder`, `CatalogSeeder`, `BorrowingSeeder`).
  - Base middleware (`EnsureAccountIsActive`, `EnsureUserHasRole`) and services (`BorrowingService`, `InventoryService`).

---

## High-Level Schedule

| Date | Phase | Focus | End-of-Day Milestone |
| :--- | :--- | :--- | :--- |
| **Thu, Dec 10** (Today) | Phase 1 (Finish) → Phase 2 (Start) | Auth/RBAC, layouts, Book Catalog, initial request flow | Users can register/log in by role, browse/search/filter catalog, and submit a borrow request |
| **Fri, Dec 11** | Phase 2 (Core Must-Haves) | Full physical borrowing lifecycle, inventory tracking, digital book upload & PDF reader | All **Must-priority** features work end-to-end |
| *Sat–Sun, Dec 12–13* | *Buffer (Optional)* | *PR reviews, conflict resolution, minor catch-up* | *All Phase 2 PRs cleanly merged to `main`* |
| **Mon, Dec 14** | Phase 2 (Finish) → Phase 3 (Start) | Dashboards, overdue monitoring, reports, profile, realistic demo data | **Feature Freeze** — all 19 screens (P1–P19) working on `main` |
| **Tue, Dec 15** | Phase 3 (Finish & Demo Prep) | Integration testing, bug bash, slides, live demo rehearsal | Demo-ready build + rehearsed presentation |
| **Wed, Dec 16** | **Presentation Day** | **Progress Presentation & Live Demo** | Live walkthrough of Borrower, Librarian, and Admin flows |

---

## Daily Deliverables

### Today — Thursday, December 10
**Goal:** Finish Phase 1 (Base) and deliver a working Catalog + Borrowing Request entry point.

- **Dev A (Christopher Quinto)** — `feature/book-catalog`
  - [ ] **Book Catalog (`P5: /catalog`)** — List digital and physical books with availability badges (`F6`).
  - [ ] **Search & Filtering** — Search by title, author, ISBN, or keyword (`F7`) and filter by category, publication year, and availability/format (`F8`).
  - [ ] **Book Details (`P6: /catalog/{bookId}`)** — Display bibliographic info and real-time physical/digital availability (`F9`).
  - [ ] **Book Category Management** — Admin CRUD for book categories (`F11`).
- **Dev B (Chris Folloso)** — `feature/layout` & `feature/physical-borrowing` (Part 1)
  - [ ] **Borrower & Staff Layouts (`1B`)** — Implement shared top navigation for Borrower (`Dashboard`, `Catalog`, `My Borrowings`, `Profile`) and sidebar layout for Staff (`Dashboard`, `Requests`, `Circulation`, `Overdue`, `Books`, `Borrowers`, `Reports`) per SDD Section 6.2 wireframes.
  - [ ] **Physical Book Borrowing Request (`P7: /catalog/{bookId}/request`)** — Request modal/form with availability check (`R6`) creating `PENDING` requests (`F17`, `R7`).
  - [ ] **My Borrowings – Requests Tab (`P9: /borrowings/requests`)** — Allow borrowers to track pending/approved/rejected requests (`F18`).
- **Dev C (Joshua Daliva)** — `feature/auth`
  - [ ] **Borrower & Staff Login / Logout (`P1: /login`, `P2: /staff/login`)** — Validate credentials, block inactive accounts via `EnsureAccountIsActive`, and redirect by role (`F1`, `R1`).
  - [ ] **User Registration (`P3: /register`)** — Register Student/Borrower accounts with Student ID, full name, unique email (`R3`), and password (`F2`).
  - [ ] **Role-Based Access Control (`F3`, `R2`)** — Enforce `EnsureUserHasRole` middleware across Borrower, Librarian, and Admin route groups.
  - [ ] **Account Management (`P18: /staff/borrowers`)** — Admin interface to view, update, activate, and deactivate accounts (`F4`).

**Dec 10 Check-in Criteria:** A student can register/log in, search and filter the catalog, view a book, and submit a borrowing request; an admin can activate/deactivate accounts.

---

### Friday, December 11
**Goal:** Complete all **Must-priority** features across physical borrowing, inventory management, and digital books.

- **Dev A (Christopher Quinto)** — `feature/book-catalog` (Part 2) & `feature/inventory`
  - [ ] **Book Management (`P17: /staff/books`)** — Librarian Add, Edit, View, and Archive book records (`F10`, `R4`).
  - [ ] **Physical Book Copy Management** — Add/update physical copies with accession numbers (`F24`).
  - [ ] **Automatic Availability Tracking** — Wire `InventoryService` so available copy counts automatically update on release/return and exclude archived/damaged/lost copies (`F25`, `R11`, `R16`).
  - [ ] **Inventory Monitoring** — Filter and inspect available, borrowed, damaged, and archived inventory records (`F27`).
- **Dev B (Chris Folloso)** — `feature/physical-borrowing` (Part 2) & `feature/borrower-dashboard` (Part 1)
  - [ ] **Request Queue (`P14: /staff/requests`)** — Librarian review, approve, or reject pending physical book requests (`F19`, `R8`).
  - [ ] **Circulation Desk – Release (`P15: /staff/circulation`)** — Record physical book release after borrower verification (`F20`, `R9`) and automatically assign borrow date & due date (`F21`, `R10`).
  - [ ] **Circulation Desk – Return (`P15: /staff/circulation`)** — Record returned physical books, update book condition (`Good`, `Damaged`, `Lost`), and mark transactions `COMPLETED` (`F22`, `F26`, `R12`, `R13`).
  - [ ] **My Borrowings – Borrowed & History Tabs (`P10: /borrowings/borrowed`, `P11: /borrowings/history`)** — Show active loans with due dates (`F34`) and completed borrowing history (`F30`, `R15`).
- **Dev C (Joshua Daliva)** — `feature/digital-books`
  - [ ] **Digital Book Upload** — Librarian upload interface for PDF files with format validation, storage, and association to book records (`F12`).
  - [ ] **Digital Book Availability & Access** — Display Available/Unavailable status (`F15`) and serve digital files only to authenticated borrowers (`F13`, `R5`).
  - [ ] **Online PDF Reader** — Embedded web PDF reader (page navigation, zoom in/out, close) accessible from Book Details (`F14`).
  - [ ] **Digital Access Records** — Automatically log borrower ID, digital file ID, and timestamp in `digital_access_records` on read (`F16`).

**Dec 11 Check-in Criteria:** Full end-to-end demo works for both **Physical Borrowing** (Request → Approve → Release → Return + Inventory update) and **Digital Borrowing** (Upload PDF → Read Online → Access logged).

---

### Monday, December 14
**Goal:** Complete dashboards, overdue monitoring, basic reports, profile page, and demo seed data. **Feature Freeze at EOD.**

- **Dev A (Christopher Quinto)** — `chore/finish-a` (Part 1)
  - [ ] **Demo Seed Data** — Update `CatalogSeeder` and `BorrowingSeeder` with realistic PLP demo records (multiple categories, physical & digital books, sample PDFs stored locally, pending requests, active loans, returned history, and at least one overdue loan).
  - [ ] **Catalog & Inventory Verification** — Verify Business Rules `R4`, `R11`, `R16`, fix edge cases, and format PHP code with Laravel Pint.
- **Dev B (Chris Folloso)** — `feature/borrower-dashboard` (Part 2) & `feature/librarian-reports`
  - [ ] **Borrower Dashboard (`P4: /dashboard`)** — Summary cards (currently borrowed, pending requests, ready for pickup), upcoming due date alert, and catalog shortcut (`F28`).
  - [ ] **Request Status Updates / Notifications (`P8: /notifications`)** — Surface approved/rejected request statuses and overdue alerts (`F33`, `F35`).
  - [ ] **Staff Dashboard (`P13: /staff/dashboard`)** — Summary counts (borrowers, catalog titles, pending requests, overdue loans) and quick actions (`F29`).
  - [ ] **Overdue Monitoring (`P16: /staff/overdue`)** — Automatically flag unreturned loans past their due date as `OVERDUE` on both Staff and Borrower views (`F23`, `F35`, `R14`).
  - [ ] **Reports (`P19: /staff/reports`)** — Basic Borrowing Reports (`F31`) and Inventory Reports (`F32`) grouped by status/format.
- **Dev C (Joshua Daliva)** — `chore/finish-c` (Part 1)
  - [ ] **Student Profile (`P12: /profile`)** — Align borrower profile view/edit screen with the PLBS layout (`F5`).
  - [ ] **Digital Access Records View** — Allow Librarians/Admins to view digital book access logs (`F16`).
  - [ ] **Documentation & Deck Draft** — Update `README.md` with setup/run steps and start drafting the Dec 16 presentation slides & demo script.

**Dec 14 Check-in Criteria:** **Feature Freeze.** All planned PRs merged to `main`; all 19 screens (`P1`–`P19`) load cleanly with seeded data.

---

### Tuesday, December 15
**Goal:** Testing, bug bash, polish, and full rehearsal for the December 16 presentation.

- **Morning — Integration Testing & Bug Bash (All Devs: `chore/finish-a`, `chore/finish-b`, `chore/finish-c`)**
  - [ ] Walk through all 16 Business Rules (`R1`–`R16`) across all three roles (Student/Borrower, Librarian, Administrator).
  - [ ] Fix critical/demo-blocking bugs only (no new features).
  - [ ] Verify clean build & code quality:
    - `php artisan migrate:fresh --seed`
    - `php artisan test`
    - `vendor/bin/pint --test`
    - `npm run build`
- **Afternoon — Presentation & Demo Readiness (All Devs)**
  - [ ] Finalize presentation deck (Problem Statement, System Architecture & ERD, Completed Features vs. SDD, Live Demo, Remaining/Future Enhancements).
  - [ ] Lock demo credentials (1 Student, 1 Librarian, 1 Admin) and keep 1 sample PDF ready on the demo machine for live upload.
  - [ ] Run **2 full timed rehearsals** of the live demo.
  - [ ] Capture backup screenshots / short screen recording of the working flows in case of projector/network/Docker hiccups.

**Dec 15 Check-in Criteria:** Stable `main` branch verified, demo environment tested, slides finalized, and live walkthrough rehearsed.

---

## Presentation Day — Wednesday, December 16 (Demo Checklist)

What the team will demonstrate live during the presentation:

1. **Authentication & RBAC (`F1`–`F4`):** Register a student → Admin activates account → Log in as Student, Librarian, and Admin to show role-restricted views.
2. **Catalog & Digital Borrowing (`F6`–`F9`, `F12`–`F16`):** Browse, search, and filter catalog → Librarian uploads a PDF → Student opens and reads it in the Online PDF Reader → Show recorded access log.
3. **Physical Borrowing Lifecycle (`F17`–`F22`, `F24`–`F27`):** Student requests a physical book → Librarian approves in Request Queue → Librarian releases copy at Circulation Desk (due date assigned, available count decreases) → Librarian records return with condition (available count updates, transaction marked completed).
4. **Dashboards, Overdue & Reports (`F23`, `F28`–`F35`):** Show Borrower Dashboard & History, Staff Dashboard, Overdue Books indicator, and Borrowing/Inventory Reports.

---

## Team Coordination Rules (from SDD Section 9.4)

- Always branch from up-to-date `main` (`git checkout main && git pull` → `git checkout -b feature/<task>`).
- No direct pushes to `main`; every task is merged via Pull Request with teammate review.
- Keep edits in `routes/web.php` and navigation menus isolated to your own block to avoid merge conflicts.
- Hold a **10-minute daily standup** at the start and end of Dec 10, 11, 14, and 15 to verify each day's check-in criteria.
