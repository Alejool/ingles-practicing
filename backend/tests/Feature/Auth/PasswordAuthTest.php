<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Ruta\Auth\Application\CredentialsCommand;
use Ruta\Auth\Application\LoginWithPassword;
use Ruta\Auth\Application\RegisterWithPassword;
use Ruta\Auth\Application\ResolveSession;
use Ruta\Auth\Application\VerifyLoginLink;
use Ruta\Auth\Domain\Email;
use Ruta\Auth\Domain\Password;
use Ruta\Auth\Infrastructure\PasswordHasher;
use Ruta\Shared\Domain\DomainError;
use Ruta\Shared\Domain\Hashing;
use Tests\TestCase;

/**
 * Alta y entrada con contraseña contra Postgres (`ruta_test`), cada test en una
 * transacción que se deshace (cuenta-y-perfil AC-1 a AC-8).
 */
final class PasswordAuthTest extends TestCase
{
    use DatabaseTransactions;

    private const PASS = 'una frase larga y mía';

    private const INVALID = 'Correo o contraseña incorrectos. Si nunca has puesto contraseña, entra con un enlace por correo.';

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'ruta.session_days' => 60,
            'ruta.password.max_fails_per_email' => 5,
            'ruta.password.max_per_ip' => 30,
            'ruta.password.window_minutes' => 15,
            'ruta.password.max_register_per_ip_hour' => 10,
        ]);
    }

    private function cmd(string $email, string $password, string $ip = 'ip-a', bool $new = false): CredentialsCommand
    {
        return new CredentialsCommand(
            Email::fromRaw($email),
            $new ? Password::newFromRaw($password) : Password::attemptFromRaw($password),
            $ip,
            'phpunit',
        );
    }

    private function register(string $email, string $password = self::PASS, string $ip = 'ip-a'): string
    {
        return app(RegisterWithPassword::class)->handle($this->cmd($email, $password, $ip, new: true))->token;
    }

    private function login(string $email, string $password = self::PASS, string $ip = 'ip-a'): string
    {
        return app(LoginWithPassword::class)->handle($this->cmd($email, $password, $ip))->token;
    }

    private function assertDomainError(string $code, callable $fn, ?string $message = null): void
    {
        try {
            $fn();
            $this->fail("debía lanzar $code");
        } catch (DomainError $e) {
            $this->assertSame($code, $e->errorCode);
            if ($message !== null) {
                $this->assertSame($message, $e->getMessage());
            }
        }
    }

    private function userRow(string $email): ?object
    {
        return DB::selectOne('select id, password_hash, password_verified_at, blocked from users where email = ?', [$email]);
    }

    private function sessionsOf(string $userId): int
    {
        return (int) DB::scalar('select count(*) from sessions where user_id = ?', [$userId]);
    }

    /* ───────── Alta ───────── */

    public function test_register_creates_the_user_with_an_argon2id_hash_and_a_session(): void
    {
        $token = $this->register('Ana@Example.com');

        $row = $this->userRow('ana@example.com');
        $this->assertNotNull($row);
        $this->assertStringStartsWith('$argon2id$', $row->password_hash);
        $this->assertStringNotContainsString(self::PASS, $row->password_hash);
        $this->assertMatchesRegularExpression('/^[A-Za-z0-9_-]{43}$/', $token);
        $this->assertSame('ana@example.com', app(ResolveSession::class)->handle($token)?->email);
        $this->assertSame(1, (int) DB::scalar(
            "select count(*) from sessions where token_hash = ? and expires_at > now() + interval '59 days'",
            [Hashing::sha256Hex($token)]));
    }

    public function test_register_with_an_existing_email_changes_nothing(): void
    {
        $this->register('ana@example.com');
        $before = $this->userRow('ana@example.com');
        DB::insert("insert into users (email) values ('enlace@example.com')");

        $this->assertDomainError('email_taken', fn () => $this->register('ana@example.com', 'otra contraseña distinta'),
            'Ya hay una cuenta con ese correo. Entra con tu contraseña o pide un enlace por correo.');
        $this->assertDomainError('email_taken', fn () => $this->register('enlace@example.com', 'otra contraseña distinta'));

        $this->assertEquals($before, $this->userRow('ana@example.com'));
        $this->assertNull($this->userRow('enlace@example.com')->password_hash);
        $this->assertSame(1, $this->sessionsOf($before->id));
        $this->assertSame(0, $this->sessionsOf($this->userRow('enlace@example.com')->id));
    }

    public function test_register_is_limited_per_ip_per_hour(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->register("u$i@example.com", ip: 'ip-reg');
        }
        $this->assertDomainError('too_many_attempts', fn () => $this->register('u10@example.com', ip: 'ip-reg'),
            'Demasiados intentos. Espera unos minutos y vuelve a probar.');
        $this->assertNull($this->userRow('u10@example.com'));
        $this->register('u10@example.com', ip: 'otra-ip');
        $this->assertNotNull($this->userRow('u10@example.com'));
    }

    /* ───────── Entrada ───────── */

    public function test_login_with_the_right_password_opens_a_session(): void
    {
        $this->register('ana@example.com');
        $token = $this->login(' ANA@example.com ');

        $this->assertSame('ana@example.com', app(ResolveSession::class)->handle($token)?->email);
        $this->assertSame(2, $this->sessionsOf($this->userRow('ana@example.com')->id));
    }

    public function test_unknown_email_wrong_password_and_no_password_fail_the_same_way(): void
    {
        $this->register('ana@example.com');
        DB::insert("insert into users (email) values ('enlace@example.com')");

        foreach ([['nadie@example.com', self::PASS], ['ana@example.com', 'no es esta'], ['enlace@example.com', self::PASS]] as [$email, $pass]) {
            $this->assertDomainError('invalid_credentials', fn () => $this->login($email, $pass), self::INVALID);
        }
        $this->assertSame(1, $this->sessionsOf($this->userRow('ana@example.com')->id));
        $this->assertSame(0, $this->sessionsOf($this->userRow('enlace@example.com')->id));
    }

    public function test_without_a_stored_hash_a_dummy_hash_is_still_checked(): void
    {
        $hasher = new class extends PasswordHasher
        {
            public int $checks = 0;

            public function check(string $plain, string $hash): bool
            {
                $this->checks++;

                return parent::check($plain, $hash);
            }
        };
        $this->app->instance(PasswordHasher::class, $hasher);
        DB::insert("insert into users (email) values ('enlace@example.com')");

        $this->assertDomainError('invalid_credentials', fn () => $this->login('nadie@example.com'));
        $this->assertDomainError('invalid_credentials', fn () => $this->login('enlace@example.com'));
        $this->assertSame(2, $hasher->checks);
    }

    public function test_a_password_longer_than_the_maximum_fails_without_hashing(): void
    {
        $this->register('ana@example.com');
        $this->assertDomainError('invalid_credentials', fn () => $this->login('ana@example.com', str_repeat('a', 5000)), self::INVALID);
    }

    public function test_blocked_account_is_only_revealed_with_the_right_password(): void
    {
        $this->register('ana@example.com');
        DB::update("update users set blocked = true where email = 'ana@example.com'");

        $this->assertDomainError('invalid_credentials', fn () => $this->login('ana@example.com', 'no es esta'));
        $this->assertDomainError('account_blocked', fn () => $this->login('ana@example.com'), 'Esta cuenta está bloqueada.');
        $this->assertSame(1, $this->sessionsOf($this->userRow('ana@example.com')->id));
    }

    public function test_five_failures_lock_that_email_only_from_that_ip(): void
    {
        $this->register('ana@example.com', ip: 'ip-reg');
        for ($i = 0; $i < 5; $i++) {
            $this->assertDomainError('invalid_credentials', fn () => $this->login('ana@example.com', 'mal', ip: 'ip-a'));
        }
        // Desde A, ni la contraseña buena entra: no se comprueba nada mientras dura el bloqueo.
        $this->assertDomainError('too_many_attempts', fn () => $this->login('ana@example.com', ip: 'ip-a'));
        // Un extraño desde A no deja fuera a la dueña desde B (AC-6, revisión 2026-11-19).
        $this->login('ana@example.com', ip: 'ip-b');
        // Otro correo desde A tampoco queda bloqueado por el límite de correo.
        $this->register('bea@example.com', ip: 'ip-reg');
        $this->login('bea@example.com', ip: 'ip-a');
    }

    public function test_failures_spread_over_ips_do_not_lock_the_email(): void
    {
        $this->register('ana@example.com', ip: 'ip-reg');
        for ($i = 0; $i < 5; $i++) {
            $this->assertDomainError('invalid_credentials', fn () => $this->login('ana@example.com', 'mal', ip: "ip-$i"));
        }
        $this->login('ana@example.com', ip: 'ip-0');
        $this->addToAssertionCount(1);
    }

    public function test_failures_older_than_the_window_do_not_count(): void
    {
        $this->register('ana@example.com');
        $key = Hashing::hashEmail('ana@example.com', '');
        for ($i = 0; $i < 5; $i++) {
            DB::insert("insert into auth_attempts (kind, email, ip_hash, ok, created_at)
                        values ('login', ?, 'ip-a', false, now() - interval '16 minutes')", [$key]);
        }
        $this->login('ana@example.com');
        $this->addToAssertionCount(1);
    }

    public function test_attempts_from_one_ip_are_limited_whatever_the_email(): void
    {
        config(['ruta.password.max_per_ip' => 3]);
        $this->register('ana@example.com', ip: 'ip-x');
        $this->login('ana@example.com', ip: 'ip-spray');
        $this->assertDomainError('invalid_credentials', fn () => $this->login('b@example.com', ip: 'ip-spray'));
        $this->assertDomainError('invalid_credentials', fn () => $this->login('c@example.com', ip: 'ip-spray'));
        $this->assertDomainError('too_many_attempts', fn () => $this->login('ana@example.com', ip: 'ip-spray'));
    }

    public function test_every_attempt_is_recorded_with_a_hash_of_the_email_and_without_the_password(): void
    {
        config(['ruta.ip_pepper' => 'pimienta']);
        $this->register('Ana@Example.com', ip: 'ip-r');
        $this->assertDomainError('invalid_credentials', fn () => $this->login('ana@example.com', 'no es esta', ip: 'ip-r'));
        $this->login('ana@example.com', ip: 'ip-r');

        $key = Hashing::hashEmail('ana@example.com', 'pimienta');
        $this->assertMatchesRegularExpression('/^[0-9a-f]{64}$/', $key);
        $rows = DB::select("select kind, email, ip_hash, ok from auth_attempts where ip_hash = 'ip-r' order by id");
        $this->assertSame([
            ['register', $key, 'ip-r', true],
            ['login', $key, 'ip-r', false],
            ['login', $key, 'ip-r', true],
        ], array_map(fn ($r) => [$r->kind, $r->email, $r->ip_hash, $r->ok], $rows));
        $this->assertSame(0, (int) DB::scalar("select count(*) from auth_attempts where email like '%@%' and ip_hash = 'ip-r'"));
    }

    /* ───────── Pre-secuestro: el enlace mágico prueba el buzón ───────── */

    private function magicLink(string $email): string
    {
        config(['ruta.app_url' => 'http://app.test']);
        $token = 'enlace-'.bin2hex(random_bytes(8));
        DB::insert("insert into login_tokens (email, token_hash, expires_at, ip_hash)
                    values (?, ?, now() + interval '15 minutes', 'ip-m')", [$email, Hashing::sha256Hex($token)]);
        $location = app(VerifyLoginLink::class)->handle($token, 'phpunit');
        $this->assertMatchesRegularExpression('/#auth=[A-Za-z0-9_-]{43}$/', $location);

        return rawurldecode(substr($location, strpos($location, '#auth=') + 6));
    }

    public function test_a_password_set_without_mailbox_proof_dies_when_the_owner_uses_a_magic_link(): void
    {
        $attacker = $this->register('victima@example.com', 'contraseña del atacante');
        $this->assertNull($this->userRow('victima@example.com')->password_verified_at);

        $victim = $this->magicLink('victima@example.com');

        $row = $this->userRow('victima@example.com');
        $this->assertNull($row->password_hash);
        $this->assertNull(app(ResolveSession::class)->handle($attacker), 'la sesión del atacante sigue viva');
        $this->assertSame('victima@example.com', app(ResolveSession::class)->handle($victim)?->email);
        $this->assertDomainError('invalid_credentials', fn () => $this->login('victima@example.com', 'contraseña del atacante'));
    }

    /**
     * Entrar con la contraseña no prueba el buzón: el atacante que dio de alta el correo
     * ajeno también puede entrar con ella. Por eso la entrada no marca la contraseña como
     * verificada y el enlace la sigue anulando (plan C-14, revisión 2026-11-19).
     */
    public function test_logging_in_with_the_password_does_not_verify_it(): void
    {
        $this->register('victima@example.com', 'contraseña del atacante');
        $this->login('victima@example.com', 'contraseña del atacante');
        $this->assertNull($this->userRow('victima@example.com')->password_verified_at);

        $this->magicLink('victima@example.com');

        $this->assertNull($this->userRow('victima@example.com')->password_hash);
        $this->assertDomainError('invalid_credentials', fn () => $this->login('victima@example.com', 'contraseña del atacante'));
    }

    public function test_a_verified_password_survives_a_magic_link_sign_in(): void
    {
        $first = $this->register('ana@example.com');
        DB::update("update users set password_verified_at = now() where email = 'ana@example.com'");

        $this->magicLink('ana@example.com');

        $this->assertNotNull($this->userRow('ana@example.com')->password_hash);
        $this->assertNotNull(app(ResolveSession::class)->handle($first));
        $this->login('ana@example.com');
    }

    public function test_a_magic_link_account_without_password_keeps_its_sessions(): void
    {
        $first = $this->magicLink('enlace@example.com');
        $this->magicLink('enlace@example.com');

        $this->assertNotNull(app(ResolveSession::class)->handle($first));
    }

    public function test_an_outdated_hash_is_rehashed_on_login(): void
    {
        DB::insert('insert into users (email, password_hash) values (?, ?)',
            ['vieja@example.com', password_hash(self::PASS, PASSWORD_BCRYPT)]);

        $this->login('vieja@example.com');

        $this->assertStringStartsWith('$argon2id$', $this->userRow('vieja@example.com')->password_hash);
    }

    /**
     * Otra conexión retiene el candado de la IP: si la entrada lo pide antes de mirar
     * los límites, espera y aquí agota `lock_timeout`. Sin candado, N peticiones en
     * paralelo pasarían todas el límite antes de que se registre un solo intento.
     */
    private function assertWaitsForLock(string $key, callable $fn): void
    {
        config(['database.connections.holder' => config('database.connections.pgsql')]);
        $holder = DB::connection('holder');
        $holder->select('select pg_advisory_lock(hashtext(?))', [$key]);
        DB::statement("set local lock_timeout = '300ms'");
        try {
            $fn();
            $this->fail("debía esperar el candado $key");
        } catch (\Illuminate\Database\QueryException $e) {
            $this->assertSame('55P03', $e->getCode());
        } finally {
            $holder->select('select pg_advisory_unlock(hashtext(?))', [$key]);
            DB::purge('holder');
        }
    }

    public function test_login_checks_and_records_attempts_under_a_per_ip_lock(): void
    {
        $this->register('candado@example.com', ip: 'ip-alta');

        $this->assertWaitsForLock('login:ip-lock', fn () => $this->login('candado@example.com', ip: 'ip-lock'));
    }

    public function test_register_checks_and_records_attempts_under_a_per_ip_lock(): void
    {
        $this->assertWaitsForLock('register:ip-lock', fn () => $this->register('nueva-candado@example.com', ip: 'ip-lock'));
    }
}
