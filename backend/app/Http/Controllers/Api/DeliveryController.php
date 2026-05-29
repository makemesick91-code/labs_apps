<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\DentalModel;
use App\Models\User;
use App\Services\WebPushService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class DeliveryController extends Controller
{
    private const STATUSES = ['siap_kirim', 'dalam_perjalanan', 'terkirim', 'gagal'];

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Delivery::class);

        $query = Delivery::query()
            ->with(['dentalModel:id,kode_pesanan,asal_klinik,nama_dokter,status', 'kurir:id,name'])
            ->latest('tanggal_kirim');

        if ($request->user()->role === \App\Models\User::ROLE_KURIR) {
            $query->where('kurir_id', $request->user()->id);
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        if ($request->boolean('mine')) {
            $query->where('kurir_id', $request->user()->id);
        }

        if ($search = $request->string('q')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('nama_penerima', 'like', "%{$search}%")
                    ->orWhere('catatan', 'like', "%{$search}%")
                    ->orWhereHas('dentalModel', function ($dm) use ($search) {
                        $dm->where('kode_pesanan', 'like', "%{$search}%")
                            ->orWhere('asal_klinik', 'like', "%{$search}%")
                            ->orWhere('nama_dokter', 'like', "%{$search}%");
                    });
            });
        }

        return response()->json($query->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', Delivery::class);

        $data = $request->validate([
            'dental_model_id' => ['required', 'integer', 'exists:dental_models,id'],
            'kurir_id' => ['nullable', 'integer', 'exists:users,id'],
            'catatan' => ['nullable', 'string'],
        ]);

        $model = DentalModel::findOrFail($data['dental_model_id']);

        if (! in_array($model->status, ['siap_kirim', 'dikirim'], true)) {
            throw ValidationException::withMessages([
                'dental_model_id' => ['Pesanan belum siap dikirim.'],
            ]);
        }

        if (Delivery::where('dental_model_id', $model->id)->exists()) {
            throw ValidationException::withMessages([
                'dental_model_id' => ['Pesanan ini sudah memiliki pengiriman.'],
            ]);
        }

        $delivery = DB::transaction(function () use ($model, $data, $request) {
            $delivery = Delivery::create([
                'dental_model_id' => $model->id,
                'kurir_id' => $data['kurir_id'] ?? $request->user()->id,
                'status' => 'dalam_perjalanan',
                'tanggal_kirim' => now(),
                'catatan' => $data['catatan'] ?? null,
            ]);

            $model->update(['status' => 'dikirim']);

            return $delivery;
        });

        return response()->json(
            $delivery->load(['dentalModel:id,kode_pesanan,asal_klinik,nama_dokter,status', 'kurir:id,name']),
            201
        );
    }

    public function show(Delivery $delivery): JsonResponse
    {
        $this->authorize('view', $delivery);

        return response()->json(
            $delivery->load(['dentalModel:id,kode_pesanan,asal_klinik,nama_dokter,status,deskripsi_pekerjaan', 'kurir:id,name'])
        );
    }

    public function update(Request $request, Delivery $delivery): JsonResponse
    {
        $this->authorize('update', $delivery);

        $data = $request->validate([
            'status' => ['sometimes', Rule::in(self::STATUSES)],
            'catatan' => ['nullable', 'string'],
        ]);

        $delivery->update($data);

        return response()->json($delivery->load(['dentalModel:id,kode_pesanan,asal_klinik,nama_dokter,status', 'kurir:id,name']));
    }

    public function destroy(Delivery $delivery): JsonResponse
    {
        $this->authorize('delete', $delivery);

        $delivery->delete();

        return response()->json(null, 204);
    }

    /**
     * Finalize a delivery: store foto + ttd + nama_penerima, mark terkirim.
     * Expects multipart/form-data: nama_penerima, foto_bukti file,
     * ttd_bukti file, optional catatan.
     */
    public function complete(Request $request, Delivery $delivery, WebPushService $push): JsonResponse
    {
        $this->authorize('complete', $delivery);

        $data = $request->validate([
            'nama_penerima' => ['required', 'string', 'max:255'],
            'foto_bukti' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'ttd_bukti' => ['required', 'file', 'image', 'mimes:png', 'max:1024'],
            'catatan' => ['nullable', 'string'],
        ]);

        $fotoPath = $request->file('foto_bukti')
            ->store("deliveries/{$delivery->id}", 'public');
        $ttdPath = $request->file('ttd_bukti')
            ->store("deliveries/{$delivery->id}", 'public');

        DB::transaction(function () use ($delivery, $data, $fotoPath, $ttdPath) {
            $delivery->update([
                'nama_penerima' => $data['nama_penerima'],
                'foto_bukti_path' => $fotoPath,
                'ttd_bukti_path' => $ttdPath,
                'tanggal_terima' => now(),
                'status' => 'terkirim',
                'catatan' => $data['catatan'] ?? $delivery->catatan,
            ]);

            $delivery->dentalModel()->update(['status' => 'terkirim']);
        });

        $fresh = $delivery->fresh()
            ->load(['dentalModel:id,kode_pesanan,asal_klinik,nama_dokter,status', 'kurir:id,name']);

        // Queue push to kepala + staf so the request returns immediately;
        // the queue worker handles the FCM/Mozilla round-trips out-of-band.
        $push->dispatchToRoles([User::ROLE_KEPALA, User::ROLE_STAF], [
            'title' => 'Pengiriman selesai',
            'body' => "{$fresh->dentalModel->kode_pesanan} diterima oleh {$fresh->nama_penerima}",
            'href' => "/dashboard/deliveries/{$fresh->id}",
        ]);

        return response()->json($fresh);
    }
}
