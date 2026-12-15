<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Digital book PDF borrowing requests (borrower requests -> admin approves with
     * a viewing duration -> borrower can view the PDF until `expires_at`).
     */
    public function up(): void
    {
        Schema::create('digital_borrowing_requests', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->foreignId('book_id')
                ->constrained('books')
                ->cascadeOnDelete();

            $table->enum('status', ['pending', 'approved', 'rejected', 'cancelled'])
                ->default('pending');

            $table->timestamp('requested_at')->useCurrent();

            $table->foreignId('reviewed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('rejection_reason', 255)->nullable();

            $table->unsignedInteger('access_duration_days')->nullable();
            $table->timestamp('expires_at')->nullable();

            $table->timestamp('cancelled_at')->nullable();

            $table->timestamps();

            $table->index(['status', 'requested_at'], 'digital_borrow_status_requested_idx');
            $table->index(['user_id', 'book_id', 'status'], 'digital_borrow_user_book_status_idx');
            $table->index(['user_id', 'status', 'expires_at'], 'digital_borrow_user_active_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('digital_borrowing_requests');
    }
};
