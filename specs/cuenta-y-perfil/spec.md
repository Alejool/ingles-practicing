# Cuenta con contraseña y perfil del estudiante

## Overview
Hoy solo se entra con un enlace mágico: escribir el correo, abrir el correo, pulsar. Funciona, pero obliga a pasar por el buzón cada vez que caduca la sesión o se cambia de dispositivo, y el servidor no sabe nada del estudiante salvo su correo.

Esta feature añade un sistema de usuarios normal:

1. **Correo y contraseña**: crear cuenta, entrar y (al final, opcional en esta entrega) restablecer la contraseña por correo. El enlace mágico se queda como segunda opción.
2. **Perfil del estudiante**: nombre, objetivo, fecha de examen, nivel meta, minutos al día y días por semana, guardados en el servidor y editables en una vista nueva **Mi perfil**, que además enseña el resumen de aprendizaje que la app ya calcula en el dispositivo.

Pedido y aprobado por el dueño (2026-11-11). Prioridad del dueño (2026-11-11, segunda indicación): primero alta, entrada y perfil; el restablecimiento por correo va al final y es opcional en esta entrega. La claridad manda: cada campo explica para qué sirve y cómo se usa, y cada estado (vacío, guardando, guardado, error) se ve.

### Cómo es hoy (medido en el código, 2026-11-11)
- Laravel (`backend/`): `POST /api/auth/request` (enlace), `/api/auth/verify` (302 a `#auth=<token>`), `/api/auth/session` (quién soy / cerrar sesión). Sesión `Bearer`, tabla `sessions` con el hash del token. Tabla `users` sin contraseña.
- La landing (`/bienvenida/`) tiene un formulario de un campo (correo → enlace). La app consume `#auth=<token>` en `main.ts`.
- No existe ningún dato de perfil en el servidor. La fecha de examen vive en el progreso local (`S.examDate`).

## Usuarios
- **Visitante** que quiere crear cuenta sin depender del correo para cada entrada.
- **Estudiante con cuenta de enlace mágico** (sin contraseña): sigue entrando igual; podrá poner contraseña con el restablecimiento (fase final).
- **Estudiante con contraseña**: entra con correo y contraseña en cualquier dispositivo.
- **Dueño**: necesita conocer el objetivo y el ritmo de cada estudiante (base para el harness).

## User Stories
- Como visitante, quiero crear mi cuenta con correo y contraseña y entrar en el acto.
- Como estudiante, quiero entrar con mi correo y mi contraseña sin abrir el correo.
- Como estudiante, quiero seguir pudiendo entrar con un enlace si no recuerdo la contraseña.
- Como estudiante, quiero decir mi objetivo, mi fecha de examen y cuánto tiempo tengo, entender para qué se usa cada dato y cambiarlo cuando quiera.
- Como estudiante, quiero ver en un sitio mi nivel estimado, mis días hechos, mi racha y mis puntos débiles.

## Acceptance Criteria

