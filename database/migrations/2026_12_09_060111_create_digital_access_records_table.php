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
        // Logs every time a borrower opens/reads a digital book file (Feature F16)
        Schema::create('digital_access_records', function (Blueprint $table) {
            $table->id('access_id');

            // The borrower who accessed the digital file
            $table->foreignId('borrower_id')
                ->constrained('users', 'user_id')
                ->cascadeOnDelete();

            // The digital book file that was accessed
            $table->foreignId('digital_file_id')
                ->constrained('digital_book_files', 'digital_file_id')
                ->cascadeOnDelete();

            // Date/time the file was accessed
            $table->timestamp('accessed_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('digital_access_records');
    }
};
