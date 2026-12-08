<?php

namespace Ruta\Auth\Application;

/** Límites de la entrada y el alta con contraseña (`ruta.password` en config/ruta.php). */
final class PasswordSettings
{
    public function __construct(
        public readonly int $maxFailsPerEmail,
        public readonly int $maxPerIp,
        public readonly int $windowMinutes,
        public readonly int $maxRegisterPerIpHour,
        public readonly int $sessionDays,
        public readonly string $pepper,
    ) {}

    /** @param array<string, mixed> $config el array `ruta` de config */
    public static function fromConfig(array $config): self
    {
        $p = $config['password'];

        return new self(
            maxFailsPerEmail: (int) $p['max_fails_per_email'],
            maxPerIp: (int) $p['max_per_ip'],
            windowMinutes: (int) $p['window_minutes'],
            maxRegisterPerIpHour: (int) $p['max_register_per_ip_hour'],
            sessionDays: (int) $config['session_days'],
            pepper: (string) $config['ip_pepper'],
        );
    }
}
