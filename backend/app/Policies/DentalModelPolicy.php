<?php

namespace App\Policies;

use App\Models\DentalModel;
use App\Models\User;

class DentalModelPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, DentalModel $dentalModel): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return in_array($user->role, [User::ROLE_KEPALA, User::ROLE_STAF], true);
    }

    public function update(User $user, DentalModel $dentalModel): bool
    {
        return in_array($user->role, [User::ROLE_KEPALA, User::ROLE_STAF], true);
    }

    public function delete(User $user, DentalModel $dentalModel): bool
    {
        return in_array($user->role, [User::ROLE_KEPALA, User::ROLE_STAF], true);
    }
}
