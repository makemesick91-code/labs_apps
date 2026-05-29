<?php

namespace App\Models;

use App\Observers\DentalModelObserver;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[ObservedBy([DentalModelObserver::class])]
class DentalModel extends Model
{
    use HasFactory;

    protected $fillable = [
        'kode_pesanan',
        'asal_klinik',
        'nama_dokter',
        'deskripsi_pekerjaan',
        'status',
        'user_id',
        'tanggal_masuk',
        'target_selesai',
    ];

    protected $casts = [
        'tanggal_masuk' => 'datetime',
        'target_selesai' => 'datetime',
    ];

    public function pencatat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function delivery(): HasOne
    {
        return $this->hasOne(Delivery::class);
    }

    public function audits(): HasMany
    {
        return $this->hasMany(DentalModelAudit::class)->latest('created_at');
    }
}
