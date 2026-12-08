# Modelo de amenazas (STRIDE) y plan de seguridad por capas

- Estado: propuesto, 2026-11-24. Revisar al cerrar R5 y R9.
- Alcance: front Astro (PWA), stack `docker/` (nginx → php-fpm/Laravel → Postgres), correo, DeepSeek. La API Node congelada se cita solo donde comparte base o riesgo.
- Arquitectura: `docs/arquitectura/README.md`. Modelo de autenticación: `docs/adr/0005-capas-y-limites-del-rediseno.md`.
- Severidad: **Alta** (toma de cuenta, fuga de datos de muchos usuarios o de secretos, gasto sin límite), **Media** (afecta a una cuenta o exige condiciones), **Baja** (defensa en profundidad, higiene).
- Dueño de cada mejora: **R5** = cuenta completa (backend + front), **R9** = infraestructura (CI, host, retirada de Node), **DEC** = decisión de la dueña antes de construir.

## 1. Activos

| Activo | Dónde vive | Por qué importa |
|---|---|---|
| Token de sesión | Navegador (`localStorage`, `src/scripts/api.ts:57-67`); hash en `sessions` | Quien lo tiene es el estudiante durante 60 días |
| Contraseñas | Solo como Argon2id en `users.password_hash` | Reutilización en otros servicios |
| Enlaces mágicos | Correo del estudiante; hash en `login_tokens` | Un enlace vale una sesión |
| Correos de estudiantes | `users.email`, `login_tokens.email`, filas antiguas de `auth_attempts` | Dato personal |
| Perfil y progreso | `profiles`, `progress` | Dato personal del estudio |
| Clave de DeepSeek del servidor | Env `DEEPSEEK_API_KEY` (`backend/config/ruta.php:71`) | Gasto económico |
| `ADMIN_TOKEN`, `APP_KEY`, `IP_PEPPER`, credenciales de correo y de Neon | Env del host | Control de la app, reversibilidad de los hashes |
| Presupuesto de IA | `ai_usage` + `QUOTA_*` | Gasto diario acotado |

## 2. Fronteras de confianza

```mermaid
flowchart LR
    B["① Navegador<br/>(no fiable)"] -->|HTTPS| N["② nginx (web)"]
    N -->|FastCGI red interna| A["③ API Laravel (php-fpm)"]
    A -->|TCP + TLS| D[("④ Postgres / Neon")]
    A -->|SMTP / HTTPS| M["⑤ Correo"]
    M --> U["Buzón"]
    A -->|HTTPS + clave| S["⑥ DeepSeek"]
    B -.->|clave propia| S
```

## 3. STRIDE por frontera

Formato de cada fila: amenaza → controles que ya existen (archivo:línea) → riesgo residual.

### ① Navegador ↔ app

| STRIDE | Amenaza | Controles existentes | Residual |
|---|---|---|---|
| S | Robo del token de sesión por XSS (está en `localStorage`) | Token opaco, solo hash en base (`backend/src/Auth/Application/OpenSession.php:17-18`); HTML de lecturas compartidas saneado en servidor (`backend/src/Shared/Domain/HtmlSanitizer.php:10`) y cliente (`shared/sanitize.ts`) | **Sin CSP** (`docker/nginx/headers.conf:3-5` solo pone `nosniff`, `Referrer-Policy`, `X-Frame-Options`). 61 usos de `innerHTML` en `src/scripts/`. Un solo XSS = toma de cuenta durante 60 días. **Alta** |
| S | El token viaja en la URL y queda en historial o en `Referer` | Va en el fragmento `#auth=` (no llega a servidores ni logs) y se borra con `history.replaceState` (`src/scripts/api.ts:258-266`); `Referrer-Policy: strict-origin-when-cross-origin` (`docker/nginx/headers.conf:4`) | Baja |
| T | Manipular el progreso local para trampas | Sin impacto en otros: el progreso es del propio estudiante; versión optimista en servidor | Aceptado |
| R | — | — | — |
| I | Clave propia de DeepSeek legible por cualquier script de la página | Solo la pone el estudiante a propósito | Igual que el token: depende de la CSP. Media |
| D | — | — | — |
| E | Clickjacking sobre "cerrar sesión", perfil | `X-Frame-Options: SAMEORIGIN` (`docker/nginx/headers.conf:5`) | Falta `frame-ancestors` en CSP (equivalente moderno). Baja |

