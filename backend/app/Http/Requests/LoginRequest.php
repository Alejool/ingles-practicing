<?php

namespace App\Http\Requests;

use Ruta\Auth\Domain\Password;

/** `POST /api/auth/login`: cualquier intento no vacío (las reglas de longitud son para las nuevas). */
final class LoginRequest extends CredentialsRequest
{
    protected function password(mixed $raw): Password
    {
        return Password::attemptFromRaw($raw);
    }
}
