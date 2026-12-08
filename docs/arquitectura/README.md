# Arquitectura de Ruta (rediseño total)

- Estado: documento vivo. Describe lo que hay en la rama `redesign/ui` el 2026-11-24 y marca lo que falta por decidir.
- Fuentes: `specs/backend-separado/{spec,plan}.md`, `specs/cuenta-y-perfil/{spec,plan}.md`, `docs/adr/0001…0005`, `docker/`, `backend/routes/api.php`, `backend/bootstrap/app.php`.
- Seguridad: `docs/seguridad/modelo-de-amenazas.md`. Capas y límites del rediseño: `docs/adr/0005-capas-y-limites-del-rediseno.md`.

Ruta es una PWA para estudiar inglés (rutas A2→B1, B1→B2, B2→C1). El front es Astro estático con TypeScript sin framework (más islas React solo para las features del harness, ADR 0003). La API nueva es Laravel con núcleo hexagonal (ADR 0001) sobre Postgres. La API Node antigua (`netlify/functions/`, `server/index.mts`) sigue viva y congelada hasta su retirada (sección 8).

---

## 1. Nivel 1 — Contexto

Quién usa el sistema y con qué sistemas externos habla.

```mermaid
flowchart LR
    visitante["Visitante<br/>(sin cuenta)<br/>landing y muestras"]
    estudiante["Estudiante<br/>(con cuenta)<br/>estudia, sincroniza, usa la IA"]
    duena["Dueña / admin<br/>informe de uso, ocultar lecturas"]

    ruta[["Ruta<br/>PWA + API"]]

    deepseek[("DeepSeek<br/>chat completions")]
    correo[("Proveedor de correo<br/>SMTP / Resend / Postmark")]
    buzon[("Buzón del estudiante")]

    visitante -->|HTTPS| ruta
    estudiante -->|HTTPS| ruta
    duena -->|HTTPS + ADMIN_TOKEN| ruta
    ruta -->|HTTPS, clave del servidor| deepseek
    ruta -->|enlace mágico| correo
    correo --> buzon
    buzon -->|abre el enlace| ruta
    estudiante -.->|modo clave propia:<br/>directo desde el navegador| deepseek
```

Notas:
- El "modo clave propia" (el estudiante pega su clave de DeepSeek en Ajustes) habla con DeepSeek desde el navegador sin pasar por la API (`src/scripts/ai.ts`). Es la única salida del navegador a un tercero.
- Sin cuenta solo se usa la landing pública. La app exige cuenta; una vez dentro, todo el estudio funciona sin red (constitución, principio 8).

## 2. Nivel 2 — Contenedores

```mermaid
flowchart TB
    subgraph navegador["Navegador del estudiante"]
        pwa["PWA Astro (estático)<br/>src/scripts/*, views/*<br/>localStorage: progreso, token, dispositivo<br/>IndexedDB: cola offline"]
        sw["Service worker<br/>public/sw.js<br/>precache de la app y contenido"]
    end

    subgraph stack["Stack Docker (docker/compose.yml, proyecto ruta2)"]
        web["web · nginx 1.29<br/>estáticos del front (dist/)<br/>/api/* y /healthz → fastcgi sin búfer"]
        api["api · php-fpm 8.4 + Laravel 13<br/>backend/ (app/Http + src/)"]
        migrate["migrate (un solo uso)<br/>php artisan migrate --force"]
        db[("db · Postgres 17<br/>local: ruta / ruta_test<br/>producción: Neon")]
        mailpit["mailpit (solo local/contrato)"]
        fake["fake-deepseek (solo perfil contract)"]
    end

    subgraph legado["Legado (congelado, a retirar)"]
        netlify["Netlify: estáticos + netlify/functions/*.mts<br/>(publica desde master)"]
        nodesrv["server/index.mts (Docker raíz)"]
    end

    pwa <--> sw
    pwa -->|"fetch /api/* · Bearer + X-Device-Id"| web
    web -->|"FastCGI :9000"| api
    api -->|"PDO pgsql, SQL parametrizado"| db
    migrate --> db
    api -->|SMTP| mailpit
    api -->|HTTPS stream| fake
    netlify -.->|misma base en producción| db
```

