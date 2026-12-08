# Cuenta con contraseña y perfil — Plan técnico

Fuente funcional: `specs/cuenta-y-perfil/spec.md`. Reglas: constitución (test primero, datos guardados intocables, accesible, colores solo de fichas), `specs/backend-separado/plan.md` (capas, FormRequest con `toCommand()`, SQL parametrizado sin Eloquent, migraciones idempotentes con `down()` vacío).

## Technical Approach

1. **Backend primero, con tests de Feature contra Postgres** (`ruta_test`, transacción por test). Cada endpoint: Controller fino → FormRequest (`toCommand()` con objetos de valor del dominio, como `RequestLinkRequest`) → caso de uso en `Application` → repositorio SQL en `Infrastructure`.
2. **Contraseña en `Auth`**: `Auth\Domain\Password` (reglas NIST), `Auth\Application\{RegisterWithPassword, LoginWithPassword, PasswordSettings, CredentialsCommand}`, `Auth\Infrastructure\PasswordHasher` (Argon2id de Laravel, `Illuminate\Hashing\Argon2IdHasher`). Sesión creada con el mismo `AuthRepository::insertSession` que el enlace.
3. **Perfil en un contexto nuevo `Profile`**: `Profile\Domain\StudentProfile` (objetivos y niveles como constantes), `Profile\Application\{GetProfile, SaveProfile}`, `Profile\Infrastructure\ProfileRepository`. El controlador resuelve el usuario con `ResolveSession::require` antes de nada (como `/api/progress`).
4. **Front sin dependencias nuevas**: el formulario de la landing (`landing/entrada.ts` y su marcado) gana dos modos; la app gana la vista `perfil` (`components/views/Perfil.astro` + `scripts/views/perfil.ts`) y un módulo puro `scripts/perfil.ts` (validación espejo del servidor y resumen de aprendizaje) probado con `node:test`.

## Decisiones

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| C-1 | El alta crea la cuenta y la sesión en el acto, sin verificar el correo | Alta con enlace de confirmación | Prioridad del dueño ("el correo no importa por ahora"). El pre-secuestro que esto abre lo cierra C-14. |
| C-2 | **Enumeración en el alta aceptada** (revisión del 2026-11-12, opción a): alta con correo existente → 409 `email_taken` | Respuesta neutra igual para correo nuevo y existente | La respuesta neutra exige verificar el correo, que choca con C-1. Se acepta que el alta revele si un correo tiene cuenta, porque el mensaje claro ("ya hay una cuenta: entra") es mejor experiencia. Riesgo registrado: un atacante puede comprobar correos de uno en uno; lo frena el límite de 10 altas por IP y hora (AC-6), que se mantiene. La **entrada** sí es indistinguible (AC-3). Si se añade verificación de correo, se reconsidera. |
| C-14 | **Contra el pre-secuestro** (hallazgo de seguridad MEDIUM, 2026-11-12): columna `users.password_verified_at` (null en el alta). Al entrar por enlace mágico —que prueba el buzón—, si la cuenta tiene contraseña y `password_verified_at` es null, se anula la contraseña y caducan todas sus sesiones, en la misma transacción y antes de abrir la sesión nueva. Restablecer por correo (fase 6) pondrá `password_verified_at = now()` | Verificar el correo en el alta | Sin enviar correos: quien dio de alta un correo ajeno pierde la contraseña y la sesión en cuanto el dueño del buzón entra. Coste: un estudiante que creó su cuenta con contraseña y luego entra por enlace pierde su contraseña (vuelve a entrar por enlace; la pondrá verificada con la fase 6). Las sesiones se caducan (`expires_at = now()`), no se borran. **Entrar con la contraseña no la verifica** (revisión 2026-11-19): marcarla al entrar reabriría el pre-secuestro, porque el atacante que dio de alta el correo también entra con ella; solo probar el buzón verifica. |
| C-3 | Argon2id (`m=64 MiB, t=4, p=1`, los de PHP) con `Argon2IdHasher` de Laravel | bcrypt | bcrypt trunca a 72 bytes: con un máximo de 128 caracteres (y tildes de 2 bytes) se cortaría en silencio. PHP del contenedor tiene Argon2id (comprobado). Rehash al entrar si cambian los parámetros. |
| C-4 | Hash de relleno para correos sin cuenta o sin contraseña | Responder antes | AC-3: mismo trabajo en todos los fallos. El relleno se calcula una vez por proceso. |
| C-5 | Límites en una tabla `auth_attempts` (Postgres) | `RateLimiter` de Laravel | `CACHE_STORE=array` (por petición en php-fpm): no limitaría nada. Mismo patrón que `login_tokens` (contar filas en una ventana). Sin limpieza automática (ver Data Model). |
| C-15 | (Revisión 2026-11-19) Fallos de entrada contados por pareja (correo, IP); `auth_attempts.email` guarda `Hashing::hashEmail` (SHA-256 de `correo|email|IP_PEPPER`, mismo patrón y pimienta que `ip_hash`) | Contar por correo; guardar el correo en claro | Por correo solo, un extraño bloqueaba a la dueña (DoS). El límite por IP sigue frenando a quien prueba muchos correos. El correo deja de quedar en claro: se reutiliza la columna `email` (texto), sin migración; las filas anteriores no se tocan y salen solas de la ventana de 15 min. |
| C-16 | (Gate de seguridad, tras 00c22b0) Entrada y alta miran el límite, verifican y registran el intento dentro de una transacción con `pg_advisory_xact_lock(hashtext('<tipo>:'‖ip_hash))` (`AuthRepository::lockAttempts`) | Contar antes y registrar después sin candado; candado por correo | Sin candado, N peticiones en paralelo desde una IP pasaban todas el límite antes de registrarse un intento (TOCTOU). Ambos límites incluyen la IP, así que un candado por IP cubre los dos. Candado de transacción: se suelta solo, sin migración. Los errores (`invalid_credentials`, `email_taken`) se lanzan fuera de la transacción para no deshacer el intento registrado. Coste: las peticiones de una misma IP se serializan durante un Argon2. |
| C-6 | Contraseña: 10–128 caracteres (puntos de código), sin composición, sin recortar espacios | NFKC, lista de contraseñas filtradas | NIST 800-63B lo pide como mínimo; normalizar exige `intl` y la lista filtrada, una dependencia o un archivo grande. Anotado como mejora. |
| C-7 | Validación en el FormRequest con `toCommand()` y objetos de valor que lanzan `DomainError` | `rules()` de Laravel | Patrón del backend (`ApiRequest`): mismo formato de error `{error:{code,message}}` en toda la API; con `field` extra para el perfil. |
| C-8 | Tras entrar con contraseña el cliente va a `/#auth=<token>` | Escribir el token y recargar | Un solo camino de entrada en la app (el del enlace mágico): la fase 4 de landing-y-acceso (`alinear`) cubrirá las dos entradas. La landing sigue sin escribir nada en el navegador. |
| C-9 | API de perfil en inglés camelCase (`displayName`, `goal`, `examDate`, `targetLevel`, `minutesPerDay`, `daysPerWeek`, `updatedAt`); objetivos `b1_preliminary`, `b2_first`, `ielts`, `work`, `travel`, `studies`, `other` | Claves en español | Las claves de la API existente están en inglés (`user`, `quota`, `version`, `updatedAt`). La interfaz los muestra en español. |
| C-10 | `PUT` reemplaza el perfil entero (upsert por `user_id`) | `PATCH` parcial | Un formulario completo; menos casos. |
| C-11 | Perfil pendiente → la app abre Mi perfil una vez por carga tras entrar (después del onboarding) con "Completar ahora / Más tarde" | Bloquear la app hasta completarlo | El estudio no depende del perfil; obligar frustra. |
| C-12 | Fecha de examen: Mi perfil propone `S.examDate` como valor inicial si el perfil no la tiene; no se sincronizan | Fusionar las dos | Principio 6 (no cambiar lo guardado) y [DEC] abierta. |
| C-13 | Restablecimiento (AC-19 a AC-22) en la fase final, opcional | Hacerlo primero | Prioridad del dueño. |

