# Cuenta con contraseña y perfil — Progreso

## Fase 0 — Línea base — 2026-11-11
- PHPUnit (Docker, `ruta_test`): **378/378** (1165 aserciones).
- `npm test`: **211/211**.
- `npm run test:plan`: "Plan correcto en todas las rutas".
- `npm run test:ui` (de `landing-y-acceso` 3.18 tras su corrección): 190 pasan, 2 saltadas.
- Nota: `graphify-out/GRAPH_REPORT.md` es del 2026-10-10, anterior al backend Laravel y a la landing: se leyó, pero la estructura se confirmó en el código.
- Prioridad del dueño (2026-11-11): alta, entrada y perfil primero; restablecer por correo al final y opcional. Solo se toca el formulario de la landing.

## Fase 1 — Esquema — 2026-11-11
- 1.1 `SchemaSandbox::TABLES` + `auth_attempts`, `profiles`; `AdoptionTest` siembra las tablas nuevas; la base antigua pierde `password_hash`. Rojo (7 tablas en vez de 9, QueryException) → verde.
- 1.2 `db/schema.sql` (al final) y migraciones `2026_11_11_00000{1,2,3}`. `tests/Feature/Database` 5/5.
- 1.3 `php artisan migrate --force` aplicado en Docker local a **`ruta`** y **`ruta_test`** (solo aditivo: dos columnas en `users` vía 000001/000004, dos tablas nuevas).
- Consecuencia: `admin op=schema` cuenta ahora **27 sentencias** (antes 21): actualizado `AdminEndpointTest` y la constante de `tests/contract/admin.test.mts` (no se ejecuta: borra filas).

## Fase 2 — Contraseña en el backend — 2026-11-11/12
- 2.1–2.2 `Unit/Auth/PasswordTest` (12): rojo (clase inexistente) → verde. `Auth\Domain\Password` (10–128 puntos de código, sin recortar, UTF-8 válido; `__debugInfo` oculta el valor).
- 2.3–2.4 `Feature/Auth/PasswordAuthTest`: rojo 14/14 → verde. Casos de uso `RegisterWithPassword`, `LoginWithPassword`, `OpenSession`; `PasswordHasher` (Argon2id de Laravel, hash de relleno), `AuthRepository` (+credenciales, intentos), `config ruta.password`.
- Decisión forzada por el db-guard y la regla del dueño: **sin limpieza automática** de `auth_attempts` (el código nuevo no borra filas).
- 2.4b Revisión del coordinador (2026-11-12): enumeración en el alta aceptada y documentada (plan C-2); **pre-secuestro** (MEDIUM) cerrado con `password_verified_at` (plan C-14): tests (a) atacante pierde contraseña y sesión al entrar la víctima por enlace, (b) contraseña verificada se conserva, (c) cuenta de enlace sin contraseña conserva sus sesiones; rojo → verde. Sesiones caducadas con `expires_at = now()`, no borradas. Migración `000004` aplicada en `ruta` y `ruta_test`.
- 2.5–2.6 `Feature/Http/PasswordEndpointsTest` (9): rojo 9/9 → verde. `RegisterRequest`/`LoginRequest` (base `CredentialsRequest`: reglas de contraseña en el FormRequest antes de hashear), `RegisterController`, `LoginController`, rutas, `ErrorMap` (+`invalid_credentials` 401, `email_taken` 409, `bad_password`/`bad_profile` 422, `too_many_attempts` 429).
- 2.7 [C] PHPUnit completo: **415/415** (1382 aserciones), Architecture incluido.

