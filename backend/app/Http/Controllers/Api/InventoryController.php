<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class InventoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Inventory::class);

        $query = Inventory::query()->orderBy('nama_barang');

        if ($search = $request->string('q')->toString()) {
            $query->where('nama_barang', 'like', "%{$search}%");
        }

        return response()->json($query->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', Inventory::class);

        $data = $request->validate([
            'nama_barang' => ['required', 'string', 'max:255'],
            'stok_aktual' => ['required', 'integer', 'min:0'],
            'satuan' => ['nullable', 'string', 'max:50'],
            'keterangan' => ['nullable', 'string'],
        ]);

        return response()->json(Inventory::create($data), 201);
    }

    public function show(Inventory $inventory): JsonResponse
    {
        $this->authorize('view', $inventory);

        return response()->json($inventory);
    }

    public function update(Request $request, Inventory $inventory): JsonResponse
    {
        $this->authorize('update', $inventory);

        $data = $request->validate([
            'nama_barang' => ['sometimes', 'string', 'max:255'],
            'stok_aktual' => ['sometimes', 'integer', 'min:0'],
            'satuan' => ['nullable', 'string', 'max:50'],
            'keterangan' => ['nullable', 'string'],
        ]);

        $inventory->update($data);

        return response()->json($inventory);
    }

    public function destroy(Inventory $inventory): JsonResponse
    {
        $this->authorize('delete', $inventory);

        $inventory->delete();

        return response()->json(null, 204);
    }
}