### ② nginx (borde)

| STRIDE | Amenaza | Controles existentes | Residual |
|---|---|---|---|
| S | IP falsificada con `X-Forwarded-For` para saltarse límites y cuota | La IP sale del socket y solo se aceptan `TRUST_PROXY` saltos desde la derecha (`backend/src/Shared/Domain/ClientIp.php:14-31`, `backend/app/Http/Support/ClientContext.php:14-23`) | Un `TRUST_PROXY` mal puesto en producción (0 detrás de un proxy: todos comparten IP; de más: IP falsificable). Depende del host (R9). Media |
| T | httpoxy | `fastcgi_param HTTP_PROXY ""` (`docker/nginx/fastcgi-api.conf:5`) | — |
| I | Huella del servidor | `server_tokens off` (`docker/nginx/default.conf:13`); `expose_php = Off` (`docker/php/php.ini:3`); `display_errors = Off` (`docker/php/php.ini:20`) | — |
| I | Secretos en los logs de acceso | fpm sin log de acceso (`docker/php/www.conf:24`) | nginx registra la URL con su query: `/api/auth/verify?token=…` y `/api/admin?token=…` (`backend/app/Http/Requests/AdminRequest.php:19-20`) acaban en el log de acceso. **Media** |
| D | Cuerpos enormes, peticiones lentas | `client_max_body_size 3m` (`docker/nginx/default.conf:19`); `BodyLimit` 2 MB (`backend/app/Http/Middleware/BodyLimit.php:18-25`); topes por endpoint en `JsonBody` | Sin `limit_req`/`limit_conn` en nginx: cada intento llega a PHP (y a Argon2id, ~50–100 ms y 64 MiB). Cada SSE ocupa un worker de fpm (16). Media |
| E | — | — | — |
| — | Sin HSTS ni TLS en el stack | TLS lo pondrá el host (sin decidir) | R9. Media |

### ③ API Laravel

