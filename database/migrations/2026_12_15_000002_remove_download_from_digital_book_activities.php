<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Remove PDF download activity records and restrict activity_type to views only.
     */
    public function up(): void
    {
        DB::table('digital_book_activities')
            ->where('activity_type', 'download')
            ->delete();

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE digital_book_activities DROP CONSTRAINT IF EXISTS digital_book_activities_activity_type_check');
            DB::statement("ALTER TABLE digital_book_activities ADD CONSTRAINT digital_book_activities_activity_type_check CHECK (activity_type IN ('view'))");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE digital_book_activities DROP CONSTRAINT IF EXISTS digital_book_activities_activity_type_check');
            DB::statement("ALTER TABLE digital_book_activities ADD CONSTRAINT digital_book_activities_activity_type_check CHECK (activity_type IN ('view', 'download'))");
        }
    }
};
