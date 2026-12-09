<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations (creates the tables).
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            // Auto-incrementing BIGINT primary key named "user_id" (instead of Laravel's default 'id')
            $table->id('user_id');

            // Optional student or employee ID (nullable because not all users may have one)
            $table->string('student_id')->nullable();

            $table->string('full_name');

            // Required and unique email address (Business Rule R3: no duplicate emails)
            $table->string('email')->unique();

            //   Required hashed password (never store plain-text passwords)
            $table->string('password_hash');

            // Account status ('active' or 'inactive'), defaults to 'active'
            $table->string('account_status')->default('active');

            // Laravel's built-in token for "Remember Me" login sessions
            $table->rememberToken();

            // Automatically creates 'created_at' and 'updated_at' timestamp columns
            $table->timestamps();
        });

        // Required by Larvvel because SESSION_DRIVER=database in .env
        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('users');

    }
};
