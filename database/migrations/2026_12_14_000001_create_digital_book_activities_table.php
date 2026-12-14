<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Records user interactions (views and downloads) with digital book PDFs.
     */
    public function up(): void
    {
        Schema::create('digital_book_activities', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->foreignId('book_id')
                ->constrained('books')
                ->cascadeOnDelete();

            // Optional link to the specific PDF file accessed; preserved if the PDF is later replaced/removed.
            $table->foreignId('digital_book_file_id')
                ->nullable()
                ->constrained('digital_book_files')
                ->nullOnDelete();

            $table->enum('activity_type', ['view', 'download'])->index();

            $table->timestamp('occurred_at')->useCurrent()->index();

            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 512)->nullable();

            $table->timestamps();

            $table->index(['activity_type', 'occurred_at'], 'digital_activities_type_occurred_idx');
            $table->index(['book_id', 'activity_type', 'occurred_at'], 'digital_activities_book_type_occurred_idx');
            $table->index(['user_id', 'book_id', 'activity_type', 'occurred_at'], 'digital_activities_dedup_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('digital_book_activities');
    }
};
