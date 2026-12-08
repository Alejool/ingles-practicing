<?php

namespace Ruta\Auth\Application;

use Ruta\Shared\Domain\DomainError;

/** El mismo 429 para la entrada y el alta. */
final class TooManyAttempts
{
    public static function error(): DomainError
    {
        return new DomainError('too_many_attempts', 'Demasiados intentos. Espera unos minutos y vuelve a probar.');
    }
}
