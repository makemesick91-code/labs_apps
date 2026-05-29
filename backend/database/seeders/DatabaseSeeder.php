<?php

namespace Database\Seeders;

use App\Models\Inventory;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $users = [
            ['name' => 'Kepala Lab', 'email' => 'kepala@asiadentallab.test', 'role' => User::ROLE_KEPALA],
            ['name' => 'Staf Lab', 'email' => 'staf@asiadentallab.test', 'role' => User::ROLE_STAF],
            ['name' => 'Kurir Lab', 'email' => 'kurir@asiadentallab.test', 'role' => User::ROLE_KURIR],
        ];

        foreach ($users as $u) {
            User::updateOrCreate(
                ['email' => $u['email']],
                [
                    'name' => $u['name'],
                    'password' => Hash::make('password'),
                    'role' => $u['role'],
                ]
            );
        }

        $items = [
            ['nama_barang' => 'Gypsum Type IV', 'stok_aktual' => 25, 'satuan' => 'kg'],
            ['nama_barang' => 'Wax Sheet', 'stok_aktual' => 40, 'satuan' => 'lembar'],
            ['nama_barang' => 'Acrylic Powder', 'stok_aktual' => 15, 'satuan' => 'kg'],
            ['nama_barang' => 'Articulator', 'stok_aktual' => 4, 'satuan' => 'unit'],
        ];

        foreach ($items as $item) {
            Inventory::updateOrCreate(
                ['nama_barang' => $item['nama_barang']],
                $item
            );
        }
    }
}