## Fase 3 — Perfil en el backend — 2026-11-18
- Sesión retomada: Docker arrancado (`docker info` OK) antes de PHPUnit.
- 3.1–3.2 `Unit/Profile/StudentProfileTest` (25): rojo → verde. `Profile\Domain\StudentProfile` (objetivos y niveles como constantes; fecha real `AAAA-MM-DD` entre 2000 y 2100; números enteros JSON, `45.0` o `"45"` no valen; nombre sin caracteres de control).
- 3.3–3.4 `Feature/Http/ProfileEndpointTest` (8): rojo 8/8 → verde. `GetProfile`, `SaveProfile`, `SavedProfile`, `ProfileRepository` (upsert por `user_id` de la sesión), `UpdateProfileRequest`, `ProfileController` (sesión antes que 405 y cuerpo), ruta `/api/profile`.
- Nota: el db-guard bloqueó un comando de shell que **escribía** el repositorio (el texto SQL del upsert iba en un heredoc). No se ejecutó nada contra la base; los archivos se escribieron con la herramienta de edición. El upsert es comportamiento del producto sobre la fila del propio usuario.
- 3.5 [C] PHPUnit completo **448/448** (1518 aserciones). Contrato sin `admin` contra Laravel: **188/188** (perfil `contract`; después stack normal restaurado y `fake-deepseek` parado).

## Fase 4 — Entrada con contraseña en la landing — 2026-11-18
- 4.1–4.2 `tests/credenciales.test.mts` (4): rojo (módulo inexistente) → verde. `src/scripts/credenciales.ts` (mismos límites y mensajes que el servidor; largo en puntos de código).
- 4.3 `tests/ui/landing-clave.spec.ts` (16 × 3 tamaños). **Desviación de orden:** `entrada.ts` y el marcado se escribieron antes que este spec. Para comprobar el rojo se pusieron aparte los dos archivos nuevos, se restauraron las versiones de `HEAD` (`git show`, sin tocar la historia), se corrió el spec (**rojo 16/16** en escritorio) y se volvieron a poner los nuevos.
- Ajustados por el cambio de modo por defecto (el enlace pasa a «Enlace por correo»; el botón principal se llama «Entrar»): `landing-entrada.spec.ts` (`enviar()` elige el modo; «cuentas apagadas» mira `#lgo`) y `landing-contenido.spec.ts` (relleno único «Entrar», contraste de las ayudas nuevas, foco tras «Mostrar», recorrido con `input#lclave`).
- 4.4 `api.ts` (`entrarConClave`, `crearCuenta` sin dispositivo; `leerPerfil`, `guardarPerfil`), `landing/entrada.ts` (tres modos con texto propio por modo, errores por campo, mostrar/ocultar, botón ocupado, `location.assign(BASE + "#auth=" + token)`), formulario de `bienvenida.astro` (solo el `<form>`), reglas `.l-modo`/`.l-clave`/`.l-go` al final de `global.css` con fichas existentes. Ni las actividades de muestra ni las demás secciones se tocaron.
- Hallazgo: `db/schema.sql` tiene finales CRLF y `migrate()` de Node (`/--.*$/` sin `m`) no quita los comentarios: un `;` dentro de mi comentario partía una sentencia y rompía `tests/quota.test.mts` y `tests/ai-chat-sesion.test.mts` (pglite). Arreglado quitando el `;` del comentario. Node y PHP cuentan ahora 27 sentencias.
- 4.5 [C] `npm test` **215/215**; `test:plan` correcto; `npm run build` (incluye `astro check`: 229 archivos, 0/0/0) correcto; `npm run test:ui` **238 pasan, 2 saltadas**.
- Skills de diseño: no se invocaron; la landing tiene maqueta aprobada y fichas `--l-*` (manda el sistema existente). Revisión de accesibilidad manual en 5.5.

## Fase 5 — Mi perfil en la app — 2026-11-18
- 5.1–5.2 `tests/perfil.test.mts` (7): rojo → verde. `src/scripts/perfil.ts` (`OBJETIVOS`, `NIVELES`, `validarPerfil` con los mensajes del servidor y todos los errores a la vez, `resumenAprendizaje`: tres áreas más débiles con empates en orden, textos de días y racha).
- 5.3 `tests/ui/perfil.spec.ts` (12 × 3): **rojo 11/12** (la que pasaba: "abrir otra vista no lleva a Mi perfil", cierto también sin la vista) → verde 36/36. Cubre vacío, cargando, error de carga con «Reintentar», guardar (guardando → «Guardado a las HH:MM»), errores de cliente (foco al primero, `aria-invalid`/`aria-describedby`), error de campo del servidor (`bad_profile` + `field`), error de red al guardar, resumen local rotulado, fecha de «Qué examen» propuesta, primera entrada sin perfil → Mi perfil con «Completa tu perfil» y «Más tarde» → Panel, 320 px y 44 px.
- 5.4 `components/views/Perfil.astro`, `scripts/views/perfil.ts`, módulo `perfil` («18 · Mi perfil») en `nav.ts`, `main.ts` (pintado, `comprobarPerfil()` tras la sincronización con sesión, invitación tras el onboarding), `index.astro`, reglas `.pf-*` al final de `global.css` (solo fichas). Valores de partida sin perfil: 45 minutos y 5 días (el plan de serie).
- Humo real (Docker, nginx :8081 → Laravel): alta 200 con token, entrada 200, segunda alta 409, `GET /api/profile` `{profile:null}`, `PUT` 200 con el perfil, sin sesión 401. Un usuario `cyp-…@smoke.test` queda en `ruta` local (lo limpia `op=cleanup-test` si el dueño lo lanza).

