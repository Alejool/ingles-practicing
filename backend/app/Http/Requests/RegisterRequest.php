<?php

namespace App\Http\Requests;

use Ruta\Auth\Domain\Password;

/** `POST /api/auth/register`: contraseña nueva con las reglas NIST (10–128), antes de hashear nada. */
final class RegisterRequest extends CredentialsRequest
{
    protected function password(mixed $raw): Password
    {
        return Password::newFromRaw($raw);
    }
}