| Contenedor | Tecnología | Responsabilidad | Configuración |
|---|---|---|---|
| PWA | Astro estático, TS sin framework, islas React (solo harness) | Toda la experiencia de estudio, offline; habla con la API solo para cuenta, sincronización, IA, lecturas compartidas y pulso | `PUBLIC_API_BASE` (vacío = mismo origen) |
| Service worker | `public/sw.js` + `scripts/precache.mts` | Precache de la app y del contenido; nunca cachea `/api/*` | Build |
| web | `nginx:1.29-alpine` (`docker/nginx/`) | Estáticos con caché por tipo, cabeceras de seguridad, paso a PHP sin búfer (SSE), `client_max_body_size 3m` | `docker/nginx/default.conf`, `headers.conf`, `fastcgi-api.conf` |
| api | `php:8.4.22-fpm-alpine`, Laravel 13.40.0 | Todos los endpoints `/api/*` y `/healthz` | `backend/config/ruta.php`, env del servicio |
| migrate | misma imagen que `api` | Migraciones aditivas e idempotentes | Perfiles `local`, `contract`; en producción lo lanza una persona |
| db | `postgres:17-alpine` local; Neon en producción | Datos de cuentas, progreso, cuota, biblioteca, pulso, perfil | `DATABASE_URL` |
| mailpit / fake-deepseek | Solo desarrollo y batería de contrato | Capturar correos; simular el proveedor de IA | `docker/compose.yml` perfiles |

Todos los puertos publicados del stack local están atados a `127.0.0.1` (`docker/compose.yml:67`, `:96`, `:111`, `:126`).

## 3. Nivel 3 — Componentes de la API Laravel

```mermaid
flowchart TB
    subgraph http["app/Http (adaptador de entrada)"]
        mw["Middleware<br/>BodyLimit (grupo api) · Cors (preflight)"]
        ctrl["Controllers invocables<br/>Auth/* · Ai/* · Progress · Readings · Pulse<br/>Profile · Admin · Health · Gone · NotFound"]
        req["FormRequests<br/>authorize() + toCommand()<br/>(sin rules() de Laravel)"]
        sup["Support<br/>ApiJson · ErrorMap · JsonBody · ClientContext"]
    end

    subgraph src["backend/src (núcleo, namespace Ruta\\)"]
        subgraph shared["Shared"]
            sd["Domain: DomainError, Clock, ClientIp, Hashing,<br/>DeviceId, HtmlSanitizer, IsoInstant, Tracks"]
            si["Infrastructure: SystemClock, ContentTracks"]
        end
        subgraph auth["Auth"]
            ad["Domain: Email, Password, Credentials,<br/>ReturnTo, SessionUser, LoginLinkSender (puerto)"]
            aa["Application: RequestLoginLink, VerifyLoginLink,<br/>ResolveSession, Logout, RegisterWithPassword,<br/>LoginWithPassword, OpenSession"]
            ai_["Infrastructure: AuthRepository,<br/>PasswordHasher (Argon2id), MailLoginLinkSender"]
        end
        subgraph aictx["Ai (incluye cuota)"]
            aid["Domain: Pricing, QuotaPolicy, QuotaLimits,<br/>PromptBuilder, AiKind, ChatModel (puerto)"]
            aia["Application: ReserveCredits, StreamChat,<br/>SettleUsage, ReadQuota"]
            aii["Infrastructure: AiUsageRepository, DeepSeekClient"]
        end
        prog["Progress<br/>App: GetProgress, PutProgress<br/>Infra: ProgressRepository"]
        lib["Library<br/>Domain: ReadingValidator, PublishableId<br/>App: ListReadings, PublishReading, CountRead"]
        pulse["Pulse<br/>Domain: Beat · App: RecordBeat"]
        prof["Profile<br/>Domain: StudentProfile<br/>App: GetProfile, SaveProfile"]
        adm["Admin<br/>App: UsageReport, HideReading,<br/>ApplyBaselineSchema, CleanupSmokeData"]
        learner["Learner (previsto, harness-alumno)"]
    end

    mw --> ctrl --> req
    ctrl --> aa & aia & prog & lib & pulse & prof & adm
    aa --> ad & ai_
    aia --> aid & aii
    ai_ & aii --> pg[("Postgres")]
    aii --> ds[("DeepSeek")]
    ai_ --> mail[("Correo")]
```

