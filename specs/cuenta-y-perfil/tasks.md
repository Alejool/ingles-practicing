# Cuenta con contraseña y perfil — Tareas

Fuente: `spec.md` y `plan.md` de esta carpeta. Progreso en `progress.md`.

Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[C]` punto de control · **[DEC]** espera decisión del dueño.

Reglas: test primero (se escribe, se ve fallar, se implementa). PHPUnit en Docker (`docker compose --env-file docker/local.env -f docker/compose.yml run --rm api php artisan test`). Puntos de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui` y PHPUnit completo.

## Fase 0 — Línea base
- [x] 0.1 Línea base anotada en `progress.md` (PHPUnit, `npm test`, `test:plan`).

## Fase 1 — Esquema
- [x] 1.1 Test (falla primero): `SchemaSandbox::TABLES` con `auth_attempts` y `profiles`; `AdoptionTest` siembra las tablas nuevas y la base antigua pierde `password_hash`. Rojo: `schema.sql` no las tiene.
- [x] 1.2 Implementar: sentencias nuevas al final de `db/schema.sql` y las tres migraciones `2026_11_11_00000{1,2,3}`. Paridad y adopción verdes.
- [x] 1.3 Aplicar `php artisan migrate --force` en el Docker local (`ruta`; `ruta_test` la usan los tests en transacción). Anotar.

## Fase 2 — Contraseña en el backend
- [x] 2.1 Test (falla primero): `Unit/Auth/PasswordTest` — 10–128 puntos de código, tildes y emojis cuentan como uno, sin recortar, no texto → `bad_password`; mensajes.
- [x] 2.2 Implementar `Auth\Domain\Password`.
- [x] 2.3 Test (falla primero): `Feature/Auth/PasswordAuthTest` — alta crea usuario con hash `$argon2id$` y sesión; alta con correo existente → `email_taken` sin cambiar la fila; entrada correcta → sesión válida para `ResolveSession`; desconocido / incorrecta / sin contraseña → mismo `invalid_credentials` y hash de relleno verificado; bloqueada → 403 solo con la correcta; límites por correo, por IP y de alta; rehash.
- [x] 2.4 Implementar `PasswordSettings`, `CredentialsCommand`, `RegisterWithPassword`, `LoginWithPassword`, `PasswordHasher`, métodos nuevos de `AuthRepository`, ajustes en `config/ruta.php`, enlaces en `AppServiceProvider`.
- [x] 2.4b Test (falla primero) e implementar el arreglo de pre-secuestro (plan C-14): `users.password_verified_at` (migración `000004`, `schema.sql`, paridad/adopción); en `VerifyLoginLink`, dentro de una transacción, anular la contraseña no verificada y caducar las sesiones antes de abrir la nueva (AC-23, AC-24).
- [x] 2.5 Test (falla primero): `Feature/Http/PasswordEndpointsTest` — orden de errores de la tabla del plan, 405, `accounts_off`, preflight, cuerpo, forma de la respuesta, sin contraseña en la respuesta.
- [x] 2.6 Implementar `RegisterRequest`, `LoginRequest`, `RegisterController`, `LoginController`, rutas y `ErrorMap`.
- [x] 2.7 [C] PHPUnit completo verde (Architecture incluido); anotar.

## Fase 3 — Perfil en el backend
- [x] 3.1 Test (falla primero): `Unit/Profile/StudentProfileTest` — cada campo con sus límites y su `field` en el error.
- [x] 3.2 Implementar `Profile\Domain\StudentProfile` (objetivos y niveles como constantes de la clase: no hacía falta un tipo por cada lista).
- [x] 3.3 Test (falla primero): `Feature/Http/ProfileEndpointTest` — 401 sin sesión, `{profile:null}`, PUT crea y reemplaza, `bad_profile` con `field`, `user_id` del cuerpo ignorado, dos usuarios aislados, 405, cuerpo grande.
- [x] 3.4 Implementar `Profile\Application\{GetProfile, SaveProfile}`, `Profile\Infrastructure\ProfileRepository`, `UpdateProfileRequest`, `ProfileController`, ruta.
- [x] 3.5 [C] PHPUnit completo; batería de contrato (sin `admin`) contra Laravel; anotar.

## Fase 4 — Entrada con contraseña en la landing
- [x] 4.1 Test (falla primero): `tests/credenciales.test.mts` — correo y contraseña nueva (límites, puntos de código).
- [x] 4.2 Implementar `src/scripts/credenciales.ts`.
- [x] 4.3 Test (falla primero): `tests/ui/landing-clave.spec.ts` — modo Entrar por defecto; Crear cuenta; Enlace por correo; errores de cliente y de servidor bajo su campo (`invalid_credentials`, `email_taken`, `bad_password`, `too_many_attempts`, red) sin vaciar; mostrar/ocultar; éxito → `/#auth=<token>`; sin `X-Device-Id`; 320 px. Ajustar `landing-entrada.spec.ts` y `landing-contenido.spec.ts` al modo por defecto nuevo.
- [x] 4.4 Implementar: `api.ts` (`entrarConClave`, `crearCuenta`), `landing/entrada.ts`, marcado del formulario en `bienvenida.astro`, estilos.
- [x] 4.5 [C] `npm test`, `check`, `build`, `test:ui`; anotar.

## Fase 5 — Mi perfil en la app
- [x] 5.1 Test (falla primero): `tests/perfil.test.mts` — `validarPerfil` (espejo del servidor) y `resumenAprendizaje` (sin datos, tres más débiles, empates).
- [x] 5.2 Implementar `src/scripts/perfil.ts`.
- [x] 5.3 Test (falla primero): `tests/ui/perfil.spec.ts` — cargando, vacío, error con reintentar, guardar (guardando → guardado), error de campo del servidor, sin sesión, resumen local rotulado, primera entrada sin perfil abre Mi perfil, "Más tarde", accesibilidad (etiquetas, foco al primer error), 320 px.
- [x] 5.4 Implementar `Perfil.astro`, `views/perfil.ts`, `api.ts` (`leerPerfil`, `guardarPerfil`), `nav.ts`, `main.ts`, `index.astro`, estilos.
- [x] 5.5 [C] Puntos de control completos; revisión propia del diff (bugs y seguridad: auth, límites, enumeración, tokens, authz de `/api/profile`); anotar.

## Fase 6 — Restablecer la contraseña por correo (opcional en esta entrega)
- [ ] 6.1 Test (falla primero) e implementar: tabla `password_reset_tokens` (solo hash, caducidad, uso único) por migración y `schema.sql`.
- [ ] 6.2 Test (falla primero) e implementar: `POST /api/auth/password/forgot` (misma respuesta exista o no; límites por correo/IP; correo con enlace a `/bienvenida/#clave=<token>`).
- [ ] 6.3 Test (falla primero) e implementar: `POST /api/auth/password/reset` (consume en una sentencia, reglas de AC-5, cierra las demás sesiones, abre una nueva; crea la contraseña de cuentas de enlace).
- [ ] 6.4 Test (falla primero) e implementar: "Olvidé mi contraseña" y la pantalla de contraseña nueva en la landing.
- [ ] 6.5 [C] Puntos de control completos.

## Cierre
- [ ] 7.1 **[DEC]** Verificación del correo en el alta (plan C-2: hoy el alta revela si un correo tiene cuenta) antes de cualquier publicación.
- [x] 7.2 [C] AC-1 a AC-18 (y AC-23/24) revisados uno a uno en `progress.md`; `master` intacto.
