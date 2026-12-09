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
        Schema::create('books', function (Blueprint $table) {
            $table->id('book_id');

            // Foreign key to book_categories.category_id
            // restrictOnDelete() prevents deleting a category that still has books assigned to it
            $table->foreignId('category_id')
                ->constrained('book_categories', 'category_id')
                ->restrictOnDelete();

            // Required bibliographic fields
            $table->string('title');
            $table->string('author');

            // Optional bibliographic fields
            $table->string('publisher')->nullable();
            $table->string('isbn')->nullable();
            $table->integer('publication_year')->nullable();

            // 'text' allows longer multi-paragraph descriptions (unlike 'string' which is 255 chars)
            $table->text('description')->nullable();

            // General book record status ('active' or 'archived')
            $table->string('book_status')->default('active');

            // Laravel default created_at & updated_at timestamps
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('books');
    }
};
