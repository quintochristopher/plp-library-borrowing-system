<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Append-only audit trail recording CRUD and non-CRUD activities across the system.
     */
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();

            // Preserve historical audit records even if the actor's user account is deleted.
            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->string('actor_name', 255)->nullable();
            $table->string('actor_email', 255)->nullable();
            $table->string('actor_role', 50)->nullable();

            $table->string('action', 100)->index();
            $table->string('action_category', 30)->index();
            $table->string('module', 50)->index();

            $table->string('subject_type', 100)->nullable();
            $table->string('subject_id', 64)->nullable();
            $table->string('subject_label', 255)->nullable();

            $table->text('description');
            $table->string('status', 20)->default('success')->index();

            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->json('metadata')->nullable();

            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 512)->nullable();

            $table->timestamp('occurred_at')->useCurrent()->index();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['module', 'occurred_at'], 'audit_logs_module_occurred_idx');
            $table->index(['user_id', 'occurred_at'], 'audit_logs_user_occurred_idx');
            $table->index(['action_category', 'occurred_at'], 'audit_logs_category_occurred_idx');
            $table->index(['subject_type', 'subject_id'], 'audit_logs_subject_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
