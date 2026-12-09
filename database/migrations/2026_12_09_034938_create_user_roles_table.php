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
        // Pivot table connecting users and roles (many-to-many relationship)
        Schema::create('user_roles', function (Blueprint $table) {

            $table->id('user_id');

            // Foreign key referencing roles.role_id; deletes links if the role is deleted
            $table->foreignID('role_id')
                ->constrained('roles', 'role_id')
                ->cascadeOnDelete();

            // Composite unique index: prevents assigning the same role twice to the same user
            $table->unique(['user_id', 'role_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_roles');
    }
};
