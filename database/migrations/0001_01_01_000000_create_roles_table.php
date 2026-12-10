<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Lookup table for Role-Based Access Control (RBAC).
     *
     * Each user is assigned exactly ONE role through `users.role_id`; the role
     * decides which dashboard the user is redirected to after login and which
     * route groups the `role:` middleware allows.
     *
     * Seeded values: administrator, librarian, borrower.
     */
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->id();

            // Machine name used by the `role:` middleware and RoleName enum
            $table->string('name', 50)->unique();

            // Human-friendly label shown in admin screens (e.g., "Librarian / Staff")
            $table->string('display_name', 100);

            $table->string('description')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('roles');
    }
};
