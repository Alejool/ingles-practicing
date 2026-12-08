<?php

namespace Ruta\Profile\Application;

use Ruta\Profile\Domain\StudentProfile;

/** Perfil guardado con su fecha de última edición (ISO, UTC). */
final class SavedProfile
{
    public function __construct(
        public readonly StudentProfile $profile,
        public readonly string $updatedAt,
    ) {}

    /** @return array<string, mixed> forma de la API: los campos del perfil más `updatedAt` */
    public function toArray(): array
    {
        return [...$this->profile->toArray(), 'updatedAt' => $this->updatedAt];
    }
}
