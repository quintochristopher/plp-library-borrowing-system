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
        Schema::create('book_returns', function (Blueprint $table) {
            $table->id('return_id');

            // The borrowing transaction being completed
            $table->foreignId('transaction_id')
                ->constrained('borrowing_transactions', 'transaction_id')
                ->restrictOnDelete();

            // The librarian who received and inspected the returned book
            $table->foreignId('received_by')
                ->constrained('users', 'user_id')
                ->restrictOnDelete();

            // Date/time the book was returned
            $table->timestamp('return_date')->useCurrent();

            // Condition recorded upon return ('good', 'damaged', or 'lost' - Business Rule R12);
            $table->string('book_condition');

            // Optional notes from te librarian about the return
            $table->text('remarks')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('book_returns');
    }
};
