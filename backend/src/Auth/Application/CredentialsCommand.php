<?php

namespace Ruta\Auth\Application;

use Ruta\Auth\Domain\Email;
use Ruta\Auth\Domain\Password;

/** Correo y contraseña ya validados en el borde, con quién llama. */
final class CredentialsCommand
{
    public function __construct(
        public readonly Email $email,
        public readonly Password $password,
        public readonly string $ipHash,
        public readonly ?string $userAgent,
    ) {}
}
