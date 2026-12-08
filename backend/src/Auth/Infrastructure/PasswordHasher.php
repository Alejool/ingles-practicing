<?php

namespace Ruta\Auth\Infrastructure;

use Illuminate\Hashing\Argon2IdHasher;

/**
 * Hash de contraseñas con Argon2id (`Hash` de Laravel, parámetros por defecto de PHP:
 * 64 MiB, 4 pasadas, 1 hilo). bcrypt no: corta a 72 bytes (plan C-3).
 */
class PasswordHasher
{
    private readonly Argon2IdHasher $argon;

    private static ?string $dummy = null;

    public function __construct()
    {
        $this->argon = new Argon2IdHasher;
    }

    public function make(#[\SensitiveParameter] string $plain): string
    {
        return $this->argon->make($plain);
    }

    public function check(#[\SensitiveParameter] string $plain, string $hash): bool
    {
        return $hash !== '' && $this->argon->check($plain, $hash);
    }

    public function needsRehash(string $hash): bool
    {
        return $this->argon->needsRehash($hash);
    }

    /**
     * Hash de relleno para los correos sin cuenta o sin contraseña: se verifica igual
     * y la respuesta tarda lo mismo que con una contraseña equivocada (AC-3).
     */
    public function dummyHash(): string
    {
        return self::$dummy ??= $this->argon->make(bin2hex(random_bytes(16)));
    }
}
