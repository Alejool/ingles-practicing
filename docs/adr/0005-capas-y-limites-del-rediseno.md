# ADR 0005 — Capas y límites del rediseño total

- Estado: propuesto (pendiente del visto bueno de la dueña)
- Fecha: 2026-11-24
- Relacionados: ADR 0001 (Laravel hexagonal), ADR 0003 (React en islas), `specs/cuenta-y-perfil/plan.md` (C-1 a C-15), `docs/arquitectura/README.md`, `docs/seguridad/modelo-de-amenazas.md`
- Tareas que lo aplican: R5 (cuenta completa), R6–R8 (navegación, rediseño visual, plan por perfil), R9 (infraestructura)

## Contexto

La dueña pide un rediseño total: perfiles de estudiante, entrada con correo y contraseña, seguridad por capas y una arquitectura e infraestructura claras. Ya existen las piezas: la API Laravel hexagonal (ADR 0001) con ocho contextos, el front Astro en TypeScript sin framework, la entrada con contraseña y el perfil (cuenta-y-perfil, C-1 a C-15). Lo que falta es fijar por escrito **qué capa puede hacer qué** en el front y en el back, y el **modelo de autenticación** completo, para que R5–R9 se construyan sobre reglas y no sobre costumbre.

Restricciones que mandan: constitución (test primero, simplicidad, sin abstracciones prematuras, datos guardados intocables, offline tras entrar, accesible, colores solo de fichas); las reglas globales de arquitectura del dueño (servicios únicos con HTTP, hooks para estado y efectos, esquemas fuera de los componentes, controladores finos, FormRequest por acción, DTOs, Policies), pensadas para React + Laravel clásico; ADR 0003 (React solo en islas del harness).

## Opciones

1. **Migrar el front a React + TanStack Query + Zustand** para aplicar las reglas globales tal cual. Contradice ADR 0003 y la decisión de la dueña de mantener Astro; reescribe 23 vistas que funcionan offline.
2. **Dejar el front como está** (sin reglas escritas). Hoy ya se respeta de hecho que solo `api.ts` y `ai.ts` hacen `fetch`, pero nada lo impide; con R6–R8 crecerán vistas y estado.
3. **Adaptar el patrón Services/Hooks/Schemas/Store al TypeScript sin framework** con reglas verificables por test, y mantener el backend hexagonal tal como está, formalizando sus límites. (Elegida.)

Para la autenticación:
- a. Sesiones de Laravel con cookie `HttpOnly` (Sanctum o `web`): mejor contra XSS, pero exige CSRF, cookies entre dominios si front y API se separan, y rompe la paridad con Node y las sesiones existentes.
- b. **Token opaco `Bearer` con hash SHA-256 en `sessions`** (el que hay), endurecido con CSP estricta y con gestión de sesiones (listar, cerrar una, cerrar todas). (Elegida.)
- c. JWT: no se pueden revocar sin lista negra; no aporta nada frente a b.

## Decisión

### 1. Front (Astro + TypeScript sin framework)

Equivalencias del patrón global en esta app:

| Patrón global | Aquí | Ubicación | Regla |
|---|---|---|---|
| Services (único sitio con HTTP) | Cliente de API | `src/scripts/api.ts` (y `src/scripts/ai.ts` solo para el stream de IA y el modo clave propia) | Ningún otro módulo llama a `fetch`, `XMLHttpRequest` ni `EventSource`. Las funciones devuelven datos tipados o lanzan `ApiError` con `code`. Cuando `api.ts` pase de ~400 líneas se parte por dominio (`api/cuenta.ts`, `api/perfil.ts`, `api/progreso.ts`) sin cambiar su interfaz pública. |
| Hooks (estado + efectos de una pantalla) | Controlador de vista | `src/scripts/views/<vista>.ts` | Una vista pinta su DOM, escucha sus eventos y llama a servicios y a lógica pura. No importa otra vista. No lee ni escribe `localStorage` directamente. |
| Schemas / validación | Módulos puros de reglas | `src/scripts/{credenciales,perfil,merge,selector-ruta,sesion}.ts` y los que vengan | Sin DOM, sin `window`, sin almacenamiento, sin red: entrada → salida. Espejo de las reglas del servidor (p. ej. `validarClaveNueva` = `Auth\Domain\Password`). Probados con `node:test`. |
| Store (estado global de UI) | Estado de la app | `src/scripts/state.ts` (`S`, `save()`) | Único dueño de las claves de `localStorage` del progreso; el token y el id de dispositivo solo en `api.ts`. Sin llamadas a la API. Principio 6: claves y forma no cambian; lo nuevo, en campos opcionales. |
| UI primitives | Ayudas de DOM | `src/scripts/dom.ts`, `dialogo.ts` | Sin conocimiento de dominio. |
| Pages / componentes | Marcado | `src/pages/*.astro`, `src/components/**` | Solo estructura y puntos de montaje; nada de lógica. |
| Islas React | Solo harness y Mi seguimiento | `frontend/src/features/{harness,learner}` (ADR 0003) | Servicios + hooks TanStack Query + esquemas Zod tal como dice la regla global. |

