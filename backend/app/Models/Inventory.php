<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Inventory extends Model
{
    use HasFactory;

    protected $fillable = [
        'nama_barang',
        'stok_aktual',
        'satuan',
        'keterangan',
    ];

    protected $casts = [
        'stok_aktual' => 'integer',
    ];
}
