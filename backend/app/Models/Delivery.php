<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Delivery extends Model
{
    use HasFactory;

    protected $fillable = [
        'dental_model_id',
        'kurir_id',
        'nama_penerima',
        'foto_bukti_path',
        'ttd_bukti_path',
        'tanggal_kirim',
        'tanggal_terima',
        'status',
        'catatan',
    ];

    protected $casts = [
        'tanggal_kirim' => 'datetime',
        'tanggal_terima' => 'datetime',
    ];

    protected $appends = ['foto_bukti_url', 'ttd_bukti_url'];

    protected function fotoBuktiUrl(): Attribute
    {
        return Attribute::get(fn () => $this->foto_bukti_path
            ? Storage::disk('public')->url($this->foto_bukti_path)
            : null);
    }

    protected function ttdBuktiUrl(): Attribute
    {
        return Attribute::get(fn () => $this->ttd_bukti_path
            ? Storage::disk('public')->url($this->ttd_bukti_path)
            : null);
    }

    public function dentalModel(): BelongsTo
    {
        return $this->belongsTo(DentalModel::class);
    }

    public function kurir(): BelongsTo
    {
        return $this->belongsTo(User::class, 'kurir_id');
    }
}
