<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deliveries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dental_model_id')
                ->constrained('dental_models')
                ->cascadeOnUpdate()
                ->restrictOnDelete();
            $table->foreignId('kurir_id')
                ->constrained('users')
                ->cascadeOnUpdate()
                ->restrictOnDelete();
            $table->string('nama_penerima')->nullable();
            $table->string('foto_bukti_path')->nullable();
            $table->string('ttd_bukti_path')->nullable();
            $table->timestamp('tanggal_kirim')->useCurrent();
            $table->timestamp('tanggal_terima')->nullable();
            $table->enum('status', ['siap_kirim', 'dalam_perjalanan', 'terkirim', 'gagal'])
                ->default('siap_kirim');
            $table->text('catatan')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('tanggal_kirim');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deliveries');
    }
};
