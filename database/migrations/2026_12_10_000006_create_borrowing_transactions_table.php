<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Circulation / loan records. A row is created when staff RELEASE an approved
     * request (Circulation > Release tab) and completed when staff process the
     * RETURN (Circulation > Return tab).
     *
     * Borrower and title are NOT duplicated here: they are reached through
     * borrowing_request_id -> borrowing_requests.user_id / book_id.
     *
     * Overdue is DERIVED, never stored:
     *   status = 'borrowed' AND returned_at IS NULL AND due_at < NOW()
     * so it can never become stale; the Circulation page filters on it.
     */
    public function up(): void
    {
        Schema::create('borrowing_transactions', function (Blueprint $table) {
            $table->id();

            // The approved request being fulfilled (1 request -> at most 1 loan)
            $table->foreignId('borrowing_request_id')
                ->unique()
                ->constrained('borrowing_requests')
                ->restrictOnDelete();

            // The exact physical copy handed to the borrower
            $table->foreignId('physical_book_copy_id')
                ->constrained('physical_book_copies')
                ->restrictOnDelete();

            // Release (check-out)
            $table->foreignId('released_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('released_at');
            $table->timestamp('due_at');

            // Return (check-in)
            $table->foreignId('received_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('returned_at')->nullable();

            // Condition recorded on return; drives the copy's new status
            //   good -> copy becomes available, damaged -> damaged, lost -> lost
            $table->enum('return_condition', ['good', 'damaged', 'lost'])->nullable();
            $table->string('return_remarks')->nullable();

            //   borrowed -> book is out with the borrower (overdue when due_at < now)
            //   returned -> loan completed
            $table->enum('status', ['borrowed', 'returned'])->default('borrowed');

            $table->timestamps();

            // Circulation Return tab + overdue filter + reports by date range
            $table->index(['status', 'due_at']);
            $table->index('released_at');
            $table->index('returned_at');
        });

        $driver = DB::getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            // The same physical copy cannot be on two active loans at once
            DB::statement("CREATE UNIQUE INDEX borrowing_transactions_one_active_loan_per_copy_unique
                ON borrowing_transactions (physical_book_copy_id)
                WHERE status = 'borrowed'");
        }

        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE borrowing_transactions ADD CONSTRAINT borrowing_transactions_due_after_release_check
                CHECK (due_at > released_at)');

            DB::statement('ALTER TABLE borrowing_transactions ADD CONSTRAINT borrowing_transactions_return_after_release_check
                CHECK (returned_at IS NULL OR returned_at >= released_at)');

            // status, returned_at and return_condition must agree with each other
            DB::statement("ALTER TABLE borrowing_transactions ADD CONSTRAINT borrowing_transactions_return_state_check
                CHECK (
                    (status = 'borrowed' AND returned_at IS NULL AND return_condition IS NULL)
                    OR (status = 'returned' AND returned_at IS NOT NULL AND return_condition IS NOT NULL)
                )");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('borrowing_transactions');
    }
};
