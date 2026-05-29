<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DentalModel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class DentalModelController extends Controller
{
    private const STATUSES = ['masuk', 'proses', 'selesai', 'siap_kirim', 'dikirim', 'terkirim'];

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', DentalModel::class);

        $query = DentalModel::query()
            ->with('pencatat:id,name,role')
            ->latest('tanggal_masuk');

        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        if ($search = $request->string('q')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('asal_klinik', 'like', "%{$search}%")
                    ->orWhere('nama_dokter', 'like', "%{$search}%")
                    ->orWhere('kode_pesanan', 'like', "%{$search}%");
            });
        }

        return response()->json($query->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', DentalModel::class);

        $data = $request->validate([
            'asal_klinik' => ['required', 'string', 'max:255'],
            'nama_dokter' => ['required', 'string', 'max:255'],
            'deskripsi_pekerjaan' => ['required', 'string'],
            'target_selesai' => ['nullable', 'date'],
        ]);

        $data['user_id'] = $request->user()->id;
        $data['kode_pesanan'] = 'ADL-' . strtoupper(Str::random(8));
        $data['status'] = 'masuk';
        $data['tanggal_masuk'] = now();

        $model = DentalModel::create($data);

        return response()->json($model->load('pencatat:id,name,role'), 201);
    }

    public function show(DentalModel $dentalModel): JsonResponse
    {
        $this->authorize('view', $dentalModel);

        return response()->json(
            $dentalModel->load(['pencatat:id,name,role', 'delivery'])
        );
    }

    public function update(Request $request, DentalModel $dentalModel): JsonResponse
    {
        $this->authorize('update', $dentalModel);

        $data = $request->validate([
            'asal_klinik' => ['sometimes', 'string', 'max:255'],
            'nama_dokter' => ['sometimes', 'string', 'max:255'],
            'deskripsi_pekerjaan' => ['sometimes', 'string'],
            'status' => ['sometimes', Rule::in(self::STATUSES)],
            'target_selesai' => ['nullable', 'date'],
        ]);

        $dentalModel->update($data);

        return response()->json($dentalModel->load('pencatat:id,name,role'));
    }

    public function destroy(DentalModel $dentalModel): JsonResponse
    {
        $this->authorize('delete', $dentalModel);

        $dentalModel->delete();

        return response()->json(null, 204);
    }

    public function audits(DentalModel $dentalModel): JsonResponse
    {
        $this->authorize('view', $dentalModel);

        return response()->json(
            $dentalModel->audits()->with('user:id,name,role')->get()
        );
    }
}
