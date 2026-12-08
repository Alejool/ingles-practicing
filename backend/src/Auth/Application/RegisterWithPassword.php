<?php

namespace Ruta\Auth\Application;

use Ruta\Auth\Infrastructure\AuthRepository;
use Ruta\Auth\Infrastructure\PasswordHasher;
use Ruta\Shared\Domain\DomainError;
use Ruta\Shared\Domain\Hashing;

/**
 * Alta con correo y contraseña: crea la cuenta y abre sesión en el acto (plan C-1,
 * sin verificar el correo en esta entrega). Un correo que ya tiene cuenta no se
 * toca: ni su contraseña ni sus sesiones (AC-7).
 */
final class RegisterWithPassword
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
        // Límite, alta y registro bajo un candado por IP (plan C-16).
        $userId = $this->repo->transaction(function () use ($cmd, $email) {
            $this->repo->lockAttempts('register', $cmd->ipHash);
            if ($this->repo->attemptsForIp('register', $cmd->ipHash, 60) >= $this->settings->maxRegisterPerIpHour) {
                throw TooManyAttempts::error();
            }
            $userId = $this->repo->insertUserWithPassword($email, $this->hasher->make($cmd->password->value));
            $this->repo->recordAttempt('register', Hashing::hashEmail($email, $this->settings->pepper), $cmd->ipHash, $userId !== null);

            return $userId;
        });
        if ($userId === null) {
            throw new DomainError('email_taken', 'Ya hay una cuenta con ese correo. Entra con tu contraseña o pide un enlace por correo.');
        }

        return $this->session->handle($userId, $email, $this->settings->sessionDays, $cmd->userAgent);
    }
}