### Alta y entrada con contraseña (Laravel + landing)
- [x] AC-1: `POST /api/auth/register {email, password}` crea la cuenta con la contraseña y devuelve una sesión (`{token, user:{email}}`), del mismo tipo que la del enlace mágico (fila en `sessions`, `Bearer`). Test.
- [x] AC-2: `POST /api/auth/login {email, password}` devuelve una sesión si la contraseña es la de esa cuenta. Test.
- [x] AC-3: Correo desconocido, contraseña incorrecta y cuenta sin contraseña dan **la misma respuesta** (401 `invalid_credentials`, mismo mensaje) y el servidor hace el mismo trabajo (se verifica contra un hash de relleno cuando no hay hash). Test.
- [x] AC-4: Contraseñas guardadas solo como hash **Argon2id** (`Hash` de Laravel). Ninguna respuesta, log ni tabla lleva la contraseña en claro. Test (la columna empieza por `$argon2id$`).
- [x] AC-5: Reglas de contraseña nueva (NIST): mínimo 10 caracteres, máximo 128 (≥ 64), cualquier carácter, sin reglas de composición. Se comprueban en el servidor, en el FormRequest, con error `bad_password` 422 y mensaje claro. Test.
- [x] AC-6: Límite de intentos por correo y por IP: entrada (fallos por pareja correo + IP en 15 min, para que un extraño no deje fuera a la dueña desde otra IP; intentos por IP en 15 min) y alta (por IP en 1 h). Al pasarse: 429 `too_many_attempts` sin comprobar la contraseña. Test.
- [x] AC-7: Un alta con un correo que ya tiene cuenta no cambia nada de esa cuenta (ni contraseña ni sesiones) y responde 409 `email_taken` con un mensaje que lleva a "Entrar" o al enlace. Test.
- [x] AC-8: Una cuenta bloqueada con la contraseña correcta recibe 403 `account_blocked`; con la incorrecta, el 401 de siempre (no se revela el bloqueo sin la contraseña). Test.
- [x] AC-9: Con cuentas apagadas (`accounts_off`) registro y entrada responden 404 `accounts_off`, igual que el enlace. Test.
- [x] AC-10: La landing ofrece tres modos en el mismo formulario: **Entrar** (correo + contraseña, por defecto), **Crear cuenta** (correo + contraseña nueva) y **Enlace por correo** (el flujo de siempre). Cada campo dice para qué sirve; los errores van bajo su campo con `aria-invalid`/`aria-describedby`, se anuncian y no vacían lo escrito; el botón dice qué está pasando ("Entrando…", "Creando tu cuenta…"). Mostrar/ocultar contraseña. Test de navegador.
- [x] AC-11: Tras entrar o crear cuenta con contraseña, el estudiante llega a la app por el mismo camino que el enlace mágico (`/#auth=<token>`): misma sesión, misma sincronización. Test de navegador.

### Perfil
- [x] AC-12: Tabla nueva `profiles` (1:1 con `users`, borrado en cascada) con nombre, objetivo, fecha de examen (opcional), nivel meta, minutos al día y días por semana. Migración aditiva e idempotente; `db/schema.sql` actualizado; paridad y adopción en verde.
- [x] AC-13: `GET /api/profile` devuelve `{profile: null}` si no hay perfil o `{profile:{…}}`. `PUT /api/profile` valida todo en el FormRequest (`bad_profile` 422 con el `field` que falla) y guarda. Ambos exigen sesión (401 sin ella). Test.
- [x] AC-14: Solo el dueño lee y escribe su perfil: el `user_id` sale de la sesión y cualquier identificador del cuerpo se ignora. Test con dos usuarios.
- [x] AC-15: Valores permitidos: nombre 1–60 caracteres; objetivo ∈ {B1 Preliminary, B2 First, IELTS, trabajo, viaje, estudios, otro}; fecha `AAAA-MM-DD` real o vacía; nivel meta ∈ {B1, B2, C1}; minutos al día 10–180; días por semana 1–7. Test.
- [x] AC-16: Vista **Mi perfil** en la app (lateral): ver y editar con estados de carga, vacío ("aún no has completado tu perfil"), error (con reintentar), guardando y guardado. Cada campo explica cómo se usa. Accesible (etiquetas, errores con `aria-invalid`/`aria-describedby`, foco al primer error, dianas de 44 px, 320 px sin scroll horizontal). Test de navegador.
- [x] AC-17: Mi perfil enseña, rotulado como "calculado en este dispositivo", el resumen de aprendizaje que ya existe en el cliente: nivel estimado, días hechos, racha y las áreas más débiles de `stats`. Sin datos, lo dice. Test.
- [x] AC-18: Quien entra sin perfil (cuenta nueva o de antes) va a Mi perfil para completarlo en su primera entrada tras iniciar sesión (después del onboarding si le toca). Puede dejarlo para luego; se le vuelve a ofrecer en la siguiente entrada. Test de navegador.

### Restablecer la contraseña por correo (fase final, opcional en esta entrega)
- [ ] AC-19: "Olvidé mi contraseña" manda un enlace de un solo uso y con caducidad; responde lo mismo exista o no el correo.
- [ ] AC-20: El token se guarda solo como hash; abrir el enlace deja elegir una contraseña nueva (mismas reglas que AC-5).
- [ ] AC-21: Restablecer cierra las demás sesiones de esa cuenta y abre una nueva.
- [ ] AC-22: Las cuentas de enlace mágico (sin contraseña) ponen su primera contraseña por este mismo camino.

