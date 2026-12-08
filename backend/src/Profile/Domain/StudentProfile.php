<?php

namespace Ruta\Profile\Domain;

use DateTimeImmutable;
use Ruta\Shared\Domain\DomainError;

/**
 * Perfil que declara el estudiante (cuenta-y-perfil AC-15). Cada error dice qué
 * campo falla (`bad_profile` con `field`) para que el formulario lo marque.
 */
final class StudentProfile
{
    public const GOALS = ['b1_preliminary', 'b2_first', 'ielts', 'work', 'travel', 'studies', 'other'];

    public const LEVELS = ['B1', 'B2', 'C1'];

    private const NAME_MAX = 60;

    private function __construct(
        public readonly string $displayName,
        public readonly string $goal,
        public readonly ?string $examDate,
        public readonly string $targetLevel,
        public readonly int $minutesPerDay,
        public readonly int $daysPerWeek,
    ) {}

    /** Desde el cuerpo JSON; campos de más (un `user_id`, por ejemplo) se ignoran. */
    public static function fromInput(mixed $body): self
    {
        $get = fn (string $k): mixed => $body instanceof \stdClass && property_exists($body, $k) ? $body->{$k} : null;

        return new self(
            self::name($get('displayName')),
            self::oneOf($get('goal'), self::GOALS, 'goal', 'Elige uno de los objetivos de la lista.'),
            self::date($get('examDate')),
            self::oneOf($get('targetLevel'), self::LEVELS, 'targetLevel', 'Elige B1, B2 o C1.'),
            self::int($get('minutesPerDay'), 10, 180, 'minutesPerDay', 'Los minutos al día van de 10 a 180.'),
            self::int($get('daysPerWeek'), 1, 7, 'daysPerWeek', 'Los días por semana van de 1 a 7.'),
        );
    }

    /** Desde una fila ya validada al guardarla. */
    public static function fromStored(string $displayName, string $goal, ?string $examDate, string $targetLevel, int $minutesPerDay, int $daysPerWeek): self
    {
        return new self($displayName, $goal, $examDate, $targetLevel, $minutesPerDay, $daysPerWeek);
    }

    /** @return array{displayName: string, goal: string, examDate: ?string, targetLevel: string, minutesPerDay: int, daysPerWeek: int} */
    public function toArray(): array
    {
        return [
            'displayName' => $this->displayName,
            'goal' => $this->goal,
            'examDate' => $this->examDate,
            'targetLevel' => $this->targetLevel,
            'minutesPerDay' => $this->minutesPerDay,
            'daysPerWeek' => $this->daysPerWeek,
        ];
    }

    private static function fail(string $field, string $message): DomainError
    {
        return new DomainError('bad_profile', $message, ['field' => $field]);
    }

    private static function name(mixed $raw): string
    {
        $name = is_string($raw) ? trim($raw) : '';
        if ($name === '') {
            throw self::fail('displayName', 'Escribe cómo quieres que te llamemos.');
        }
        if (! mb_check_encoding($name, 'UTF-8') || preg_match('/\p{Cc}/u', $name) === 1) {
            throw self::fail('displayName', 'El nombre tiene caracteres no válidos.');
        }
        if (mb_strlen($name, 'UTF-8') > self::NAME_MAX) {
            throw self::fail('displayName', 'El nombre puede tener como mucho 60 caracteres.');
        }

        return $name;
    }

    /** @param list<string> $allowed */
    private static function oneOf(mixed $raw, array $allowed, string $field, string $message): string
    {
        if (! is_string($raw) || ! in_array($raw, $allowed, true)) {
            throw self::fail($field, $message);
        }

        return $raw;
    }

    private static function date(mixed $raw): ?string
    {
        if ($raw === null || $raw === '') {
            return null;
        }
        $message = 'La fecha de examen tiene que ser una fecha real (AAAA-MM-DD).';
        if (! is_string($raw) || preg_match('/^\d{4}-\d{2}-\d{2}$/', $raw) !== 1) {
            throw self::fail('examDate', $message);
        }
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $raw);
        if ($date === false || $date->format('Y-m-d') !== $raw) {
            throw self::fail('examDate', $message);
        }
        $year = (int) substr($raw, 0, 4);
        if ($year < 2000 || $year > 2100) {
            throw self::fail('examDate', 'La fecha de examen tiene que estar entre 2000 y 2100.');
        }

        return $raw;
    }

    private static function int(mixed $raw, int $min, int $max, string $field, string $message): int
    {
        if (! is_int($raw) || $raw < $min || $raw > $max) {
            throw self::fail($field, $message);
        }

        return $raw;
    }
}
