<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('borrowing_transactions', function (Blueprint $table) {
            $table->id('transaction_id');

            // The approved request that triggered this transaction
            // restrictOnDelete() protects historical transaction recorrds (Business Rule R15)
            $table->foreignId('request_id')
                ->constrained('borrowing_requests', 'request_id')
                ->restrictOnDelete();

            // The borrower who received the physical copy
            $table->foreignId('borrower_id')
                ->constrained('users', 'user_id')
                ->restrictOnDelete();

            // The specific physical copy that was released
            $table->foreignId('copy_id')
                ->constrained('physical_book_copies', 'copy_id')
                ->restrictOnDelete();

            // Date/time the book was released to the borrower
            $table->timestamp('borrow_date')->useCurrent();

            // Expected return date assigned upon release (Business Rule R10)
            $table->timestamp('due_date');

            // Transaction status('borrowed', 'returned', or 'overdue')
            $table->string('transaction_status')->default('borrowed');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('borrowing_transactions');
    }
};