La landing pública (`src/scripts/landing/*`) es un módulo aparte: no importa estado de la app, no guarda nada en el navegador (landing-y-acceso AC-4) y solo usa `api.ts` con `dispositivo: false`.

Verificación: un test `node:test` de límites (tarea de R6) que lea los imports de `src/scripts/**` y falle si (a) `fetch(` aparece fuera de `api.ts`/`ai.ts`, (b) un módulo puro importa `dom.ts`, `state.ts` o usa `window`/`document`/`localStorage`, (c) una vista importa otra vista, (d) `landing/*` importa `state.ts`. Es el equivalente del `DomainIsFrameworkFreeTest` del backend.

### 2. Backend (Laravel hexagonal, contextos acotados)

Se mantiene ADR 0001 y se fijan los límites:

| Contexto | Responsabilidad | Tablas que posee | Depende de |
|---|---|---|---|
| `Shared` | Errores de dominio, reloj, IP y hashes, saneado HTML, fechas ISO, rutas válidas | — | nada |
| `Auth` | Correo, contraseña, enlace mágico, sesiones, límites de intentos | `users`, `login_tokens`, `sessions`, `auth_attempts` | `Shared` |
| `Profile` | Perfil declarado por el estudiante | `profiles` | `Shared`, `Auth\Domain\SessionUser` |
| `Progress` | Blob de progreso con versión optimista | `progress` | `Shared`, `Auth\Domain` |
| `Ai` | Prompts, precios, cuota y reserva atómica, stream con el proveedor | `ai_usage` | `Shared`, `Auth\Domain` |
| `Library` | Lecturas compartidas, validación y saneado | `shared_readings` | `Shared`, `Auth\Domain` |
| `Pulse` | Latido anónimo | `pulse` | `Shared` |
| `Admin` | Informe y operaciones de mantenimiento | lee todas; escribe solo lo que ya hacía Node | `Shared`, `Ai\Domain` |
| `Learner` (previsto) | Harness y perfil derivado | `learner_events`, `harness_runs`, `content_chunks`, `learner_memories` | `Shared`, `Auth\Domain`, `Ai` (reserva), lee `profiles` por un caso de uso de `Profile` |

Reglas:
- `Domain` no depende de nada fuera de PHP y de otros `Domain` (vigilado por `backend/tests/Architecture/DomainIsFrameworkFreeTest.php`).
- `Application` usa su `Domain`, los puertos y los repositorios concretos de su propio contexto; nunca la `Infrastructure` de otro contexto. Si un contexto necesita datos de otro, llama a un caso de uso de ese otro contexto (p. ej. `Learner` → `Profile\Application\GetProfile`), no a su repositorio.
- Cada tabla tiene un único contexto dueño que escribe en ella. `Admin` es la excepción histórica (operaciones heredadas de Node, ya listadas en backend-separado).
- `app/Http`: controlador invocable fino → FormRequest con `authorize()` + `toCommand()` (objetos de valor del dominio; sin `rules()` de Laravel, para conservar el formato `{error:{code,message}}`) → caso de uso → `ApiJson`. Las clases `*Command` hacen de DTO. La autorización por recurso es "solo el dueño": el `user_id` sale siempre de `ResolveSession`, nunca del cuerpo ni de la URL; si aparece un recurso compartido entre usuarios, entonces se introduce una Policy.
- Nuevo test de arquitectura (tarea de R5): falla si una clase de `Ruta\X\Application` importa `Ruta\Y\Infrastructure` con X ≠ Y, o si un controlador usa `DB::`.

