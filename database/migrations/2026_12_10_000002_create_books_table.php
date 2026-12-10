<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Centralised master catalog: ONE row per book title.
     *
     * Formats are NOT stored here. A title is:
     *   - physical  when it has rows in `physical_book_copies`
     *   - digital   when it has a row in `digital_book_files`
     *   - both      when it has both
     * so a title is never duplicated just because it exists in two formats.
     */
    public function up(): void
    {
        Schema::create('books', function (Blueprint $table) {
            $table->id();

            // Category / genre. Nullable so deleting a category leaves the
            // title "Uncategorized" instead of deleting catalog records.
            $table->foreignId('category_id')
                ->nullable()
                ->constrained('book_categories')
                ->nullOnDelete();

            $table->string('title');
            $table->string('author');

            // ISBN is optional (older/local publications) but unique when present
            $table->string('isbn', 20)->nullable()->unique();

            $table->string('publisher')->nullable();
            $table->unsignedSmallInteger('publication_year')->nullable();
            $table->text('description')->nullable();

            // Path of the uploaded cover image on the `public` disk
            $table->string('cover_image_path')->nullable();

            // Archiving hides a title from the student catalog while keeping all
            // copies, files, and borrowing history intact. NULL = active title.
            $table->timestamp('archived_at')->nullable()->index();

            $table->timestamps();

            // Catalog search / sort helpers
            $table->index('title');
            $table->index('author');
            $table->index('publication_year');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE books ADD CONSTRAINT books_publication_year_check
                CHECK (publication_year IS NULL OR publication_year BETWEEN 1000 AND 9999)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('books');
    }
};