Puertos con más de un adaptador (únicos con interfaz): `Shared\Domain\Clock`, `Ai\Domain\ChatModel`, `Auth\Domain\LoginLinkSender`; se enlazan en `backend/app/Providers/AppServiceProvider.php`. Los repositorios son concretos y se prueban contra Postgres real (`ruta_test`). Sin Eloquent, sin sesiones ni cookies de Laravel (`SESSION_DRIVER=array`).

### Endpoints (`backend/routes/api.php`)

| Ruta | Contexto | Sesión | Notas |
|---|---|---|---|
| `/healthz` | — | no | `select 1`; sin CORS ni `BodyLimit` (`routes/api.php:28`) |
| `/api/deepseek` | — | no | 410 `gone` |
| `/api/auth/request` · `/verify` · `/session` | Auth | opcional | Enlace mágico, 302 a `#auth=…`, quién soy / salir |
| `/api/auth/register` · `/login` | Auth | no | Solo Laravel (cuenta-y-perfil) |
| `/api/profile` | Profile | obligatoria | `GET`/`PUT`, `user_id` siempre de la sesión |
| `/api/quota` · `/api/ai/chat` | Ai | opcional | SSE byte a byte con reserva atómica de créditos |
| `/api/progress` | Progress | obligatoria | Versión optimista, 409 `version_conflict` |
| `/api/readings` | Library | POST sí | HTML saneado en el servidor |
| `/api/pulse` | Pulse | no | Latido anónimo (hash de dispositivo) |
| `/api/admin` | Admin | `ADMIN_TOKEN` | Informe, ocultar, esquema base, limpieza de humo |
| `/api/{path?}` | — | — | 404 JSON, siempre la última |

## 4. Límites de módulos y dependencias permitidas

```mermaid
flowchart LR
    Http["app/Http<br/>(Laravel)"] --> App["Application"]
    App --> Dom["Domain"]
    App --> Infra["Infrastructure"]
    Infra --> Dom
    Infra --> FW["Framework / PDO / HTTP / Mailer"]
    Dom -.->|"nada"| X(( ))
```

