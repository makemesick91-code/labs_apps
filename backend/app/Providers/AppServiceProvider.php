<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Windows-XAMPP only: the openssl ext can't find its config by
        // default, which makes WebPush::createVapidKeys / EC signing fail.
        // env() reads .env, putenv exposes it to the OpenSSL extension.
        if ($openssl = env('OPENSSL_CONF')) {
            putenv("OPENSSL_CONF={$openssl}");
        }

        // General API rate limit: generous enough to cover dashboard polling
        // (4 endpoints * 4 ticks/min = 16) + UI navigation, but cuts off
        // abusive clients. Keyed by user when authenticated, IP otherwise.
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(240)->by(
                $request->user()?->id ?: $request->ip()
            );
        });

        // Strict throttle on login: 5 attempts per minute per email+IP
        // combo to mitigate credential-stuffing without locking out a
        // legitimate user mistyping their password a couple of times.
        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)
                ->by(strtolower((string) $request->input('email')) . '|' . $request->ip());
        });
    }
}
