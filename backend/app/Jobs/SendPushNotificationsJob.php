<?php

namespace App\Jobs;

use App\Services\WebPushService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class SendPushNotificationsJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 2;

    /**
     * @param  array<int, string>  $roles
     * @param  array<string, mixed>  $payload  Shape: {title, body, href}
     */
    public function __construct(
        public readonly array $roles,
        public readonly array $payload,
    ) {
    }

    public function handle(WebPushService $push): void
    {
        $push->sendToRoles($this->roles, $this->payload);
    }
}