### 5.5 [C] Punto de control
- `npm test` **222/222**; `npm run test:plan` correcto; `npm run check` 234 archivos 0/0/0 (un error de estrechamiento de tipos en `views/perfil.ts` encontrado aquí y arreglado); `npm run build` correcto; `npm run test:ui` **274 pasan, 2 saltadas** (antes del arreglo de tipos; el spec de perfil se volvió a pasar después: 36/36).
- PHPUnit completo **448/448**. Contrato sin `admin` contra Laravel 188/188 (fase 3; desde entonces el backend solo cambió un comentario de `schema.sql`).

### Revisión propia del diff (bugs y seguridad)
Comprobado, sin hallazgos abiertos:
- **Auth**: contraseñas solo como Argon2id; reglas en el FormRequest antes de hashear (test con un hasher que cuenta llamadas: 0 en alta inválida); `Password::__debugInfo` oculta el valor; ninguna respuesta ni log lleva la contraseña.
- **Límites**: por correo (fallos, 15 min) y por IP (intentos, 15 min) en la entrada; por IP (1 h) en el alta; se comprueban antes de verificar nada; la IP sale del socket y de `TRUST_PROXY` (test con `X-Forwarded-For` falsificado).
- **Enumeración**: entrada con el mismo 401 y el mismo trabajo (hash de relleno) para correo desconocido, cuenta sin contraseña y contraseña mala; el bloqueo solo se revela con la contraseña buena. El alta sí revela (C-2, aceptado y limitado por IP).
- **Tokens**: sesión de 32 bytes aleatorios, solo su SHA-256 en `sessions`; viaja en el cuerpo JSON con `no-store` y llega a la app por el fragmento `#auth=` (no va al servidor ni a los logs; `consumeAuthHash` lo quita de la barra). Pre-secuestro cerrado (C-14) con transacción y sesiones caducadas.
- **Authz de `/api/profile`**: sesión antes que método y cuerpo; `user_id` solo de la sesión (tests con `user_id`/`userId` en el cuerpo y con dos usuarios); cuenta bloqueada 403; SQL parametrizado.
- **Front**: todo el texto dinámico con `textContent`; la landing sigue sin `X-Device-Id` y sin escribir en el navegador; `landing-aislada` en verde.

### Pendiente y riesgos anotados
- Fase 6 (restablecer por correo, AC-19 a AC-22): **sin empezar** (opcional en esta entrega). Hasta entonces, quien creó la cuenta con contraseña y entra por enlace la pierde (spec, Key Decisions).
- `auth_attempts` guarda correos (también de cuentas que no existen) sin limpieza automática: decidir una purga (el dueño).
- Las ayudas de Mi perfil dicen para qué sirve cada dato ("tu objetivo ordena tu plan"), pero hoy ningún código de la app lee el perfil para cambiar el plan: lo hará el harness. Si el dueño prefiere, se matiza el texto.
- Bloqueo por correo: cinco fallos impiden 15 min la entrada con contraseña de esa cuenta (el enlace sigue).
- Skills de diseño (`frontend-design`, `emil-design-eng`, `design-critique`, `accessibility-review`) no invocados: se siguió el sistema existente; la accesibilidad se comprobó con los tests (etiquetas, `aria-invalid`/`aria-describedby`, foco, 44 px, 320 px). Queda una revisión visual del dueño.

