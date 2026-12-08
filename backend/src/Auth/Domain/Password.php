<?php

namespace Ruta\Auth\Domain;

use Ruta\Shared\Domain\DomainError;

/**
 * Contraseña en claro, solo de paso hacia el hash (nunca se guarda ni se registra).
 *
 * Nueva (alta, restablecer): reglas NIST 800-63B — de 10 a 128 caracteres (puntos de
 * código: una tilde o un emoji cuentan uno), cualquier carácter, sin reglas de
 * composición y sin recortar espacios. Intento (entrar): cualquier texto no vacío;
 * uno más largo que el máximo no puede coincidir y no se llega a hashear.
 */
final class Password
{
    public const MIN = 10;

    public const MAX = 128;

    private function __construct(public readonly string $value) {}

    public static function newFromRaw(mixed $raw): self
    {
        if (! is_string($raw) || $raw === '') {
            throw new DomainError('bad_password', 'Escribe una contraseña de al menos 10 caracteres.');
        }
        if (! mb_check_encoding($raw, 'UTF-8')) {
            throw new DomainError('bad_password', 'La contraseña tiene caracteres no válidos.');
        }
        $length = mb_strlen($raw, 'UTF-8');
        if ($length < self::MIN) {
            throw new DomainError('bad_password', 'Usa al menos 10 caracteres. Una frase corta es fácil de recordar y más segura.');
        }
        if ($length > self::MAX) {
            throw new DomainError('bad_password', 'Usa como mucho 128 caracteres.');
        }

        return new self($raw);
    }

    public static function attemptFromRaw(mixed $raw): self
    {
        if (! is_string($raw) || $raw === '') {
            throw new DomainError('bad_password', 'Escribe tu contraseña.');
        }

        return new self($raw);
    }

    /** Un intento más largo que el máximo nunca fue una contraseña válida. */
    public function canMatch(): bool
    {
        return mb_strlen($this->value, 'UTF-8') <= self::MAX;
    }

    /** @return array<string, string> */
    public function __debugInfo(): array
    {
        return ['value' => '[oculta]'];
    }
}
