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
        Schema::create('borrowing_requests', function (Blueprint $table) {
            $table->id('request_id');

            // The student/borrower who submitted the request (references users.user.id)
            $table->foreignId('borrower_id')
                ->constrained('users', 'user_id')
                ->cascadeOnDelete();

            // The requested book (references books.book_id)
            $table->foreignId('book_id')
                ->constrained('books', 'book_id')
                ->cascadeOnDelete();

            // The librarian who approved/rejected it (nullable until reviewed)
            // nullOnDelete() keeps the request record even if the librarian account is removed
            $table->foreignId('reviewed_by')
                ->nullable()
                ->constrained('users', 'user_id')
                ->nullOnDelete();

            // Business Rule R7: every new request starts as 'pending' ('pending', 'approved', 'rejected')
            $table->string('request_status')->default('pending');

            // When the borrower submitted the request
            $table->timestamp('reviewed_at')->nullable();

            // When the borrower submitted the request
            $table->timestamp('request_date')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('borrowing_requests');
    }
};