| Capa | Puede depender de | No puede | Quién lo vigila |
|---|---|---|---|
| `Domain` | PHP puro, otros `Domain` (`Shared\Domain`, `Auth\Domain\SessionUser`) | `Illuminate\`, `Laravel\`, `App\`, fachadas (`DB::`, `Http::`, `Log::`), I/O | `backend/tests/Architecture/DomainIsFrameworkFreeTest.php` |
| `Application` | su `Domain`, puertos, repositorios concretos de su `Infrastructure`, `Psr\Log\LoggerInterface` | HTTP (`Request`, respuestas), fachadas, otro `Application` salvo por un caso de uso explícito | Revisión; propuesta de test en ADR 0005 |
| `Infrastructure` | framework (conexión de base, cliente HTTP, Mailer), su `Domain` | Reglas de negocio | Revisión |
| `app/Http` | todo lo anterior | Consultas SQL, reglas de negocio, transformar datos más allá de traducir HTTP ↔ comando | Revisión; `AppendOnlyTest` para tablas de solo inserción |

Dependencias entre contextos medidas el 2026-11-24 (imports `use Ruta\…`): todos usan `Shared\Domain`; `Ai`, `Progress`, `Library` y `Profile` usan `Auth\Domain` (el `SessionUser` de la sesión); `Admin` usa `Ai\Domain` (precios del informe). Ningún contexto importa la `Application` ni la `Infrastructure` de otro. Esa es la regla que se mantiene.

## 5. Ciclo de vida de una petición

Ejemplo: `PUT /api/profile`.

```mermaid
sequenceDiagram
    autonumber
    participant B as Navegador (api.ts)
    participant N as nginx (web)
    participant F as php-fpm (api)
    participant K as Kernel Laravel
    participant M as Middleware
    participant C as ProfileController
    participant R as UpdateProfileRequest
    participant U as SaveProfile (Application)
    participant P as ProfileRepository
    participant D as Postgres

    B->>N: PUT /api/profile · Bearer · JSON
    N->>N: client_max_body_size 3m · location ^~ /api/
    N->>F: fastcgi (SCRIPT_FILENAME=public/index.php, HTTP_PROXY="")
    F->>K: bootstrap/app.php (sin HandleCors)
    K->>M: BodyLimit (> 2 MB → 500) · Cors (OPTIONS → 204)
    M->>C: __invoke
    C->>C: ResolveSession::require(bearer) → SessionUser o 401/403
    C->>R: authorize() + toCommand() (JsonBody, objetos de valor)
    R-->>C: comando o DomainError bad_profile 422 {field}
    C->>U: handle(userId de la sesión, comando)
    U->>P: upsert por user_id
    P->>D: SQL parametrizado
    D-->>P: fila
    P-->>U: SavedProfile
    U-->>C: resultado
    C-->>B: ApiJson 200 · CORS · Cache-Control no-store
