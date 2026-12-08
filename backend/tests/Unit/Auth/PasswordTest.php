<?php

namespace Tests\Unit\Auth;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Ruta\Auth\Domain\Password;
use Ruta\Shared\Domain\DomainError;

/** Reglas NIST de una contraseña nueva: 10–128 caracteres, sin reglas de composición. */
final class PasswordTest extends TestCase
{
    public function test_ten_characters_is_enough(): void
    {
        $this->assertSame('abcdefghij', Password::newFromRaw('abcdefghij')->value);
    }

    public function test_any_character_counts_once_and_spaces_are_kept(): void
    {
        // Ocho letras con tilde (2 bytes) + un emoji (4 bytes) + un espacio = 10 caracteres.
        $raw = 'ñáéíóúüç😀 ';
        $this->assertSame($raw, Password::newFromRaw($raw)->value);
        $this->assertSame('  frase con espacios  ', Password::newFromRaw('  frase con espacios  ')->value);
    }

    public function test_128_characters_is_the_maximum(): void
    {
        $this->assertSame(128, mb_strlen(Password::newFromRaw(str_repeat('é', 128))->value));
        $this->assertError('bad_password', 'Usa como mucho 128 caracteres.', fn () => Password::newFromRaw(str_repeat('a', 129)));
    }

    /** @return iterable<string, array{mixed, string}> */
    public static function invalid(): iterable
    {
        yield 'vacía' => ['', 'Escribe una contraseña de al menos 10 caracteres.'];
        yield 'nueve' => ['123456789', 'Usa al menos 10 caracteres. Una frase corta es fácil de recordar y más segura.'];
        yield 'nueve con tildes' => ['ñññññññññ', 'Usa al menos 10 caracteres. Una frase corta es fácil de recordar y más segura.'];
        yield 'no texto' => [12345678901, 'Escribe una contraseña de al menos 10 caracteres.'];
        yield 'null' => [null, 'Escribe una contraseña de al menos 10 caracteres.'];
        yield 'utf-8 roto' => ["\xff\xfe".str_repeat('a', 10), 'La contraseña tiene caracteres no válidos.'];
    }

    #[DataProvider('invalid')]
    public function test_invalid_new_passwords(mixed $raw, string $message): void
    {
        $this->assertError('bad_password', $message, fn () => Password::newFromRaw($raw));
    }

    public function test_attempt_accepts_any_non_empty_text(): void
    {
        $this->assertSame('corta', Password::attemptFromRaw('corta')->value);
        $this->assertError('bad_password', 'Escribe tu contraseña.', fn () => Password::attemptFromRaw(''));
        $this->assertError('bad_password', 'Escribe tu contraseña.', fn () => Password::attemptFromRaw(['x']));
    }

    public function test_attempt_longer_than_the_maximum_cannot_match(): void
    {
        $this->assertFalse(Password::attemptFromRaw(str_repeat('a', 129))->canMatch());
        $this->assertTrue(Password::attemptFromRaw(str_repeat('a', 128))->canMatch());
    }

    public function test_the_value_never_shows_up_when_dumped(): void
    {
        $p = Password::newFromRaw('mi-secreto-largo');
        $this->assertStringNotContainsString('mi-secreto-largo', print_r($p, true));
        ob_start();
        var_dump($p);
        $this->assertStringNotContainsString('mi-secreto-largo', (string) ob_get_clean());
    }

    private function assertError(string $code, string $message, callable $fn): void
    {
        try {
            $fn();
            $this->fail("debía lanzar $code");
        } catch (DomainError $e) {
            $this->assertSame($code, $e->errorCode);
            $this->assertSame($message, $e->getMessage());
        }
    }
}