## Correcciones de revisión — 2026-11-19
Cada test se escribió antes de su cambio y se vio en rojo, salvo donde se indica.
1. **DoS por bloqueo** (`LoginWithPassword`): el límite de fallos cuenta ahora por pareja (correo, IP) (`AuthRepository::failedLoginsFor`); el límite por IP no cambia. Tests: cinco fallos desde A no bloquean la entrada correcta desde B, pero sí bloquean A; fallos repartidos en cinco IP no bloquean el correo. Rojo → verde.
2. **`password_verified_at`**: **no** se marca al entrar con contraseña. Si se marcara, el atacante que da de alta el correo ajeno y entra él mismo dejaría la contraseña "verificada", y el enlace de la víctima ya no la anularía: el pre-secuestro volvería a abrirse. Solo probar el buzón verifica (plan C-14, spec). Test que fija la decisión: alta → entrada con contraseña → enlace → contraseña anulada (verde desde el principio: comportamiento que ya existía).
3. **Correo en claro en `auth_attempts`**: las filas nuevas guardan `Hashing::hashEmail` (SHA-256 de `correo|email|IP_PEPPER`, defecto `ruta-b1b2`, como `hashIp`) en la columna `email` existente (texto, sin migración ni cambio de esquema). Filas anteriores intactas. Tests: `HashingTest::test_hash_email_is_peppered_and_labelled` y ninguna fila nueva con `@`. Rojo → verde.
4. **Caché de Mi perfil tras cambiar de sesión**: `olvidarPerfil()` (sube `generacion`, vacía perfil, petición en curso e invitación, oculta formulario y avisos) llamado al cerrar sesión (`views/account.ts`) y al entrar con token nuevo (`main.ts`). Una respuesta de la sesión anterior ya no escribe. UI: tras «Cerrar sesión», Mi perfil enseña «Entra con tu cuenta…» y no el formulario anterior (rojo → verde).
5. **`comprobarPerfil` se tragaba todo**: ignora solo `network` (y `not_authenticated`, que ya trata `refreshSession`); lo demás deja `console.warn("[perfil] no se pudo comprobar el perfil:", código)`. UI: un 500 deja el aviso y no cambia de vista. **Sin rojo visto**: el cambio se escribió antes que el test.

Resultados:
- PHPUnit **451/451** (1533 aserciones).
- `npm test` **222/223**, `npm run check`/`build` **rojos**, por un archivo que no es de esta feature: `tests/landing-aislada.test.mts` lo estaba editando a la vez otra tarea (zona-gratuita: también `landing/muestra-datos.ts`, `landing/zona/`, `tests/zona-*.test.mts`) y tenía un literal sin cerrar en la línea 107. No se tocó. `astro check` sin ese archivo: 0 errores.
- `npm run test:plan` correcto; `npm run test:ui` **280 pasan, 2 saltadas** (incluye `perfil.spec` 14 × 3 y `landing-clave.spec`).
- Contrato: no se corre (ningún endpoint compartido cambió en esta ronda).

## Gate de seguridad — TOCTOU en los límites (tras 00c22b0)
- Hallazgo MEDIO: `LoginWithPassword` contaba intentos antes del Argon2 y registraba después; peticiones en paralelo desde una IP pasaban todas el límite.
- Arreglo (plan C-16): `AuthRepository::lockAttempts(kind, ipHash)` toma `pg_advisory_xact_lock(hashtext('kind:ipHash'))` dentro de `transaction()`; límite → verificación → registro van en fila por IP. Mismo patrón en `RegisterWithPassword` (límite → alta → registro). Los errores se lanzan fuera de la transacción para que el intento quede registrado. Hash de relleno sin cambios.
- Tests (`PasswordAuthTest`): otra conexión retiene el candado de la IP y, con `set local lock_timeout = '300ms'`, la entrada y el alta fallan con 55P03 (esperan el candado). Rojo (no esperaban) → verde.
- Resultados: PHPUnit **453/453** (1535 aserciones); `npm test` **273/273**. Sin migraciones; no se tocaron filas existentes.