## Data Model

Nuevas sentencias en `db/schema.sql` (al final, mismo orden que las migraciones):

```sql
-- Contraseña opcional (Argon2id). Las cuentas de enlace mágico la tienen a null.
alter table users add column if not exists password_hash text;
-- Cuándo se probó el buzón al poner la contraseña; null = alta sin verificar (C-14).
alter table users add column if not exists password_verified_at timestamptz;

-- Intentos de entrar y de crear cuenta, para los límites por correo y por IP.
create table if not exists auth_attempts (
  id         bigserial   primary key,
  kind       text        not null,          -- 'login' | 'register'
  email      text        not null,
  ip_hash    text        not null,
  ok         boolean     not null,
  created_at timestamptz not null default now()
);
create index if not exists auth_attempts_email_idx on auth_attempts (email, created_at desc);
create index if not exists auth_attempts_ip_idx    on auth_attempts (ip_hash, created_at desc);

-- Perfil declarado por el estudiante (1:1 con users).
create table if not exists profiles (
  user_id         uuid        primary key references users(id) on delete cascade,
  display_name    text        not null,
  goal            text        not null,
  exam_date       date,
  target_level    text        not null,
  minutes_per_day integer     not null,
  days_per_week   integer     not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
```

Migraciones (fecha fija, SQL literal, `down()` vacío):
- `2026_11_11_000001_add_password_hash_to_users.php`
- `2026_11_11_000002_create_auth_attempts_table.php`
- `2026_11_11_000003_create_profiles_table.php`
- `2026_11_11_000004_add_password_verified_at_to_users.php` (C-14)

`auth_attempts` crece sin límite: el código nuevo no borra filas (regla del dueño). Si hace falta purgar, lo decide y lo lanza el dueño.

`SchemaSandbox::TABLES` suma `auth_attempts` y `profiles`. `AdoptionTest`: la base "antigua" pierde también la línea de `password_hash` (prueba que `migrate` la añade sin tocar filas).

