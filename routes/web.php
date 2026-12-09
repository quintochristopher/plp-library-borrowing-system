<?php

use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function (\Illuminate\Http\Request $request) {
        $user = $request->user();

        if ($user?->isStaff()) {
            return redirect()->route('staff.dashboard');
        }

        return redirect()->route('student.dashboard');
    })->name('dashboard');

    Route::middleware(['active', 'role:borrower'])->group(function () {
        Route::inertia('student', 'student/dashboard')->name('student.dashboard');
    });

    Route::middleware(['active', 'role:librarian,administrator'])->group(function () {
        Route::inertia('staff', 'staff/dashboard')->name('staff.dashboard');
    });
});

require __DIR__.'/settings.php';
