<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'login', 'logout'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_unique(array_merge(
        // FRONTEND_URL supports comma-separated values, e.g.
        // "https://app.example.com,https://app-staging.example.com"
        array_map('trim', explode(',', (string) env('FRONTEND_URL', ''))),
        [
            'http://localhost:3000',
            'http://localhost:3001',
            'http://127.0.0.1:3000',
            'http://127.0.0.1:3001',
        ]
    )))),

    // Allow Vercel preview deployments. Set FRONTEND_PREVIEW_PATTERN in .env to
    // e.g. "/^https:\\/\\/labs-apps-[a-z0-9-]+\\.vercel\\.app$/" to opt in.
    'allowed_origins_patterns' => array_values(array_filter([
        env('FRONTEND_PREVIEW_PATTERN'),
    ])),

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