| STRIDE | Amenaza | Controles existentes | Residual |
|---|---|---|---|
| S | Fuerza bruta de contraseña sobre un correo | Fallos por (hash de correo, hash de IP) y total por IP en 15 min, antes de verificar (`backend/src/Auth/Application/LoginWithPassword.php:33-36`; contadores en `backend/src/Auth/Infrastructure/AuthRepository.php:160-174`; topes en `backend/config/ruta.php:49-54`) | **Fuerza bruta distribuida**: con N IPs el atacante tiene 5·N intentos por correo cada 15 min (el límite por correo existe solo por pareja, para no dejar fuera a la dueña desde otra IP). Sin comprobación de contraseñas filtradas. **Media-Alta** |
| S | Enumeración de cuentas | Entrada: mismo error y mismo trabajo con hash de relleno (`LoginWithPassword.php:42-52`, `backend/src/Auth/Infrastructure/PasswordHasher.php:41-44`); bloqueo solo revelado con la contraseña correcta (`LoginWithPassword.php:53-55`) | El alta responde 409 `email_taken` (`backend/src/Auth/Application/RegisterWithPassword.php:33-35`), frenada solo por 10 altas/IP/hora (`RegisterWithPassword.php:27-29`). Aceptado en C-2 hasta verificar correo. Media |
| S | Pre-secuestro: alta con un correo ajeno | C-14: entrar por enlace anula una contraseña sin verificar y caduca sus sesiones en la misma transacción (`backend/src/Auth/Application/VerifyLoginLink.php:38-45`, `AuthRepository.php:135-145`); entrar con la contraseña no la verifica | Hasta que la víctima entre por enlace, el atacante usa la cuenta (vacía). Se cierra con la verificación de correo en el alta (R5). Media |
| S | Reutilizar un enlace mágico o abrir dos sesiones con él | Consumo en una sola sentencia `update … returning` (`AuthRepository.php:47-55`); caduca a los 15 min; límites por correo y por IP (`backend/src/Auth/Application/RequestLoginLink.php:41-44`) | El token del enlace va en la query (ver ②, logs). Baja |
| S | Redirección abierta tras el enlace | Solo orígenes de `APP_URL`/`ALLOWED_ORIGINS` (`backend/src/Auth/Domain/ReturnTo.php:29-50`) | — |
| S | Token de admin adivinado o filtrado | Comparación en tiempo constante (`AdminRequest.php:21`); sin `ADMIN_TOKEN` el endpoint no existe (`AdminRequest.php:16-18`) | Token por query (logs); un único secreto compartido sin caducidad; `op=schema` ejecuta DDL por HTTP. **Media** |
| T | Escribir el perfil o el progreso de otro | `user_id` siempre de la sesión (`backend/app/Http/Controllers/ProfileController.php:21`, `backend/app/Http/Controllers/ProgressController.php:18`); test con dos usuarios (AC-14) | — |
| T | Inyección SQL | SQL parametrizado sin Eloquent en todos los repositorios (p. ej. `AuthRepository.php:14-174`) | — |
| T | CSRF | Sin cookies: la sesión va en `Authorization`, que un sitio ajeno no puede poner | `ALLOWED_ORIGINS` vale `*` por defecto (`backend/app/Http/Support/ApiJson.php:25`, `:34-41`). Con bearer no da acceso, pero en producción debe fijarse. Baja |
| R | Negar haber hecho algo / no poder investigar un abuso | `auth_attempts` registra cada intento con `ok` (`AuthRepository.php:153-157`); `ai_usage` registra cada llamada | Sin registro de eventos de seguridad (alta, cambio de contraseña, anulación por C-14, logout, bloqueo) con fecha y hash de IP. Baja |
| I | Fuga por mensajes de error | 500 genérico sin detalle; el log lleva la excepción, nunca el cuerpo (`backend/bootstrap/app.php:34-43`); errores de dominio no se registran (`bootstrap/app.php:27`) | Revisar que ninguna excepción incluya el correo en su mensaje. Baja |
| I | Contraseña en logs o respuestas | `#[\SensitiveParameter]` en el hasher (`PasswordHasher.php:22`, `:27`); nada la devuelve | — |
| I | Enlace mágico en logs de producción | `MAIL_PROVIDER=log` se niega fuera de local/testing (`backend/src/Auth/Infrastructure/MailLoginLinkSender.php:71-78`) | — |
| I | Hashes de IP y correo reversibles | Pimienta `IP_PEPPER` (`backend/src/Shared/Domain/Hashing.php:20-32`) | Si `IP_PEPPER` está vacía se usa la pimienta pública `ruta-b1b2` (`Hashing.php:12`): todo IPv4 y cualquier correo conocido se recuperan por fuerza bruta en minutos. La app arranca igual. **Alta** si producción no la define |
| D | Agotar el presupuesto de IA | Reserva atómica con topes por dispositivo, IP, usuario, global y en USD (`backend/config/ruta.php:74-103`, `Ai\Domain\QuotaPolicy`) | Correcto; vigilar el tope global (`QUOTA_GLOBAL_DAILY_USD`, 3 USD por defecto). Baja |
| D | Agotar workers con SSE largos | `FPM_MAX_CHILDREN` configurable; cuota por minuto | Media hasta dimensionar en R9 |
| D | Bloquear a la dueña con fallos desde otra IP | Fallos contados por pareja (correo, IP) (C-15) | — |
| E | Cuenta bloqueada que sigue usando sesiones | `ResolveSession` comprueba `blocked` en cada petición (`backend/src/Auth/Application/ResolveSession.php:31-33`) | — |
| E | Capas que se saltan (controlador con SQL) | `DomainIsFrameworkFreeTest`; revisión | Falta el test de capas de ADR 0005. Baja |

