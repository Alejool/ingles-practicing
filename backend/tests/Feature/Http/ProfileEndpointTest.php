<?php

namespace Tests\Feature\Http;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use Ruta\Shared\Domain\Hashing;
use Tests\TestCase;

/** `GET/PUT /api/profile` (cuenta-y-perfil AC-13 a AC-15): sesión, validación y aislamiento. */
final class ProfileEndpointTest extends TestCase
{
    use DatabaseTransactions;

    private const ANA = 'token-perfil-ana';

    private const BEA = 'token-perfil-bea';

    private string $anaId;

    private string $beaId;

    /** @var array<string, mixed> */
    private array $profile = [
        'displayName' => 'Ana', 'goal' => 'b2_first', 'examDate' => '2027-06-12',
        'targetLevel' => 'B2', 'minutesPerDay' => 45, 'daysPerWeek' => 5,
    ];

    protected function setUp(): void
    {
        parent::setUp();
        $this->anaId = $this->userWithSession('ana@example.com', self::ANA);
        $this->beaId = $this->userWithSession('bea@example.com', self::BEA);
    }

    private function userWithSession(string $email, string $token): string
    {
        $id = (string) DB::scalar('insert into users (email) values (?) returning id', [$email]);
        DB::insert("insert into sessions (user_id, token_hash, expires_at) values (?, ?, now() + interval '1 day')",
            [$id, Hashing::sha256Hex($token)]);

        return $id;
    }

    private function as(?string $token, string $method, mixed $body = null): TestResponse
    {
        $server = $token === null ? [] : ['HTTP_AUTHORIZATION' => "Bearer $token"];
        $content = $body === null ? null : (is_string($body) ? $body : json_encode($body, JSON_UNESCAPED_UNICODE));

        return $this->call($method, '/api/profile', server: [...$server, 'CONTENT_TYPE' => 'application/json'], content: $content);
    }

    private function assertError(TestResponse $r, int $status, string $code): void
    {
        $r->assertStatus($status);
        $this->assertSame($code, $r->json('error.code'));
        $this->assertSame('no-store', $r->headers->get('Cache-Control'));
    }

    public function test_without_a_session_both_methods_are_401_before_anything_else(): void
    {
        $this->assertError($this->as(null, 'GET'), 401, 'not_authenticated');
        $this->assertError($this->as(null, 'PUT', '{roto'), 401, 'not_authenticated');
        $this->assertError($this->as('desconocido', 'PUT', $this->profile), 401, 'not_authenticated');
        $this->assertError($this->as(null, 'DELETE'), 401, 'not_authenticated');
        $this->assertSame(0, (int) DB::scalar('select count(*) from profiles where user_id in (?, ?)', [$this->anaId, $this->beaId]));
    }

    public function test_blocked_account_is_403(): void
    {
        DB::update('update users set blocked = true where id = ?', [$this->anaId]);
        $this->assertError($this->as(self::ANA, 'GET'), 403, 'account_blocked');
    }

    public function test_no_profile_yet_is_null(): void
    {
        $r = $this->as(self::ANA, 'GET');
        $r->assertOk();
        $this->assertSame('{"profile":null}', $r->getContent());
    }

    public function test_put_creates_then_replaces_and_get_reads_it_back(): void
    {
        $r = $this->as(self::ANA, 'PUT', $this->profile);
        $r->assertOk();
        $this->assertSame([...$this->profile], array_diff_key($r->json('profile'), ['updatedAt' => 1]));
        $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/', $r->json('profile.updatedAt'));

        $changed = [...$this->profile, 'displayName' => 'Ana G.', 'examDate' => null, 'goal' => 'ielts', 'targetLevel' => 'C1'];
        $this->as(self::ANA, 'PUT', $changed)->assertOk();

        $got = $this->as(self::ANA, 'GET');
        $this->assertSame($changed, array_diff_key($got->json('profile'), ['updatedAt' => 1]));
        $this->assertSame(1, (int) DB::scalar('select count(*) from profiles where user_id = ?', [$this->anaId]));
    }

    public function test_bad_fields_are_422_with_the_field_and_nothing_is_saved(): void
    {
        $r = $this->as(self::ANA, 'PUT', [...$this->profile, 'minutesPerDay' => 500]);
        $this->assertError($r, 422, 'bad_profile');
        $this->assertSame('minutesPerDay', $r->json('error.field'));
        $this->assertSame('Los minutos al día van de 10 a 180.', $r->json('error.message'));

        $this->assertError($this->as(self::ANA, 'PUT', '[]'), 422, 'bad_profile');
        $this->assertError($this->as(self::ANA, 'PUT', '{roto'), 400, 'bad_json');
        $this->assertError($this->as(self::ANA, 'PUT', str_repeat('x', 4097)), 413, 'payload_too_large');
        $this->assertSame(0, (int) DB::scalar('select count(*) from profiles where user_id = ?', [$this->anaId]));
    }

    public function test_the_user_comes_from_the_session_never_from_the_body(): void
    {
        $this->as(self::ANA, 'PUT', [...$this->profile, 'user_id' => $this->beaId, 'userId' => $this->beaId])->assertOk();

        $this->assertSame(1, (int) DB::scalar('select count(*) from profiles where user_id = ?', [$this->anaId]));
        $this->assertSame('{"profile":null}', $this->as(self::BEA, 'GET')->getContent());
    }

    public function test_two_users_never_see_each_other(): void
    {
        $this->as(self::ANA, 'PUT', $this->profile)->assertOk();
        $this->as(self::BEA, 'PUT', [...$this->profile, 'displayName' => 'Bea', 'goal' => 'travel'])->assertOk();

        $this->assertSame('Ana', $this->as(self::ANA, 'GET')->json('profile.displayName'));
        $this->assertSame('Bea', $this->as(self::BEA, 'GET')->json('profile.displayName'));
        $this->assertSame('b2_first', $this->as(self::ANA, 'GET')->json('profile.goal'));
    }

    public function test_other_methods_with_a_session_are_405_and_preflight_is_204(): void
    {
        $this->assertError($this->as(self::ANA, 'POST', $this->profile), 405, 'method_not_allowed');
        $this->call('OPTIONS', '/api/profile')->assertStatus(204);
    }
}
