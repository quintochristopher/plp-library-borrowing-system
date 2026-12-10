<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Physical book borrowing requests (Request Book button -> Requests page ->
     * Circulation > Release tab).
     *
     * Lifecycle (status):
     *   pending   -> submitted by the borrower, waiting for staff review
     *   approved  -> approved by staff; a specific copy is reserved and the
     *                request appears in Circulation > Release ("Ready for pickup")
     *   rejected  -> declined by staff (rejection_reason is shown to the borrower)
     *   cancelled -> withdrawn by the borrower before release
     *   released  -> the book was handed over; the loan now lives in
     *                `borrowing_transactions` (1 request : 0..1 transaction)
     *
     * Digital PDFs are downloaded directly and never create requests.
     */
    public function up(): void
    {
        Schema::create('borrowing_requests', function (Blueprint $table) {
            $table->id();

            // Borrower who submitted the request. RESTRICT keeps history safe.
            $table->foreignId('user_id')
                ->constrained('users')
                ->restrictOnDelete();

            // Requested catalog title (the borrower picks a title, not a copy)
            $table->foreignId('book_id')
                ->constrained('books')
                ->restrictOnDelete();

            // Copy reserved for this request when it is approved (NULL while
            // pending / when rejected or cancelled before approval)
            $table->foreignId('physical_book_copy_id')
                ->nullable()
                ->constrained('physical_book_copies')
                ->restrictOnDelete();

            $table->enum('status', ['pending', 'approved', 'rejected', 'cancelled', 'released'])
                ->default('pending');

            // When the borrower submitted the request
            $table->timestamp('requested_at')->useCurrent();

            // Staff review (approve / reject)
            $table->foreignId('reviewed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('rejection_reason')->nullable();

            // Last day the borrower may claim an approved request ("Claim by")
            $table->date('pickup_deadline')->nullable();

            // When the borrower cancelled the request
            $table->timestamp('cancelled_at')->nullable();

            $table->timestamps();

            $table->index(['status', 'requested_at']);
            $table->index(['user_id', 'status']);
            $table->index(['book_id', 'status']);
        });

        $driver = DB::getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            // A borrower cannot have two open (pending/approved) requests for the same title
            DB::statement("CREATE UNIQUE INDEX borrowing_requests_one_open_per_book_unique
                ON borrowing_requests (user_id, book_id)
                WHERE status IN ('pending', 'approved')");

            // A physical copy can be reserved for only ONE approved request at a time
            DB::statement("CREATE UNIQUE INDEX borrowing_requests_one_reservation_per_copy_unique
                ON borrowing_requests (physical_book_copy_id)
                WHERE status = 'approved'");
        }

        if ($driver === 'pgsql') {
            // Approved/released requests must have a reserved copy and a reviewer timestamp
            DB::statement("ALTER TABLE borrowing_requests ADD CONSTRAINT borrowing_requests_copy_check
                CHECK (status NOT IN ('approved', 'released') OR physical_book_copy_id IS NOT NULL)");

            DB::statement("ALTER TABLE borrowing_requests ADD CONSTRAINT borrowing_requests_review_check
                CHECK (status NOT IN ('approved', 'rejected', 'released') OR reviewed_at IS NOT NULL)");

            DB::statement("ALTER TABLE borrowing_requests ADD CONSTRAINT borrowing_requests_cancelled_check
                CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL))");

            DB::statement("ALTER TABLE borrowing_requests ADD CONSTRAINT borrowing_requests_reviewed_after_request_check
                CHECK (reviewed_at IS NULL OR reviewed_at >= requested_at)");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('borrowing_requests');
    }
};
