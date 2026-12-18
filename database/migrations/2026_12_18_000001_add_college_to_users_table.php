<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add academic college and degree program columns to users for per-college catalog filtering.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('college', 20)->nullable()->index()->after('student_id');
            $table->string('program', 50)->nullable()->after('college');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['college']);
            $table->dropColumn(['college', 'program']);
        });
    }
};
