<?php

namespace Ruta\Auth\Domain;

/** Lo que hace falta de una cuenta para comprobar una contraseña. */
final class Credentials
{
    public function __construct(
        public readonly string $id,
        public readonly ?string $passwordHash,
        public readonly bool $blocked,
    ) {}
}
