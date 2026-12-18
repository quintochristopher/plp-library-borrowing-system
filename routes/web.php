<?php

use App\Http\Controllers\AccountManagementController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\CirculationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DigitalBorrowingController;
use App\Http\Controllers\DigitalUsageAnalyticsController;
use App\Http\Controllers\LibraryReportingController;
use App\Http\Controllers\LibrarySettingController;
use App\Http\Controllers\PhysicalBookCopyController;
use App\Http\Controllers\ProfileUpdateRequestController;
use App\Http\Controllers\StudentDashboardController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware('guest')->group(function () {
    Route::inertia('register/pending', 'auth/pending-approval')->name('register.pending');
});

// ACTIVE USER
Route::middleware(['auth', 'active'])->group(function () {
    Route::get('dashboard', function (Request $request) {
        $user = $request->user();

        if ($user?->isStaff()) {
            return redirect()->route('staff.dashboard');
        }

        return redirect()->route('student.dashboard');
    })->name('dashboard');

    // STUDENT DASHBOARD
    Route::middleware('role:borrower')->group(function () {
        Route::get('student', StudentDashboardController::class)->name('student.dashboard');
        Route::get('borrower/notifications', [StudentDashboardController::class, 'notifications'])
            ->name('borrower.notifications.index');
        Route::get('borrower/notifications/history', [StudentDashboardController::class, 'notificationHistory'])
            ->name('borrower.notifications.history');
    });

    // LIBRARIAN & ADMINISTRATOR DASHBOARD
    Route::middleware('role:librarian,administrator')->group(function () {
        Route::get('staff', DashboardController::class)->name('staff.dashboard');
        Route::get('staff/digital-borrowing', [DigitalUsageAnalyticsController::class, 'index'])
            ->middleware('can:view-digital-usage-analytics')
            ->name('staff.digital-borrowing');
        Route::get('staff/digital-borrowing/report', [DigitalUsageAnalyticsController::class, 'exportPdf'])
            ->middleware('can:view-digital-usage-analytics')
            ->name('staff.digital-borrowing.report');
        Route::post('staff/digital-borrowing/requests/{digitalBorrowingRequest}/approve', [DigitalBorrowingController::class, 'approve'])
            ->middleware('can:review-digital-borrowing-requests')
            ->name('staff.digital-borrowing.requests.approve');
        Route::post('staff/digital-borrowing/requests/{digitalBorrowingRequest}/reject', [DigitalBorrowingController::class, 'reject'])
            ->middleware('can:review-digital-borrowing-requests')
            ->name('staff.digital-borrowing.requests.reject');
    });

    // BORROWING OPERATIONS
    Route::get('borrower/history', [LibraryReportingController::class, 'personalHistory'])
        ->middleware('can:view-own-borrowing-history')->name('borrower.history.index');
    Route::get('admin/history', [LibraryReportingController::class, 'libraryHistory'])
        ->middleware('can:view-library-borrowing-history')->name('admin.history.index');
    Route::prefix('admin/reports')->name('admin.reports.')->middleware('can:view-library-reports')->group(function () {
        Route::get('borrowing', [LibraryReportingController::class, 'borrowingReport'])->name('borrowing');
        Route::get('borrowing/pdf', [LibraryReportingController::class, 'borrowingReportPdf'])->name('borrowing.pdf');
        Route::get('inventory', [LibraryReportingController::class, 'inventoryReport'])->name('inventory');
        Route::get('inventory/pdf', [LibraryReportingController::class, 'inventoryReportPdf'])->name('inventory.pdf');
    });

    // ADMINISTRATOR AUDIT TRAIL
    Route::get('admin/audit-trail', [AuditLogController::class, 'index'])
        ->middleware(['role:administrator', 'can:view-audit-logs'])
        ->name('admin.audit-trail.index');
    Route::get('admin/audit-trail/report', [AuditLogController::class, 'exportPdf'])
        ->middleware(['role:administrator', 'can:view-audit-logs'])
        ->name('admin.audit-trail.report');

    Route::prefix('admin/settings')->name('admin.settings.')->middleware('role:administrator')->group(function () {
        Route::get('borrowing', [LibrarySettingController::class, 'edit'])->name('borrowing.edit');
        Route::patch('borrowing', [LibrarySettingController::class, 'update'])->name('borrowing.update');
    });

    // ADMINISTRATOR ACCOUNTS MANAGEMENT
    Route::prefix('admin/accounts')->name('admin.accounts.')->middleware('role:administrator')->group(function () {
        Route::get('/', [AccountManagementController::class, 'index'])->name('index');
        Route::get('requests', [ProfileUpdateRequestController::class, 'index'])->name('requests.index');
        Route::patch('requests/{profileRequest}/review', [ProfileUpdateRequestController::class, 'review'])
            ->name('requests.review');
        Route::get('{account}', [AccountManagementController::class, 'show'])->name('show');
        Route::get('{account}/edit', [AccountManagementController::class, 'edit'])->name('edit');
        Route::put('{account}', [AccountManagementController::class, 'update'])->name('update');
        Route::patch('{account}/status', [AccountManagementController::class, 'updateStatus'])->name('status');
    });

    // LIBRARIAN ACCOUNTS MANAGEMENT
    Route::prefix('librarian/borrowers')->name('librarian.borrowers.')->middleware('role:librarian')->group(function () {
        Route::get('/', [AccountManagementController::class, 'index'])->name('index');
        Route::get('{account}', [AccountManagementController::class, 'show'])->name('show');
        Route::patch('{account}/status', [AccountManagementController::class, 'updateStatus'])->name('status');
    });

    // PUBLIC CATALOG
    Route::get('books', [CatalogController::class, 'index'])->name('books.index');
    Route::get('books/{book}', [CatalogController::class, 'show'])->name('books.show');
    Route::get('books/{book}/preview', [CatalogController::class, 'preview'])->name('books.preview');
    Route::post('books/{book}/borrow-requests', [CirculationController::class, 'submit'])
        ->middleware('can:request-physical-borrowing')->name('books.requests.store');
    Route::post('books/{book}/digital-borrow-requests', [DigitalBorrowingController::class, 'submit'])
        ->middleware('can:request-digital-borrowing')->name('books.digital-requests.store');

    Route::prefix('borrower/requests')->name('borrower.requests.')->middleware('can:view-borrowing-requests')->group(function () {
        Route::get('/', [CirculationController::class, 'borrowerRequests'])->name('index');
        Route::patch('{borrowingRequest}/cancel', [CirculationController::class, 'cancel'])->name('cancel');
    });

    Route::patch('borrower/digital-requests/{digitalBorrowingRequest}/cancel', [DigitalBorrowingController::class, 'cancel'])
        ->middleware('can:request-digital-borrowing')->name('borrower.digital-requests.cancel');

    // LIBRARIAN OPERATIONS
    Route::prefix('librarian')->name('librarian.')->middleware('can:manage-borrowing')->group(function () {
        Route::get('requests', [CirculationController::class, 'staffRequests'])->name('requests.index');
        Route::post('requests/{borrowingRequest}/approve', [CirculationController::class, 'approve'])->name('requests.approve');
        Route::post('requests/{borrowingRequest}/reject', [CirculationController::class, 'reject'])->name('requests.reject');
        Route::post('requests/{borrowingRequest}/release', [CirculationController::class, 'release'])->name('requests.release');
        Route::get('circulation', [CirculationController::class, 'circulation'])->name('circulation.index');
        Route::post('transactions/{transaction}/return', [CirculationController::class, 'recordReturn'])->name('transactions.return');
        Route::redirect('overdue', '/librarian/circulation?tab=return&timing=overdue')->name('overdue.index');
    });

    // LIBRARIAN BOOKS MANAGEMENT
    Route::prefix('librarian/books')->name('librarian.books.')->middleware('can:manage-books')->group(function () {
        Route::get('/', [CatalogController::class, 'manage'])->name('index');
        Route::get('create', [CatalogController::class, 'create'])->middleware('can:write-books')->name('create');
        Route::post('/', [CatalogController::class, 'store'])->middleware('can:write-books')->name('store');
        Route::get('{book}/edit', [CatalogController::class, 'edit'])->middleware('can:write-books')->name('edit');
        Route::put('{book}', [CatalogController::class, 'update'])->middleware('can:write-books')->name('update');
        Route::delete('{book}', [CatalogController::class, 'archive'])->middleware('can:archive-books')->name('archive');
        Route::patch('{book}/restore', [CatalogController::class, 'restore'])
            ->middleware('role:administrator')->name('restore');
        Route::delete('{book}/permanent', [CatalogController::class, 'destroy'])
            ->middleware('role:administrator')->name('destroy');
    });

    // LIBRARIAN INVENTORY MANAGEMENT
    Route::prefix('librarian')->name('librarian.')->middleware('can:manage-inventory')->scopeBindings()->group(function () {
        Route::get('inventory', [PhysicalBookCopyController::class, 'inventory'])->name('inventory.index');
        Route::get('books/{book}/copies', [PhysicalBookCopyController::class, 'copies'])->name('books.copies.index');
        Route::post('books/{book}/copies', [PhysicalBookCopyController::class, 'storeCopy'])->name('books.copies.store');
        Route::patch('books/{book}/copies/{physicalCopy}', [PhysicalBookCopyController::class, 'updateCopy'])->name('books.copies.update');
    });

    // CATEGORIES MANAGEMENT
    Route::prefix('admin/categories')->name('admin.categories.')->middleware('can:manage-categories')->group(function () {
        Route::get('/', [CatalogController::class, 'categories'])->name('index');
        Route::post('/', [CatalogController::class, 'storeCategory'])->name('store');
        Route::put('{category}', [CatalogController::class, 'updateCategory'])->name('update');
    });
});

require __DIR__.'/settings.php';
