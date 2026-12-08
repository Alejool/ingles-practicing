<?php

namespace Tests\Unit\Profile;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Ruta\Profile\Domain\StudentProfile;
use Ruta\Shared\Domain\DomainError;

/** Reglas del perfil declarado (cuenta-y-perfil AC-15). */
final class StudentProfileTest extends TestCase
{
    /** @return array<string, mixed> */
    private static function valid(): array
    {
        return [
            'displayName' => '  Ana García  ',
            'goal' => 'b2_first',
            'examDate' => '2027-06-12',
            'targetLevel' => 'B2',
            'minutesPerDay' => 45,
            'daysPerWeek' => 5,
        ];
    }

    private static function from(array $fields): StudentProfile
    {
        return StudentProfile::fromInput((object) $fields);
    }

    public function test_a_valid_profile_is_normalised(): void
    {
        $p = self::from(self::valid());

        $this->assertSame('Ana García', $p->displayName);
        $this->assertSame('b2_first', $p->goal);
        $this->assertSame('2027-06-12', $p->examDate);
        $this->assertSame('B2', $p->targetLevel);
        $this->assertSame(45, $p->minutesPerDay);
        $this->assertSame(5, $p->daysPerWeek);
    }

    public function test_exam_date_is_optional(): void
    {
        $this->assertNull(self::from([...self::valid(), 'examDate' => null])->examDate);
        $this->assertNull(self::from([...self::valid(), 'examDate' => ''])->examDate);
        $fields = self::valid();
        unset($fields['examDate']);
        $this->assertNull(self::from($fields)->examDate);
    }

    public function test_every_goal_and_level_is_accepted(): void
    {
        foreach (['b1_preliminary', 'b2_first', 'ielts', 'work', 'travel', 'studies', 'other'] as $goal) {
            $this->assertSame($goal, self::from([...self::valid(), 'goal' => $goal])->goal);
        }
        foreach (['B1', 'B2', 'C1'] as $level) {
            $this->assertSame($level, self::from([...self::valid(), 'targetLevel' => $level])->targetLevel);
        }
    }

    public function test_limits_are_inclusive(): void
    {
        $this->assertSame(10, self::from([...self::valid(), 'minutesPerDay' => 10])->minutesPerDay);
        $this->assertSame(180, self::from([...self::valid(), 'minutesPerDay' => 180])->minutesPerDay);
        $this->assertSame(1, self::from([...self::valid(), 'daysPerWeek' => 1])->daysPerWeek);
        $this->assertSame(7, self::from([...self::valid(), 'daysPerWeek' => 7])->daysPerWeek);
        $this->assertSame(60, mb_strlen(self::from([...self::valid(), 'displayName' => str_repeat('ñ', 60)])->displayName));
    }

    /** @return iterable<string, array{string, mixed, string}> */
    public static function invalid(): iterable
    {
        yield 'nombre vacío' => ['displayName', '   ', 'Escribe cómo quieres que te llamemos.'];
        yield 'nombre no texto' => ['displayName', 12, 'Escribe cómo quieres que te llamemos.'];
        yield 'nombre largo' => ['displayName', str_repeat('a', 61), 'El nombre puede tener como mucho 60 caracteres.'];
        yield 'nombre con control' => ['displayName', "Ana\u{0007}", 'El nombre tiene caracteres no válidos.'];
        yield 'objetivo desconocido' => ['goal', 'toefl', 'Elige uno de los objetivos de la lista.'];
        yield 'objetivo ausente' => ['goal', null, 'Elige uno de los objetivos de la lista.'];
        yield 'fecha con formato' => ['examDate', '12/06/2027', 'La fecha de examen tiene que ser una fecha real (AAAA-MM-DD).'];
        yield 'fecha imposible' => ['examDate', '2027-02-30', 'La fecha de examen tiene que ser una fecha real (AAAA-MM-DD).'];
        yield 'fecha no texto' => ['examDate', 20270612, 'La fecha de examen tiene que ser una fecha real (AAAA-MM-DD).'];
        yield 'fecha fuera de rango' => ['examDate', '1999-12-31', 'La fecha de examen tiene que estar entre 2000 y 2100.'];
        yield 'nivel A2' => ['targetLevel', 'A2', 'Elige B1, B2 o C1.'];
        yield 'nivel minúsculas' => ['targetLevel', 'b2', 'Elige B1, B2 o C1.'];
        yield 'minutos pocos' => ['minutesPerDay', 9, 'Los minutos al día van de 10 a 180.'];
        yield 'minutos muchos' => ['minutesPerDay', 181, 'Los minutos al día van de 10 a 180.'];
        yield 'minutos decimales' => ['minutesPerDay', 45.5, 'Los minutos al día van de 10 a 180.'];
        yield 'minutos texto' => ['minutesPerDay', '45', 'Los minutos al día van de 10 a 180.'];
        yield 'días cero' => ['daysPerWeek', 0, 'Los días por semana van de 1 a 7.'];
        yield 'días ocho' => ['daysPerWeek', 8, 'Los días por semana van de 1 a 7.'];
        yield 'días booleano' => ['daysPerWeek', true, 'Los días por semana van de 1 a 7.'];
    }

    #[DataProvider('invalid')]
    public function test_invalid_fields_name_the_field(string $field, mixed $value, string $message): void
    {
        try {
            self::from([...self::valid(), $field => $value]);
            $this->fail('debía lanzar bad_profile');
        } catch (DomainError $e) {
            $this->assertSame('bad_profile', $e->errorCode);
            $this->assertSame($message, $e->getMessage());
            $this->assertSame(['field' => $field], $e->extra);
        }
    }

    public function test_a_body_that_is_not_an_object_is_bad_profile(): void
    {
        try {
            StudentProfile::fromInput([1, 2]);
            $this->fail('debía lanzar bad_profile');
        } catch (DomainError $e) {
            $this->assertSame('bad_profile', $e->errorCode);
            $this->assertSame(['field' => 'displayName'], $e->extra);
        }
    }

    public function test_to_array_is_the_api_shape(): void
    {
        $this->assertSame([
            'displayName' => 'Ana García', 'goal' => 'b2_first', 'examDate' => '2027-06-12',
            'targetLevel' => 'B2', 'minutesPerDay' => 45, 'daysPerWeek' => 5,
        ], self::from(self::valid())->toArray());
    }
}
