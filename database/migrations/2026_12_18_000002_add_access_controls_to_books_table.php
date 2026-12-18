<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add per-college access restrictions and confidential classification to books.
     *
     * - `allowed_colleges`: NULL or empty means open to all colleges; a JSON array of
     *   college codes (e.g. ["ccs"] or ["ccs", "coe"]) restricts student access to those colleges.
     * - `is_confidential`: TRUE marks restricted institutional records hidden from ordinary
     *   borrowers and accessible only to authorized staff.
     */
    public function up(): void
    {
        Schema::table('books', function (Blueprint $table) {
            $table->jsonb('allowed_colleges')->nullable()->after('cover_image_path');
            $table->boolean('is_confidential')->default(false)->index()->after('allowed_colleges');
        });
    }

    public function down(): void
    {
        Schema::table('books', function (Blueprint $table) {
            $table->dropIndex(['is_confidential']);
            $table->dropColumn(['allowed_colleges', 'is_confidential']);
        });
    }
};