```

Errores: un `DomainError` lo traduce `ErrorMap` a su estado y `ApiJson::error` lo devuelve como `{error:{code,message,…}}` sin registrarlo (`bootstrap/app.php:27-29`). Cualquier otra excepción dentro de `/api` o `/healthz` sale como 500 `server_error` sin detalle; el log (stderr) lleva la excepción, nunca el cuerpo (`bootstrap/app.php:34-43`).

SSE (`/api/ai/chat`): mismo camino; la respuesta es un `StreamedResponse` que hace `flush()` por trozo; nginx no almacena (`fastcgi_buffering off`, `fastcgi-api.conf:9`) y deja pasar `X-Accel-Buffering`. Cada stream ocupa un worker de fpm (`pm.max_children` = `FPM_MAX_CHILDREN`, 16 por defecto).

## 6. Almacenes de datos

### Postgres (`db/schema.sql`, migraciones en `backend/database/migrations/`)

| Tabla | Qué guarda | Datos personales | Quién escribe | Retención hoy |
|---|---|---|---|---|
| `users` | Cuenta: `email` (único), `blocked`, `daily_bonus`, `password_hash` (Argon2id, nulo en cuentas de enlace), `password_verified_at` | correo | Auth | Para siempre (no hay borrado de cuenta, non-goal) |
| `login_tokens` | Enlaces mágicos: `email` en claro, `token_hash` (SHA-256), caducidad, `used_at`, `ip_hash`, `return_to` | correo | Auth | Limpieza oportunista: caducados hace > 1 día se borran al pedir un enlace |
| `sessions` | Sesiones `Bearer`: `token_hash` (SHA-256), `user_id`, caducidad (60 días), `last_used_at`, `user_agent` (≤ 300) | user agent | Auth | Logout borra la fila; las caducadas no se borran nunca |
| `auth_attempts` | Intentos de entrar y de crear cuenta: `kind`, `email` (desde C-15, `Hashing::hashEmail`; filas anteriores con el correo en claro), `ip_hash`, `ok` | hash de correo; correo en claro en filas antiguas | Auth | Crece sin límite (decisión registrada en el plan de cuenta-y-perfil) |
| `profiles` | Perfil declarado: nombre, objetivo, fecha de examen, nivel meta, ritmo | nombre, fecha de examen | Profile | Cascada con `users` |
| `progress` | Blob JSON del progreso local + `version` | contenido del estudio | Progress | Cascada con `users` |
| `ai_usage` | Cada reserva/llamada de IA: `user_id`, `device_id`, `ip_hash`, tipo, modelo, tokens, coste, `ok` | id de dispositivo, hash de IP | Ai | Para siempre (base de la cuota y del informe) |
| `shared_readings` | Lecturas generadas y compartidas: JSON saneado, `author_id`, `reads`, `hidden` | autoría | Library | Para siempre; `hidden` en vez de borrar |
| `pulse` | Latido diario anónimo: `anon` (hash de dispositivo), ruta, día del plan, racha, módulos vistos | ninguno directo | Pulse | Para siempre |
| `migrations` | Tabla de Laravel; la crea el primer `migrate` | — | Laravel | — |

Previstas (harness-alumno, ADR 0002 y 0004): `learner_events`, `harness_runs`, `content_chunks`, `learner_memories`, todas de solo inserción y en cascada con la cuenta.

### Navegador

| Dónde | Qué | Nota |
|---|---|---|
| `localStorage` | Blob de progreso (`state.ts`), token de sesión y id de dispositivo (`src/scripts/api.ts:42-67`), ajustes, clave propia de DeepSeek si se puso | El token en `localStorage` es la razón de que la CSP sea prioridad alta (modelo de amenazas) |
| IndexedDB | Cola de envíos pendientes (`queue.ts`) | Se vacía al volver la red |
| Cache Storage | Precache del service worker | Nunca `/api/*` |

## 7. Entornos

| Entorno | Qué corre | Base | Correo / IA | Cómo se arranca |
|---|---|---|---|---|
| Local Docker | `web` + `api` + `db` + `mailpit` (+ `migrate`) | Postgres del stack (`ruta`; tests en `ruta_test`) | Mailpit; DeepSeek real solo con clave en `backend/.env` | `docker compose --env-file docker/local.env -f docker/compose.yml --profile local up -d --build --wait` → `http://localhost:8081` |
| Desarrollo del front | `astro dev` con proxy a `DEV_API_TARGET` (por defecto `http://localhost:8081`) | La del stack local | Igual | `npm run dev` |
| Contrato | Stack con perfil `contract` + `fake-deepseek` y `tests/contract/contract.env` | Postgres del stack | Mailpit, DeepSeek simulado | `API_ENV_FILE=../tests/contract/contract.env docker compose … --profile contract up -d --build --wait`; `npm run test:contract` |
| Producción hoy | Netlify: estáticos + funciones Node, desde `master` | Neon | Proveedor real | Push a `master` (requiere OK de la dueña) |
| Producción Laravel | **SIN DECIDIR** | Neon (misma base; las dos API pueden convivir) | Proveedor real | Ver abajo |

### Opciones para alojar la API Laravel

Netlify no ejecuta PHP: la API Laravel necesita otro sitio. Requisitos que salen del código: proceso de larga vida para SSE (minutos) y para el harness (hasta 45 s por ejecución); nginx sin búfer delante de fpm; `TRUST_PROXY` correcto según cuántos proxies haya delante; acceso por TCP a Neon con TLS; una persona lanza `migrate`; secretos fuera del repositorio.

| Opción | A favor | En contra | Encaje |
|---|---|---|---|
| **VPS con Docker** (Hetzner, DigitalOcean, OVH…) con el `docker/compose.yml` | Es el stack que ya se prueba; sin límites de tiempo; coste fijo bajo; control total de nginx y cabeceras | Hay que operar: TLS (Caddy o certbot delante), actualizaciones del sistema, cortafuegos, copias, monitorización, reinicios. Toda la superficie de host es de la dueña | Máximo, si se acepta el trabajo de operación |
| **Fly.io** | Despliega la imagen Docker; TLS y anycast incluidos; regiones cerca de Neon; máquinas pequeñas baratas | Hay que adaptar el compose a una app (nginx + fpm en una imagen o dos procesos); su proxy está delante (`TRUST_PROXY` = 1 y comprobarlo); revisar límites de conexión inactiva para SSE largos | Alto |
| **Railway** | Despliegue desde Dockerfile o repo, variables y logs cómodos, TLS incluido | Precio por uso menos predecible; un servicio por contenedor (nginx y fpm separados o juntos); comprobar tiempo máximo por petición y streaming | Medio-alto |
| **Render** | Servicios web con Docker, TLS, despliegue desde Git | Plan gratuito se duerme (arranque en frío); comprobar límite de tiempo de petición y comportamiento con SSE; región | Medio |
| **Laravel Cloud** | Hecho para Laravel: fpm/Octane gestionado, despliegues, colas si algún día hacen falta | Pensado para su propio runtime, no para este `docker/`; nginx y cabeceras los pone la plataforma; precio; comprobar soporte de Postgres externo (Neon) y de streaming largo | Medio |

Dónde vive el front condiciona la elección:
- **Mismo origen** (front y API en el mismo host, como en `docker/`): `PUBLIC_API_BASE` vacío, sin CORS, `ALLOWED_ORIGINS` al dominio. Encaja con VPS y Fly.io.
- **Front en Netlify (solo estáticos) y API en otro dominio**: `PUBLIC_API_BASE=https://api.<dominio>`, `ALLOWED_ORIGINS` exacto, `APP_URL` apuntando al front. Un proxy de Netlify hacia la API añadiría su propio límite de tiempo y su búfer: hay que comprobarlo antes de usarlo para SSE.
- Cambiar de dominio el front deja atrás el `localStorage` del dominio viejo: solo quien tiene cuenta recupera su progreso.

## 8. Plan de retirada de la API Node

Fuente: `specs/backend-separado/plan.md` ("Corte y vuelta atrás" y "Mapa de movimientos"). Cada paso con [AUT] necesita el OK explícito de la dueña.

1. Paridad: la batería `tests/contract/` en verde contra Laravel dos veces seguidas, y `cross-compat` (sesión, `ip_hash` y progreso compartidos sobre la misma base).
2. [AUT] Comparación de esquema de solo lectura contra Neon frente a `db/schema.sql`.
3. [AUT] Decidir el host (sección 7) y montar el entorno con `DATABASE_URL` = Neon y los secretos de producción (incluida la misma `IP_PEPPER` que usa hoy la API Node: si cambia, los `ip_hash` y los hashes de correo dejan de coincidir).
4. [AUT] `php artisan migrate --force` en producción: crea `migrations` y las tablas nuevas de cuenta-y-perfil; no toca filas existentes.
5. [AUT] Cambio de DNS (o de `PUBLIC_API_BASE`) a Laravel. Netlify sigue desplegado con `master` intacto. **Vuelta atrás**: devolver el DNS; no hay datos que deshacer (las columnas y tablas nuevas son inocuas para Node). Cuentas con contraseña creadas en Laravel seguirían pudiendo entrar por enlace en Node, pero Node no aplica la regla C-14 (no anula una contraseña sin verificar): la vuelta atrás debe ser corta.
6. Periodo de convivencia: días con tráfico real en Laravel y Node apagado de hecho.
7. [AUT] Fase 6 de backend-separado: borrar `netlify/`, `server/index.mts`, `api/`, `vercel.json`, `netlify.toml`, `Dockerfile` y `docker-compose.yml` de la raíz; mover el front a `frontend/` y `db/schema.sql` a `backend/database/` (un commit de solo `git mv`, otro de rutas).
8. [AUT] Merge a `master` solo cuando el nuevo host lleve días estable: sin `netlify.toml`, un push a `master` rompe el sitio de Netlify.
9. Tras la retirada se pueden quitar las concesiones de paridad que hoy se mantienen a propósito (token de admin por query, `- 1` de `X-Quota-Remaining`, `ALLOWED_ORIGINS=*` por defecto), cada una con su contrato actualizado.

Mientras tanto: la API Node está congelada (desde BES 1.13). Lo nuevo (contraseña, perfil, harness) existe solo en Laravel y no entra en `tests/contract/`.