## API Contracts (solo Laravel)

Todos con `Cors` (preflight 204), JSON `{error:{code,message,…}}`, `Cache-Control: no-store`. Cuerpo ≤ 4096 caracteres.

| Ruta | Orden de comprobaciones | Éxito |
|---|---|---|
| `POST /api/auth/register` | 405 → `accounts_off` 404 → cuerpo (`bad_json` 400, 413) → `bad_email` 422 → `bad_password` 422 → límite IP (`too_many_attempts` 429) → `email_taken` 409 | 200 `{token, user:{email}}` |
| `POST /api/auth/login` | 405 → `accounts_off` 404 → cuerpo → `bad_email` 422 → contraseña vacía `bad_password` 422 → límites correo/IP 429 → verificación (`invalid_credentials` 401) → `account_blocked` 403 | 200 `{token, user:{email}}` |
| `GET /api/profile` | sesión (401/403) → | 200 `{profile: null \| Perfil}` |
| `PUT /api/profile` | sesión → 405 → cuerpo → `bad_profile` 422 `{field}` | 200 `{profile: Perfil}` |

`Perfil = {displayName, goal, examDate: "AAAA-MM-DD"|null, targetLevel: "B1"|"B2"|"C1", minutesPerDay, daysPerWeek, updatedAt}`.

Mensajes (español, en el dominio): `invalid_credentials` "Correo o contraseña incorrectos. Si nunca has puesto contraseña, entra con un enlace por correo."; `email_taken` "Ya hay una cuenta con ese correo. Entra con tu contraseña o pide un enlace por correo."; `too_many_attempts` "Demasiados intentos. Espera unos minutos y vuelve a probar.".

Ajustes (`config/ruta.php`, variables con defecto): `LOGIN_MAX_FAILS_PER_EMAIL` (5 en 15 min), `LOGIN_MAX_PER_IP` (30 en 15 min), `REGISTER_MAX_PER_IP_HOUR` (10).

## Front

| Archivo | Cambio |
|---|---|
| `src/scripts/credenciales.ts` (nuevo, puro) | `CORREO`, `validarCorreo`, `validarClaveNueva` (10–128 puntos de código). Lo importa `landing/entrada.ts`. |
| `src/scripts/perfil.ts` (nuevo, puro) | `OBJETIVOS`, `NIVELES`, `validarPerfil(campos)` → `{ok, perfil}` o `{ok:false, errores}`; `resumenAprendizaje(entrada)` → nivel, días, racha, tres áreas más débiles. |
| `src/scripts/api.ts` | `entrarConClave`, `crearCuenta` (sin dispositivo), `leerPerfil`, `guardarPerfil`. |
| `src/scripts/landing/entrada.ts` + marcado del formulario en `bienvenida.astro` | Selector de modo (radios con el estilo de `.l-rutas`), campo de contraseña con mostrar/ocultar y su ayuda, textos por modo, errores por campo, redirección a `/#auth=`. El resto de la landing no se toca. |
| `src/components/views/Perfil.astro`, `src/scripts/views/perfil.ts` | Vista "Mi perfil": estados, formulario explicado, resumen local. |
| `src/scripts/nav.ts`, `src/scripts/main.ts`, `src/pages/index.astro` | Módulo `perfil` ("18 · Mi perfil"), pintado y apertura en la primera entrada sin perfil. |
| `src/styles/global.css` | Reglas nuevas al final, solo con fichas existentes. |
| `tests/ui/fake-api.ts` | Manejadores de `/api/auth/login`, `/api/auth/register`, `/api/profile` en los tests que los usan. |

## Tests

| Capa | Archivo |
|---|---|
| Unit PHP | `tests/Unit/Auth/PasswordTest.php`, `tests/Unit/Profile/StudentProfileTest.php` |
| Feature PHP | `tests/Feature/Auth/PasswordAuthTest.php` (casos de uso + base), `tests/Feature/Http/PasswordEndpointsTest.php`, `tests/Feature/Http/ProfileEndpointTest.php`, `tests/Feature/Database/*` (paridad y adopción ampliadas) |
| node:test | `tests/credenciales.test.mts`, `tests/perfil.test.mts`, `tests/landing-aislada.test.mts` (sin cambios: debe seguir verde) |
| Playwright | `tests/ui/landing-clave.spec.ts`, `tests/ui/perfil.spec.ts`; ajustes en `landing-entrada.spec.ts` y `landing-contenido.spec.ts` (el modo enlace ya no es el de por defecto; el botón principal se llama "Entrar") |
| Contrato | Los endpoints nuevos son solo de Laravel: no entran en `tests/contract/` (la batería se corre contra Node y Laravel). Se corre la batería existente contra Laravel para comprobar que nada cambia. |

## Riesgos
- Pre-secuestro de cuenta por alta sin verificar (C-1): no publicar sin decidir.
- Bloqueo por correo: cinco fallos dejan sin entrar con contraseña 15 min a la víctima; el enlace mágico sigue funcionando.
- Coste de Argon2id (~50–100 ms por intento): acotado por los límites.
