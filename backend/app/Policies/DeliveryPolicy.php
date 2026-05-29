<?php

namespace App\Policies;

use App\Models\Delivery;
use App\Models\User;

class DeliveryPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Delivery $delivery): bool
    {
        if (in_array($user->role, [User::ROLE_KEPALA, User::ROLE_STAF], true)) {
            return true;
        }

        return $user->id === $delivery->kurir_id;
    }

    public function create(User $user): bool
    {
        return in_array($user->role, [User::ROLE_KEPALA, User::ROLE_KURIR], true);
    }

    public function update(User $user, Delivery $delivery): bool
    {
        if ($user->role === User::ROLE_KEPALA) {
            return true;
        }

        return $user->role === User::ROLE_KURIR && $user->id === $delivery->kurir_id;
    }

    public function delete(User $user, Delivery $delivery): bool
    {
        return $user->role === User::ROLE_KEPALA;
    }

    public function complete(User $user, Delivery $delivery): bool
    {
        if ($user->role === User::ROLE_KEPALA) {
            return true;
        }

        return $user->role === User::ROLE_KURIR && $user->id === $delivery->kurir_id;
    }
}
