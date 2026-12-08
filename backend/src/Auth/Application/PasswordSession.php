<?php

namespace Ruta\Auth\Application;

/** Sesión abierta con contraseña: el token (solo viaja en la respuesta) y el correo. */
final class PasswordSession
{
    public function __construct(
        public readonly string $token,
        public readonly string $email,
    ) {}
}
