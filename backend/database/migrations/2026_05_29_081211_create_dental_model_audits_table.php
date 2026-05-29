<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dental_model_audits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dental_model_id')
                ->constrained('dental_models')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->string('from_status')->nullable();
            $table->string('to_status');
            $table->string('note')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['dental_model_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dental_model_audits');
    }
};
