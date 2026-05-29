<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DeliveryController;
use App\Http\Controllers\Api\DentalModelController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\PushSubscriptionController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/register', [AuthController::class, 'register'])
    ->middleware('throttle:login');
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:login');

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::apiResource('inventories', InventoryController::class);
    Route::apiResource('dental-models', DentalModelController::class);
    Route::get('dental-models/{dental_model}/audits', [DentalModelController::class, 'audits']);
    Route::apiResource('deliveries', DeliveryController::class);
    Route::post('deliveries/{delivery}/complete', [DeliveryController::class, 'complete']);

    Route::get('push/public-key', [PushSubscriptionController::class, 'publicKey']);
    Route::post('push/subscriptions', [PushSubscriptionController::class, 'store']);
    Route::delete('push/subscriptions', [PushSubscriptionController::class, 'destroy']);
});
