<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Users of every role (administrator, librarian, borrower) plus the
     * framework tables Laravel/Fortify need for authentication.
     *
     * Borrower self-registration starts as `pending`; an administrator or
     * librarian approves (`active`) or rejects (`rejected`) the account.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();

            // RBAC: exactly one role per user (decides dashboard redirect)
            $table->foreignId('role_id')
                ->constrained('roles')
                ->restrictOnDelete();

            // Student ID is required for borrowers (validated in the app) and
            // NULL for staff accounts. Unique: no two accounts share a student ID.
            $table->string('student_id', 30)->nullable()->unique();

            // Full name (column kept as `name` for Laravel/Fortify/Inertia compatibility)
            $table->string('name');

            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();

            // Bcrypt/Argon hash (column kept as `password` so Fortify password
            // reset, password update, and login rehashing work out of the box)
            $table->string('password');

            // Fortify two-factor authentication columns
            $table->text('two_factor_secret')->nullable();
            $table->text('two_factor_recovery_codes')->nullable();
            $table->timestamp('two_factor_confirmed_at')->nullable();

            // Account registration / lifecycle status
            //   pending  -> registered, waiting for staff review (cannot use borrower side)
            //   active   -> approved, may log in and borrow
            //   rejected -> registration declined (kept for administrative tracking)
            //   inactive -> previously active account that staff deactivated
            $table->enum('account_status', ['pending', 'active', 'rejected', 'inactive'])
                ->default('pending')
                ->index();

            // Who approved/rejected the registration and when
            $table->foreignId('account_reviewed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('account_reviewed_at')->nullable();

            // Reason shown to the student when the registration is rejected
            $table->string('rejection_reason')->nullable();

            $table->rememberToken();
            $table->timestamps();

            $table->index(['role_id', 'account_status']);
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        // Required because SESSION_DRIVER=database
        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });

        if (DB::getDriverName() === 'pgsql') {
            // A rejection reason is only meaningful for rejected accounts.
            DB::statement("ALTER TABLE users ADD CONSTRAINT users_rejection_reason_check
                CHECK (rejection_reason IS NULL OR account_status = 'rejected')");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
