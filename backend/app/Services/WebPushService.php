<?php

namespace App\Services;

use App\Jobs\SendPushNotificationsJob;
use App\Models\PushSubscription as PushSubscriptionModel;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

class WebPushService
{
    /**
     * Queue a push fan-out to subscriptions for the given roles. Returns
     * immediately so callers (observers, controllers) don't block on HTTP
     * round-trips to FCM/Mozilla/Apple.
     *
     * @param  array<int, string>  $roles
     * @param  array<string, mixed>  $payload  Shape: {title, body, href}
     */
    public function dispatchToRoles(array $roles, array $payload): void
    {
        SendPushNotificationsJob::dispatch($roles, $payload);
    }

    /**
     * Send a push payload to every subscription belonging to a user with
     * one of the given roles. Failed subscriptions (410 Gone, etc.) are
     * pruned from the database so they stop being attempted.
     *
     * Synchronous — call from a queued job or sparingly when latency is fine.
     *
     * Payload shape consumed by the service worker:
     *   { title, body, href }
     */
    public function sendToRoles(array $roles, array $payload): void
    {
        $userIds = User::whereIn('role', $roles)->pluck('id');
        if ($userIds->isEmpty()) {
            return;
        }

        $subs = PushSubscriptionModel::whereIn('user_id', $userIds)->get();
        if ($subs->isEmpty()) {
            return;
        }

        $this->fanOut($subs, $payload);
    }

    private function fanOut(Collection $subs, array $payload): void
    {
        $public = config('services.vapid.public_key');
        $private = config('services.vapid.private_key');
        $subject = config('services.vapid.subject');

        if (! $public || ! $private || ! $subject) {
            Log::warning('Web push attempted without VAPID config set.');
            return;
        }

        try {
            $webPush = new WebPush([
                'VAPID' => [
                    'subject' => $subject,
                    'publicKey' => $public,
                    'privateKey' => $private,
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('WebPush init failed: ' . $e->getMessage());
            return;
        }

        $json = json_encode($payload);

        foreach ($subs as $sub) {
            try {
                $subscription = Subscription::create([
                    'endpoint' => $sub->endpoint,
                    'publicKey' => $sub->p256dh,
                    'authToken' => $sub->auth,
                ]);
                $webPush->queueNotification($subscription, $json);
            } catch (\Throwable $e) {
                Log::warning("WebPush queue failed for sub {$sub->id}: {$e->getMessage()}");
            }
        }

        foreach ($webPush->flush() as $report) {
            if ($report->isSuccess()) {
                continue;
            }

            $endpoint = $report->getRequest()->getUri()->__toString();
            $code = $report->getResponse()?->getStatusCode();
            // 404 or 410 → subscription is dead, drop it.
            if (in_array($code, [404, 410], true)) {
                PushSubscriptionModel::where('endpoint_hash', PushSubscriptionModel::hashEndpoint($endpoint))
                    ->delete();
            }

            Log::info("WebPush report code={$code} reason={$report->getReason()}");
        }
    }
}
