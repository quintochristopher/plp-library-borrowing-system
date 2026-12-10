<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Borrower profile change requests (Profile page -> Borrowers page).
     *
     * Students never edit student_id / name / email directly. They submit the
     * desired values here; staff approve (values are copied to `users`) or
     * reject (with a reason). Only the fields being changed are filled in.
     */
    public function up(): void
    {
        Schema::create('profile_update_requests', function (Blueprint $table) {
            $table->id();

            // Borrower who asked for the change
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            // Requested new values (NULL = keep the current value)
            $table->string('requested_student_id', 30)->nullable();
            $table->string('requested_name')->nullable();
            $table->string('requested_email')->nullable();

            // Values at the time of the request, so staff can compare and the
            // change stays auditable after it is applied
            $table->string('current_student_id', 30)->nullable();
            $table->string('current_name');
            $table->string('current_email');

            // Optional explanation from the student (e.g., "Name misspelled")
            $table->string('reason')->nullable();

            //   pending  -> waiting for staff review
            //   approved -> applied to the user's account
            //   rejected -> declined; account unchanged
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');

            $table->foreignId('reviewed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('rejection_reason')->nullable();

            $table->timestamps();

            $table->index(['status', 'created_at']);
        });

        $driver = DB::getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            // At most one pending profile update request per borrower
            DB::statement("CREATE UNIQUE INDEX profile_update_requests_one_pending_per_user_unique
                ON profile_update_requests (user_id)
                WHERE status = 'pending'");
        }

        if ($driver === 'pgsql') {
            // A request must change at least one field
            DB::statement('ALTER TABLE profile_update_requests ADD CONSTRAINT profile_update_requests_has_change_check
                CHECK (requested_student_id IS NOT NULL OR requested_name IS NOT NULL OR requested_email IS NOT NULL)');

            DB::statement("ALTER TABLE profile_update_requests ADD CONSTRAINT profile_update_requests_review_check
                CHECK (status = 'pending' OR reviewed_at IS NOT NULL)");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('profile_update_requests');
    }
};
