<?php

namespace App\Http\Requests;

use App\Http\Support\ClientContext;
use Ruta\Auth\Application\CredentialsCommand;
use Ruta\Auth\Domain\Email;
use Ruta\Auth\Domain\Password;

/**
 * Base de `RegisterRequest` y `LoginRequest`: cuerpo ≤ 4096 caracteres con `email` y
 * `password`. El correo se valida antes que la contraseña. Cualquier otro campo
 * (un `user_id`, por ejemplo) se ignora.
 */
abstract class CredentialsRequest extends ApiRequest
{
    private const MAX_UNITS = 4096;

    abstract protected function password(mixed $raw): Password;

    public function toCommand(): CredentialsCommand
    {
        $body = $this->jsonBody(self::MAX_UNITS);
        $email = Email::fromRaw(self::field($body, 'email'));

        return new CredentialsCommand(
            $email,
            $this->password(self::field($body, 'password')),
            ClientContext::ipHash($this),
            $this->headers->get('User-Agent'),
        );
    }
}
