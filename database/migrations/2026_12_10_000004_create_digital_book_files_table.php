<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Digital format of a catalog title: the single downloadable PDF.
     *
     * UNIQUE(book_id) enforces "a book can have many physical copies but only
     * one associated digital PDF". Replacing the PDF updates this row.
     */
    public function up(): void
    {
        Schema::create('digital_book_files', function (Blueprint $table) {
            $table->id();

            $table->foreignId('book_id')
                ->unique()
                ->constrained('books')
                ->cascadeOnDelete();

            // Original filename shown/used for the download (e.g., clean-code.pdf)
            $table->string('original_name');

            // Private storage path on the `local` disk (served through a
            // controller / signed URL, never exposed publicly)
            $table->string('file_path')->unique();

            $table->string('mime_type', 100)->default('application/pdf');

            // File size in bytes (shown in the Books > Digital File tab)
            $table->unsignedBigInteger('file_size')->nullable();

            // Staff member who uploaded / last replaced the file
            $table->foreignId('uploaded_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('digital_book_files');
    }
};