### ④ Base de datos

| STRIDE | Amenaza | Controles existentes | Residual |
|---|---|---|---|
| S | Acceso a la base desde fuera | Local: puerto atado a `127.0.0.1` (`docker/compose.yml:96`), credenciales solo locales; Neon por TLS (`sslmode=require`) | Producción: un único rol con DDL y DML para la app y para `migrate`. Media |
| T | Cambios destructivos | Migraciones aditivas, `down()` vacío; tablas de solo inserción vigiladas por `backend/tests/Architecture/AppendOnlyTest.php` | `op=schema` y `op=cleanup-test` de admin escriben por HTTP. Media (ligado al token de admin) |
| I | Volcado de la base | Tokens y contraseñas solo como hash; IP solo como hash | Correos en claro en `users`, `login_tokens` y en filas antiguas de `auth_attempts` (anteriores a C-15). Copias de Neon con el mismo contenido. Media |
| I | Datos que se guardan para siempre | Limpieza oportunista de `login_tokens` caducados (`AuthRepository.php:35-38`) | `auth_attempts` crece sin límite (decisión del plan de cuenta-y-perfil) y sus filas antiguas tienen correos en claro; `sessions` caducadas nunca se borran; `ai_usage.device_id` sin plazo. **Media** |
| D | Tabla `auth_attempts` enorme ralentiza las cuentas de límites | Índices por `(email, created_at)` y `(ip_hash, created_at)` | Crecimiento lineal con el abuso. Baja hoy |

### ⑤ Correo

| STRIDE | Amenaza | Controles existentes | Residual |
|---|---|---|---|
| S | Suplantar el correo de la app (phishing con enlaces falsos) | — | SPF, DKIM y DMARC del dominio de `MAIL_FROM` sin documentar. Media (R9) |
| S | Usar el formulario para mandar correos a terceros (spam) | 4 enlaces por correo y 12 por IP a la hora (`backend/config/ruta.php:45-46`) | Distribuido por IPs, se pueden mandar correos a muchas direcciones. Baja |
| I | Credenciales SMTP/Resend/Postmark | Solo env; la DSN se construye en memoria (`MailLoginLinkSender.php:81-…`) | Rotación sin documentar. Baja |
| I | Enlace interceptado en tránsito | Caduca en 15 min, un solo uso | Depende del TLS del proveedor. Baja |

### ⑥ DeepSeek

| STRIDE | Amenaza | Controles existentes | Residual |
|---|---|---|---|
| S | Robo de la clave del servidor | Solo en el servidor (`backend/src/Ai/Infrastructure/DeepSeekClient.php:35`); nunca en respuestas | Rotación sin documentar. Media |
| T | Inyección de instrucciones en el texto del estudiante | Prompts construidos en el servidor (`Ai\Domain\PromptBuilder`), tipos de petición en lista blanca; la salida va al propio estudiante | Lecturas generadas y compartidas: el HTML se sanea antes de publicar. Baja |
| I | Textos del estudiante enviados a un tercero | Solo cuando el estudiante usa la IA | Falta aviso de privacidad explícito en la app. Media (DEC) |
| I | Detalle del proveedor en logs | Recortado a 500 caracteres (`backend/src/Ai/Application/StreamChat.php:61`) | Baja |
| D | Proveedor caído o sin saldo | Reserva anulada, 502 `provider_error`/`provider_no_credit` | — |

## 4. Riesgos residuales principales

