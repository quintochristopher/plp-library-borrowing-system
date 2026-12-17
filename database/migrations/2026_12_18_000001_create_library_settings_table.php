<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('library_settings', function (Blueprint $table): void {
            $table->id();
            $table->unsignedSmallInteger('borrowing_period_days')->default(7);
            $table->timestamps();
        });

        DB::table('library_settings')->insert([
            'id' => 1,
            'borrowing_period_days' => 7,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('library_settings');
    }
};