## Non-Goals
- OAuth / entrada con Google, Apple u otros.
- Subir avatar.
- Segundo factor (2FA).
- Cambiar el correo de la cuenta.
- Borrar la cuenta.
- Cambios en la API Node (`netlify/`, `server/`): está congelada; la contraseña existe **solo en Laravel**.
- Cualquier despliegue a producción.
- El harness (perfil derivado, Mi seguimiento, agente): solo se deja el sitio para que lo amplíe.
- Tocar las actividades de muestra y demás secciones de la landing (otra feature las va a ampliar).

## Relación con otras features
- **landing-y-acceso**: su non-goal "Contraseñas" queda enmendado por esta feature (decisión del dueño 2026-11-11). Su AC-2 ("una única acción principal: Entrar con tu correo") pasa a ser "una única acción principal: el botón del formulario de entrada" (Entrar / Crear mi cuenta / Enviarme el enlace según el modo). AC-8 ("no hay registro aparte ni contraseña") queda sustituido: el enlace mágico es la segunda opción. La entrada con contraseña reutiliza el camino `/#auth=<token>`, así que su fase 4 (`arranque.ts`, `alinear`) cubrirá también las entradas con contraseña sin cambios.
- **harness-alumno**: su "perfil" (AC-22, AC-24, AC-78) es el **derivado** de eventos, que vivirá en Mi seguimiento. Este perfil es el **declarado** por el estudiante. Mi perfil deja una sección "Lo que la app sabe de ti" con el resumen local, que el harness podrá ampliar. El `LearnerProfile` del harness puede leer de `profiles` la fecha de examen y el objetivo en vez de sacarlos del progreso.
- **backend-separado**: mismas reglas de capas (Controller → FormRequest → caso de uso → repositorio), migraciones aditivas y `db/schema.sql` como espejo.

## Key Decisions
- **Enumeración en el alta, aceptada** (plan C-2, revisión 2026-11-12): crear cuenta con un correo que ya existe responde 409 `email_taken` ("ya hay una cuenta con ese correo"). Es más claro para el estudiante; la respuesta neutra exigiría verificar el correo, que no entra en esta entrega. Riesgo: permite comprobar si un correo tiene cuenta; lo frena el límite de altas por IP (AC-6). La entrada sí da el mismo error para todo (AC-3).
- **Contra el pre-secuestro de cuentas** (plan C-14, hallazgo MEDIUM 2026-11-12): como el alta no verifica el correo, alguien podría crear la cuenta de un correo ajeno con su contraseña. Al entrar por enlace mágico (que prueba el buzón), una contraseña aún no verificada (`password_verified_at` null) se anula y caducan todas las sesiones de esa cuenta, antes de abrir la nueva. Una contraseña verificada (puesta por el enlace de restablecer, fase final) se conserva.
  - **Consecuencia conocida, aceptada hasta que exista el restablecimiento (fase final):** un estudiante que creó su cuenta con contraseña y después entra con el enlace por correo **pierde esa contraseña** (y sus otras sesiones se cierran), porque el servidor no puede distinguirlo de un atacante. Sigue entrando con el enlace; podrá volver a poner contraseña, ya verificada, cuando exista "Olvidé mi contraseña". La landing lo explica en el modo "Enlace por correo".
  - [x] AC-23: El atacante crea la cuenta de la víctima; la víctima entra por enlace → la contraseña del atacante deja de valer y su sesión queda revocada. Test.
  - [x] AC-24: Una contraseña verificada sigue valiendo tras entrar por enlace, y las sesiones de la cuenta siguen vivas. Test.
  - Entrar con la contraseña **no** la marca como verificada (revisión 2026-11-19): el atacante que dio de alta el correo ajeno también puede entrar con ella, así que solo el enlace por correo (el buzón) verifica. Test `test_logging_in_with_the_password_does_not_verify_it`.

## Open Questions
- [DEC] Verificación del correo en el alta: con C-14 el pre-secuestro queda cerrado; verificar el correo seguiría haciendo falta para que el alta no revele cuentas (C-2).
- [DEC] Si la fecha de examen de Mi perfil debe sustituir a la de "Qué examen" (`S.examDate`, local). En esta entrega Mi perfil solo la propone como valor inicial.

## Dependencies
- Docker local (Postgres `ruta`/`ruta_test`, Mailpit) para PHPUnit y el contrato.
- Suite Playwright de `rediseno-limpio` (`npm run test:ui`, `tests/ui/fake-api.ts`).
- Correo saliente solo para la fase final (restablecer).
