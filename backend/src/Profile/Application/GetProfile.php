<?php

namespace Ruta\Profile\Application;

use Ruta\Auth\Domain\SessionUser;
use Ruta\Profile\Infrastructure\ProfileRepository;

/** El perfil del usuario de la sesión, o null si aún no lo ha completado. */
final class GetProfile
{
    public function __construct(private readonly ProfileRepository $repo) {}

    public function handle(SessionUser $user): ?SavedProfile
    {
        return $this->repo->find($user->id);
    }
}
