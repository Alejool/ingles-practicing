<?php

namespace Tests\Feature\Http;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use Ruta\Auth\Infrastructure\PasswordHasher;
use Tests\TestCase;

/**
 * `POST /api/auth/register` y `POST /api/auth/login` (cuenta-y-perfil): orden de
 * comprobaciones del plan, forma de la respuesta y validación en el FormRequest.
 */
final class PasswordEndpointsTest extends TestCase
{
    use DatabaseTransactions;

    private const PASS = 'una frase larga y mía';

    protected function setUp(): void
    {
        parent::setUp();
        config(['ruta.accounts_enabled' => true]);
    }

    /** @param array<string, mixed>|string $body */
    private function send(string $path, array|string $body, array $server = []): TestResponse
    {
        $content = is_string($body) ? $body : json_encode($body, JSON_UNESCAPED_UNICODE);

        return $this->call('POST', $path, server: ['CONTENT_TYPE' => 'application/json', ...$server], content: $content);
    }

    private function assertError(TestResponse $r, int $status, string $code, ?string $message = null): void
    {
        $r->assertStatus($status);
        $this->assertSame($code, $r->json('error.code'));
        if ($message !== null) {
            $this->assertSame($message, $r->json('error.message'));
        }
        $this->assertSame('no-store', $r->headers->get('Cache-Control'));
        $this->assertNotNull($r->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_register_returns_a_session_and_never_the_password(): void
    {
        $r = $this->send('/api/auth/register', ['email' => 'Ana@Example.com', 'password' => self::PASS]);

        $r->assertOk();
        $this->assertSame(['token', 'user'], array_keys($r->json()));
        $this->assertSame(['email' => 'ana@example.com'], $r->json('user'));
        $this->assertMatchesRegularExpression('/^[A-Za-z0-9_-]{43}$/', $r->json('token'));
        $this->assertStringNotContainsString(self::PASS, (string) $r->getContent());

        $session = $this->call('GET', '/api/auth/session', server: ['HTTP_AUTHORIZATION' => 'Bearer '.$r->json('token')]);
        $this->assertSame(['email' => 'ana@example.com'], $session->json('user'));
    }

    public function test_login_returns_a_session(): void
    {
        $this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => self::PASS])->assertOk();

        $r = $this->send('/api/auth/login', ['email' => 'ana@example.com', 'password' => self::PASS]);

        $r->assertOk();
        $this->assertSame(['token', 'user'], array_keys($r->json()));
        $this->assertSame(['email' => 'ana@example.com'], $r->json('user'));
    }

    public function test_wrong_password_and_unknown_email_are_the_same_401(): void
    {
        $this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => self::PASS])->assertOk();

        $wrong = $this->send('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'no es esta']);
        $unknown = $this->send('/api/auth/login', ['email' => 'nadie@example.com', 'password' => self::PASS]);

        $this->assertError($wrong, 401, 'invalid_credentials');
        $this->assertSame($wrong->getContent(), $unknown->getContent());
    }

    public function test_register_rejects_weak_passwords_before_hashing_anything(): void
    {
        $hasher = new class extends PasswordHasher
        {
            public int $made = 0;

            public function make(#[\SensitiveParameter] string $plain): string
            {
                $this->made++;

                return parent::make($plain);
            }
        };
        $this->app->instance(PasswordHasher::class, $hasher);

        $this->assertError($this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => '123456789']),
            422, 'bad_password', 'Usa al menos 10 caracteres. Una frase corta es fácil de recordar y más segura.');
        $this->assertError($this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => str_repeat('a', 129)]),
            422, 'bad_password', 'Usa como mucho 128 caracteres.');
        $this->assertError($this->send('/api/auth/register', ['email' => 'ana@example.com']), 422, 'bad_password');

        $this->assertSame(0, $hasher->made);
        $this->assertNull(DB::selectOne("select id from users where email = 'ana@example.com'"));
        // 64 caracteres (el mínimo que NIST pide admitir como máximo) valen.
        $this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => str_repeat('ñ', 64)])->assertOk();
    }

    public function test_existing_email_is_409_email_taken(): void
    {
        $this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => self::PASS])->assertOk();
        $this->assertError($this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => 'otra contraseña larga']),
            409, 'email_taken');
    }

    public function test_order_of_checks(): void
    {
        foreach (['/api/auth/register', '/api/auth/login'] as $path) {
            $this->assertError($this->call('GET', $path), 405, 'method_not_allowed');
            $this->assertError($this->send($path, '{roto'), 400, 'bad_json');
            $this->assertError($this->send($path, ['email' => 'no-es-correo', 'password' => '']), 422, 'bad_email');
            $this->assertError($this->send($path, ['email' => 'ana@example.com', 'password' => '']), 422, 'bad_password');
            $this->assertError($this->send($path, str_repeat('x', 4097)), 413, 'payload_too_large');

            config(['ruta.accounts_enabled' => false]);
            $this->assertError($this->call('GET', $path), 405, 'method_not_allowed');
            $this->assertError($this->send($path, '{roto'), 404, 'accounts_off');
            config(['ruta.accounts_enabled' => true]);

            $pre = $this->call('OPTIONS', $path);
            $pre->assertStatus(204);
            $this->assertStringContainsString('POST', (string) $pre->headers->get('Access-Control-Allow-Methods'));
        }
    }

    public function test_login_limit_comes_before_the_password_check(): void
    {
        config(['ruta.password.max_fails_per_email' => 2]);
        $this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => self::PASS])->assertOk();
        $this->send('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'mal 1'])->assertStatus(401);
        $this->send('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'mal 2'])->assertStatus(401);

        $this->assertError($this->send('/api/auth/login', ['email' => 'ana@example.com', 'password' => self::PASS]),
            429, 'too_many_attempts', 'Demasiados intentos. Espera unos minutos y vuelve a probar.');
    }

    public function test_the_ip_comes_from_the_socket_not_from_a_spoofed_header(): void
    {
        config(['ruta.trust_proxy' => 0, 'ruta.password.max_per_ip' => 1]);
        $this->send('/api/auth/login', ['email' => 'a@example.com', 'password' => 'x'], ['HTTP_X_FORWARDED_FOR' => '1.1.1.1'])->assertStatus(401);

        $r = $this->send('/api/auth/login', ['email' => 'b@example.com', 'password' => 'x'], ['HTTP_X_FORWARDED_FOR' => '2.2.2.2']);
        $this->assertError($r, 429, 'too_many_attempts');
    }

    public function test_a_user_id_in_the_body_is_ignored(): void
    {
        $other = (string) DB::scalar("insert into users (email) values ('otra@example.com') returning id");
        $r = $this->send('/api/auth/register', ['email' => 'ana@example.com', 'password' => self::PASS, 'user_id' => $other, 'id' => $other]);

        $r->assertOk();
        $this->assertNull(DB::scalar('select password_hash from users where id = ?', [$other]));
    }
}
