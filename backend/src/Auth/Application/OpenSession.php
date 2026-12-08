<?php

namespace Ruta\Auth\Application;

use Ruta\Auth\Infrastructure\AuthRepository;
use Ruta\Shared\Domain\Hashing;

/** Abre una sesión `Bearer` como la del enlace mágico: en la base solo queda el hash. */
final class OpenSession
{
    private const USER_AGENT_MAX = 300;

    public function __construct(private readonly AuthRepository $repo) {}

    public function handle(string $userId, string $email, int $days, ?string $userAgent): PasswordSession
    {
        $token = Hashing::randomToken();
        $this->repo->insertSession($userId, Hashing::sha256Hex($token), $days, mb_substr($userAgent ?? '', 0, self::USER_AGENT_MAX));

        return new PasswordSession($token, $email);
    }
}
