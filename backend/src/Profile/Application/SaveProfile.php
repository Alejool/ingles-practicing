<?php

namespace Ruta\Profile\Application;

use Ruta\Auth\Domain\SessionUser;
use Ruta\Profile\Domain\StudentProfile;
use Ruta\Profile\Infrastructure\ProfileRepository;

/** Guarda el perfil del usuario de la sesión: el dueño sale siempre de la sesión (AC-14). */
final class SaveProfile
{
    public function __construct(private readonly ProfileRepository $repo) {}

    public function handle(SessionUser $user, StudentProfile $profile): SavedProfile
    {
        return $this->repo->save($user->id, $profile);
    }
}