1. **Sin CSP con el token en `localStorage`.** Cualquier XSS (61 `innerHTML`, contenido generado por IA, lecturas compartidas) se convierte en toma de cuenta.
2. **Fuerza bruta distribuida sobre un correo.** Los fallos se limitan por (correo, IP) más un total por IP (`LoginWithPassword.php:33-36`). Un atacante con muchas IPs (botnet, proxies residenciales) consigue 5 intentos por IP y correo cada 15 min sin tope global por correo. Argon2id frena cada intento pero no el total.
3. **`auth_attempts` crece para siempre** y sus filas anteriores a C-15 guardan correos en claro; tampoco se purgan `sessions` caducadas ni `ai_usage`.
4. **`IP_PEPPER` con valor por defecto público** si producción no la define: hashes de IP y de correo reversibles.
5. **Secretos en logs de acceso** de nginx (token del enlace y token de admin por query).
6. **Cuenta incompleta**: sin verificar correo en el alta (enumeración, pre-secuestro hasta la primera entrada por enlace), sin restablecer contraseña, sin lista de sesiones ni "cerrar todas", sin cambio de contraseña.
7. **Producción sin decidir**: TLS, HSTS, `TRUST_PROXY`, cortafuegos, rol de base y copias dependen del host.
8. **Sin CI de seguridad**: el único workflow (`.github/workflows/deploy.yml`) construye para GitHub Pages; no corre PHPUnit, contratos, auditoría de dependencias ni búsqueda de secretos.

## 5. Plan de seguridad por capas (priorizado)