### 3. Modelo de autenticación

| Pieza | Decisión | Dónde está |
|---|---|---|
| Sesión | Token opaco aleatorio de 32 bytes (base64url) entregado una vez al cliente; en la base solo `sha256(token)`. `Authorization: Bearer`. Caduca a los `SESSION_DAYS` (60). Sin cookies. | `Shared\Domain\Hashing::randomToken`, `Auth\Application\OpenSession`, `AuthRepository::insertSession` / `findSessionUser` |
| Entrega del token | Siempre por el fragmento `/#auth=<token>` (no llega al servidor ni a los logs); el cliente lo guarda y limpia la barra de direcciones. Vale para el enlace mágico y para la contraseña (C-8). | `VerifyLoginLink`, `src/scripts/api.ts` `consumeAuthHash` |
| Contraseña | Argon2id con los parámetros de PHP (64 MiB, t=4, p=1), rehash al entrar si cambian; 10–128 puntos de código, sin reglas de composición (NIST 800-63B). Correo desconocido, cuenta sin contraseña y contraseña errónea: mismo error tras verificar contra un hash de relleno. El bloqueo de cuenta solo se revela a quien acierta. | `Auth\Infrastructure\PasswordHasher`, `Auth\Domain\Password`, `LoginWithPassword` |
| Enlace mágico | Prueba la posesión del buzón. Token de un solo uso, 15 min, hash en `login_tokens`, consumido en una sola sentencia (sin carrera). Vuelta solo a orígenes conocidos (`ReturnTo`). | `RequestLoginLink`, `VerifyLoginLink`, `AuthRepository::consumeLoginToken` |
| `password_verified_at` (C-14) | El alta con contraseña no verifica el correo (C-1), así que la contraseña nace **sin verificar** (`null`). Al entrar por enlace mágico, si la cuenta tiene una contraseña sin verificar, se anula y caducan todas sus sesiones en la misma transacción, antes de abrir la nueva. Entrar con la contraseña **no** la verifica (el atacante que dio de alta el correo ajeno también podría). Solo una contraseña puesta desde un enlace del buzón (restablecer, R5) nace con `password_verified_at = now()` y sobrevive a una entrada por enlace. | `AuthRepository::revokeUnverifiedPassword`, `VerifyLoginLink` |
| Límites | Entrada: fallos por pareja (hash de correo, hash de IP) y total por IP en 15 min; alta: por IP y hora; enlaces: por correo y por IP y hora. En Postgres (`auth_attempts`, `login_tokens`), porque `CACHE_STORE=array` no persiste entre peticiones. | `LoginWithPassword`, `RegisterWithPassword`, `RequestLoginLink` |
| Enumeración | La entrada no revela si un correo existe. El alta sí (409 `email_taken`, C-2) hasta que exista la verificación de correo. | `RegisterWithPassword` |

Lo que añade R5 sobre este modelo (sin cambiar lo anterior): verificación de correo en el alta (y con ella, respuesta neutra en el alta), "Olvidé mi contraseña" (token de un solo uso con hash, caducidad corta, pone `password_verified_at`, cierra las demás sesiones), lista de sesiones con "cerrar esta" y "cerrar todas", cambio de contraseña con la actual, y un tope por correo frente a la fuerza bruta distribuida (ver modelo de amenazas). Todo con migraciones aditivas.

## Consecuencias

- Positivas: las mismas reglas valen para las cuatro tareas que vienen; el front conserva su modo offline y su tamaño; los límites se comprueban con tests en los dos lados; el modelo de sesión es revocable fila a fila y compatible con Node durante la convivencia.
- Negativas: dos estilos en el front (vanilla y React en islas), ya aceptado en ADR 0003; el token en `localStorage` es legible por cualquier script que se ejecute en la página, así que la CSP pasa a ser un requisito, no una mejora; `api.ts` se partirá en algún momento.
- Riesgos: la consecuencia conocida de C-14 (quien creó cuenta con contraseña y entra por enlace la pierde) sigue hasta que R5 traiga el restablecimiento; el alta sigue revelando cuentas hasta la verificación de correo.
- Reversible: las reglas del front son convenciones con test; quitarlas no toca datos. Pasar a cookies `HttpOnly` más adelante es posible sin migrar datos (la tabla `sessions` sirve igual), pero cambia contratos y exige CSRF: se haría con su propio ADR.
