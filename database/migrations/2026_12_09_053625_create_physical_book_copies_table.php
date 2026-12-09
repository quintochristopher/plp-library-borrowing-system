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
        Schema::create('physical_book_copies', function (Blueprint $table) {
            $table->id('copy_id');

            // Foreign key to books.book_id
            $table->foreignId('book_id')
                ->constrained('books', 'book_id')
                ->cascadeOnDelete();

            // Unique accession number per physical copy (e.g., 'PLP-0042')
            $table->string('accession_number')->unique();

            // Copy availability status ('available', 'borrowed', 'damaged', or 'lost')
            $table->string('copy_status')->default('available');

            // Physical condition of the copy ('good', 'damaged', or 'lost')
            $table->string('condition')->default('good');

            // Only created_at is defined in the SDD for this table
            $table->timestamp('created_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('physical_book_copies');
    }
};
