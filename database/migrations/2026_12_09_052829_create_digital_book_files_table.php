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
        Schema::create('digital_book_files', function (Blueprint $table) {
            $table->id('digital_file_id');

            // Foreign key to books.book_id; removes file records if the parent book is deleted
            $table->foreignId('book_id')
                ->constrained('books', 'book_id')
                ->cascadeOnDelete();

            // Original or assigned filename (e.g., 'intro-to-psych.pdf')
            $table->string('file_name');

            // Storage path on disk (e.g. 'digital-books/intro-to-psych.pdf)
            $table->string('file_path');

            // File format (e.g., 'PDF' or 'EPUB')
            $table->string('file_format')->default('PDF');

            // Access availability ('available' or 'restricted')
            $table->string('access_status')->default('available');

            // Timestamp when the file was uploaded; defaults to current time
            $table->timestamp('uploaded_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('digital_book_files');
    }
};