| # | Capa | Mejora | Sev. | Dueño |
|---|---|---|---|---|
| 1 | Borde / front | **CSP estricta** en nginx: `default-src 'self'`; `script-src 'self'` con hashes para los dos `<script is:inline>` (`src/pages/index.astro:37`, `src/pages/bienvenida.astro:13`); `connect-src 'self' https://api.deepseek.com` (modo clave propia) y el origen de la API si se separa; `frame-ancestors 'none'`; `base-uri 'none'`; `form-action 'self'`; `object-src 'none'`. Primero en `Content-Security-Policy-Report-Only` una semana. Test que compruebe la cabecera. | Alta | R9 |
| 2 | Secretos | **Arranque que falla** si en producción faltan `IP_PEPPER`, `ADMIN_TOKEN` fuerte (≥ 32 bytes) o `ALLOWED_ORIGINS` (o vale `*`). `IP_PEPPER` debe ser la **misma** que usa hoy Node (si no, cambian los `ip_hash` y los hashes de correo). Secretos en el gestor del host, nunca en el repo; `.env*` fuera de la imagen. Rotación documentada de `DEEPSEEK_API_KEY`, `ADMIN_TOKEN`, credenciales de correo y de Neon. | Alta | R9 |
| 3 | Auth | **Verificación de correo en el alta** (enlace del buzón antes de la primera sesión, o cuenta "pendiente" con funciones limitadas) → respuesta neutra en el alta (cierra C-2) y pre-secuestro imposible. | Alta | R5 (DEC: flujo) |
| 4 | Auth | **Restablecer contraseña** (AC-19 a AC-22): token de 32 bytes con hash, un solo uso, 30 min, respuesta igual exista o no el correo, pone `password_verified_at = now()`, caduca todas las demás sesiones. | Alta | R5 |
| 5 | Auth | **Sesiones**: lista (dispositivo por `user_agent`, `created_at`, `last_used_at`), "cerrar esta", "cerrar todas las demás" y **salir en todas partes**; cambio de contraseña (pide la actual, caduca las demás sesiones). Columna nueva opcional si hace falta un id público de sesión (nunca el hash). | Alta | R5 |
| 6 | Auth | **Tope por correo frente a fuerza bruta distribuida**: además de (correo, IP), un tope global por hash de correo (p. ej. 50 fallos en 1 h) que **solo** desactiva la entrada con contraseña de ese correo un tiempo, con mensaje que ofrece el enlace mágico (la víctima nunca queda fuera: el enlace sigue). Retardo creciente por correo. Comprobación de contraseñas filtradas al crearla (lista local de las más comunes; HIBP por k-anonimato solo con DEC, porque es un tercero). | Media-Alta | R5 (DEC: umbral y HIBP) |
| 7 | Borde | **`limit_req` en nginx** para `/api/auth/*` (por ejemplo 10 r/min por IP con ráfaga), con `real_ip` coherente con `TRUST_PROXY`. Primera barrera antes de PHP y de Argon2id. | Media | R9 |
| 8 | Logs | **Log de acceso sin query** en `/api/auth/verify` y `/api/admin` (formato propio de nginx con `$uri` en vez de `$request`). Tras retirar Node: token de admin solo por cabecera (cambia contrato, con su test). Nunca registrar token, correo, cuerpo ni prompts; revisar mensajes de excepción. Registro de eventos de seguridad (alta, entrada, C-14, cambio/restablecimiento, cierre de sesiones, bloqueo) con hash de IP y sin correo. | Media | R9 (log de acceso) · R5 (eventos) |
| 9 | Datos | **Política de retención** (necesita DEC: el código actual no borra filas por regla de la dueña): `auth_attempts` > 30 días; `sessions` caducadas > 30 días; `login_tokens` ya se purgan; `ai_usage.device_id` e `ip_hash` anonimizados a los 13 meses conservando sumas; filas de `auth_attempts` anteriores a C-15 (correo en claro) purgadas de una vez. Como comando `artisan` que lanza una persona o una tarea programada aprobada, con test. | Media | R9 (DEC) |
| 10 | Borde | **TLS + HSTS** (`max-age` ≥ 6 meses tras comprobar), redirección HTTP→HTTPS, `Permissions-Policy` (cámara no; micrófono solo si la vista de speaking lo usa), `Cross-Origin-Opener-Policy: same-origin`. | Media | R9 |
| 11 | Base | Rol de aplicación sin DDL y rol aparte para `migrate`; TLS obligatorio; copias de Neon con restauración probada; desactivar `op=schema` en producción tras el corte o exigir un segundo factor (variable que lo habilite por tiempo limitado). | Media | R9 |
| 12 | CI | Workflow en cada PR a `redesign/ui` y `master`: `npm test`, `npm run test:plan`, `npm run check`, PHPUnit en Docker, contrato; `composer audit` y `npm audit --omit=dev` (falla en altas); búsqueda de secretos (gitleaks); Dependabot; acciones fijadas por SHA; permisos mínimos (`contents: read`). | Media | R9 |
| 13 | Correo | SPF, DKIM y DMARC (`p=quarantine` al menos) para el dominio de `MAIL_FROM`; texto del correo que diga qué hacer si no se pidió el enlace. | Media | R9 |
| 14 | Producto | Aviso de privacidad: qué se guarda (tabla de `docs/arquitectura/README.md` §6), qué se manda a DeepSeek y cómo pedir el borrado. | Media | DEC (R5 para la vista) |
| 15 | Arquitectura | Tests de límites de ADR 0005 (front: `fetch` solo en `api.ts`/`ai.ts`; back: `Application` no usa `Infrastructure` de otro contexto, controladores sin `DB::`). | Baja | R5 (back) · R6 (front) |
| 16 | Front | Reducir `innerHTML` con datos no constantes: `textContent` o el saneador común; regla en revisión de código. | Baja | R7 |

Orden recomendado: 2 y 1 antes de cualquier despliegue de Laravel; 3, 4 y 5 juntos en R5 (comparten tabla de tokens y vistas); 6 y 7 antes de abrir el alta al público; 8–13 con el host; 14–16 cuando toque cada tarea.

## 6. Decisiones que necesitan a la dueña

- Host de producción y dónde vive el front (mismo origen o API aparte): condiciona TLS, `TRUST_PROXY`, CSP `connect-src` y CORS.
- Retención y purga de datos (choca con la regla actual de no borrar filas).
- Flujo de verificación de correo en el alta (bloquear hasta verificar o cuenta pendiente).
- Umbral del tope global por correo y si se consulta HIBP (servicio de terceros).
- Token de admin solo por cabecera tras la retirada de Node, y si `op=schema` sigue existiendo en producción.
- Texto del aviso de privacidad sobre DeepSeek.
