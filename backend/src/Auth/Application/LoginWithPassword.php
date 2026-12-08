<?php

namespace Ruta\Auth\Application;

use Ruta\Auth\Infrastructure\AuthRepository;
use Ruta\Auth\Infrastructure\PasswordHasher;
use Ruta\Shared\Domain\DomainError;
use Ruta\Shared\Domain\Hashing;

/**
 * Entrada con correo y contraseña. Correo desconocido, cuenta sin contraseña y
 * contraseña equivocada dan el mismo error tras el mismo trabajo (AC-3); el bloqueo
 * solo se dice a quien acierta la contraseña (AC-8). Los límites van antes de
 * verificar nada (AC-6). Entrar con la contraseña no la marca como verificada:
 * solo el buzón lo prueba (plan C-14).
 */
final class LoginWithPassword
{
    public function __construct(
        private readonly AuthRepository $repo,
        private readonly PasswordHasher $hasher,
        private readonly OpenSession $session,
        private readonly PasswordSettings $settings,
    ) {}

    public function handle(CredentialsCommand $cmd): PasswordSession
    {
        $email = $cmd->email->value;
        $emailKey = Hashing::hashEmail($email, $this->settings->pepper);
        $window = $this->settings->windowMinutes;
        // Límites, verificación y registro bajo un candado por IP (plan C-16); el error va
        // fuera de la transacción para no deshacer el intento registrado.
        [$user, $hash, $ok] = $this->repo->transaction(function () use ($cmd, $email, $emailKey, $window) {
            $this->repo->lockAttempts('login', $cmd->ipHash);
            // Fallos por (correo, IP): un extraño que falla desde su IP no deja fuera a la dueña
            // desde la suya. El límite por IP sigue frenando a quien prueba muchos correos.
            if ($this->repo->failedLoginsFor($emailKey, $cmd->ipHash, $window) >= $this->settings->maxFailsPerEmail
                || $this->repo->attemptsForIp('login', $cmd->ipHash, $window) >= $this->settings->maxPerIp) {
                throw TooManyAttempts::error();
            }

            $user = $this->repo->findCredentials($email);
            $hash = $user?->passwordHash;
            $ok = false;
            if ($cmd->password->canMatch()) {
                // Sin hash se verifica contra el de relleno: mismo trabajo, mismo error.
                $matches = $this->hasher->check($cmd->password->value, $hash ?? $this->hasher->dummyHash());
                $ok = $matches && $hash !== null;
            }
            $this->repo->recordAttempt('login', $emailKey, $cmd->ipHash, $ok);

            return [$user, $hash, $ok];
        });
        $plain = $cmd->password->value;

        if (! $ok || $user === null || $hash === null) {
            throw new DomainError('invalid_credentials',
                'Correo o contraseña incorrectos. Si nunca has puesto contraseña, entra con un enlace por correo.');
        }
        if ($user->blocked) {
            throw new DomainError('account_blocked', 'Esta cuenta está bloqueada.');
        }
        if ($this->hasher->needsRehash($hash)) {
            $this->repo->updatePasswordHash($user->id, $this->hasher->make($plain));
        }
        $this->repo->touchUser($user->id);

        return $this->session->handle($user->id, $email, $this->settings->sessionDays, $cmd->userAgent);
    }
}
