<?php

namespace App\Http\Requests;

use Ruta\Profile\Domain\StudentProfile;

/**
 * `PUT /api/profile`: cuerpo ≤ 4096 caracteres con los seis campos del perfil.
 * Cualquier identificador de usuario del cuerpo se ignora: el dueño es la sesión.
 */
final class UpdateProfileRequest extends ApiRequest
{
    private const MAX_UNITS = 4096;

    public function toProfile(): StudentProfile
    {
        return StudentProfile::fromInput($this->jsonBody(self::MAX_UNITS));
    }
}
