<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dental_models', function (Blueprint $table) {
            $table->id();
            $table->string('kode_pesanan')->unique();
            $table->string('asal_klinik');
            $table->string('nama_dokter');
            $table->text('deskripsi_pekerjaan');
            $table->enum('status', ['masuk', 'proses', 'selesai', 'siap_kirim', 'dikirim', 'terkirim'])
                ->default('masuk');
            $table->foreignId('user_id')
                ->comment('Staf yang mencatat')
                ->constrained('users')
                ->cascadeOnUpdate()
                ->restrictOnDelete();
            $table->timestamp('tanggal_masuk')->useCurrent();
            $table->timestamp('target_selesai')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('asal_klinik');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dental_models');
    }
};
