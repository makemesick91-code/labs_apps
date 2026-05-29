<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('push_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->text('endpoint');
            // SHA-256 hash of endpoint to support a unique index without
            // hitting MySQL's 3072-byte InnoDB key length limit on long URLs.
            $table->char('endpoint_hash', 64);
            $table->string('p256dh');
            $table->string('auth');
            $table->timestamps();

            $table->unique(['user_id', 'endpoint_hash'], 'push_subs_user_endpoint_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('push_subscriptions');
    }
};
