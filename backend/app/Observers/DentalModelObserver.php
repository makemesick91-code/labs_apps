<?php

namespace App\Observers;

use App\Models\DentalModel;
use App\Models\DentalModelAudit;
use App\Models\User;
use App\Services\WebPushService;
use Illuminate\Support\Facades\Auth;

class DentalModelObserver
{
    public function __construct(private readonly WebPushService $push)
    {
    }

    public function created(DentalModel $dentalModel): void
    {
        DentalModelAudit::create([
            'dental_model_id' => $dentalModel->id,
            'user_id' => Auth::id() ?? $dentalModel->user_id,
            'from_status' => null,
            'to_status' => $dentalModel->status,
            'note' => 'Pesanan dicatat',
            'created_at' => now(),
        ]);
    }

    public function updated(DentalModel $dentalModel): void
    {
        if (! $dentalModel->wasChanged('status')) {
            return;
        }

        DentalModelAudit::create([
            'dental_model_id' => $dentalModel->id,
            'user_id' => Auth::id(),
            'from_status' => $dentalModel->getOriginal('status'),
            'to_status' => $dentalModel->status,
            'created_at' => now(),
        ]);

        // Push every kurir when something hits siap_kirim — their pickup queue
        // just grew. Other transitions don't currently push (polling covers
        // active users).
        if ($dentalModel->status === 'siap_kirim') {
            $this->push->dispatchToRoles([User::ROLE_KURIR], [
                'title' => 'Pesanan siap diantar',
                'body' => "{$dentalModel->kode_pesanan} dari {$dentalModel->asal_klinik}",
                'href' => "/dashboard/dental-models/{$dentalModel->id}",
            ]);
        }
    }
}
