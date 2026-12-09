# Rediseño limpio — Progreso

## Línea base (tarea 0.1) — 2026-11-06

Árbol de trabajo de `redesign/ui` (último commit `dff25dc`) antes de tocar nada de esta feature.

- `npm test`: 94 pass / 0 fail / 0 skip.
- `npm run test:plan`: "Plan correcto en todas las rutas." (A2 → B1 y B1 → B2).
- `npm run check`: 182 archivos, 0 errores, 0 avisos, 0 sugerencias.
- `npm run build`: verde. Precache: esqueleto 11 archivos · 286 KB; contenido 10 archivos · 752 KB.

## Decisiones y dependencias (tareas 0.2 a 0.4)

- 0.2 Maqueta aprobada por el dueño el 2026-11-06 (`.agentflow/DECISIONS.md`). Preguntas abiertas del spec respondidas: terracota **solo en el botón principal** (día actual y barras en petróleo, AC-3 sin cambios); **Mi seguimiento** como vista propia en "Atajos". Anotado en `spec.md`, Open Questions.
- 0.3 Autorizado el 2026-11-06: `@playwright/test` con versión exacta de al menos dos semanas, Edge local (`channel: "msedge"`), sin descargar navegadores. También la descarga única del woff2 de Instrument Sans; ninguna tarea de las fases 0–1 la necesita, queda para 2.5.
- 0.4 `selector-de-ruta` **no está cerrado**: quedan abiertas 4.4, 6.1–6.6 (`specs/selector-de-ruta/tasks.md`). Bloquea la fase 2; la fase 1 no toca sus archivos y puede seguir.

### CP: Fase 0 — Requisitos previos — 2026-11-06
tests: 94 pass / 0 fail / 0 skip
build: pass [npm test, npm run test:plan, npm run check (182 archivos, 0/0/0), npm run build]
done: [0.1, 0.2, 0.3, 0.5]
open: [0.4 — dependencia externa, no se implementa aquí]
issues: ninguno

## Fase 1 — Suite de interfaz — 2026-11-06 (en curso, parada en 1.6)

- 1.1 `@playwright/test` **1.64.1** exacta en `devDependencies` (publicada el 2026-10-14, 23 días; la 1.65.0 es del 2026-11-05 y no cumple las dos semanas). Instalada con `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`: no se descargó ningún navegador; corre en el Edge local (`channel: "msedge"`, Edge 156). Motivo: plan R-1/R-2. `package-lock.json` además se puso al día con `package.json` (ya declaraba `@electric-sql/pglite` en `dependencies` y `engines`; el lock no lo reflejaba). Script `test:ui`; salida `test-results/` y `playwright-report/` en `.gitignore`.
  - Desviación: el `webServer` no llama a la CLI `astro preview` sino a su API (`node -e "import('astro').then(({ preview }) => preview(…))"`). Astro 7 pasa la CLI a segundo plano cuando detecta un agente (paquete `am-i-vibing`, por variables como `CLAUDECODE`) y Playwright daba el servidor por caído. Mismo servidor, mismo `dist/`, puerto 4329.
  - `serviceWorkers: "block"` por defecto: con SW activo `page.route` no ve las peticiones que sirve el SW. Las pruebas de offline (landing 3.16, 5.1) lo reactivan con `test.use({ serviceWorkers: "allow" })`.
- 1.2 Rojo antes de verde: `tests/contraste.test.mts` falló por módulo inexistente (1 fallo de carga) → 7 pass tras 1.3.
- 1.3 `tests/ui/util/contraste.ts`: `ratio`, `luminancia`, `parsearColor` (puras) y `contrasteDeNodo(locator)`. Desviación menor: recibe solo el `locator` (la tarea decía `page, locator`; la página ya va en el locator).
- 1.4 `tests/ui/util/layout.ts` (`sinScrollHorizontal`, `dianas44`) y `tests/ui/util/foco.ts` (`focoEnH1`, `recorridoTab`), con `tests/ui/util.spec.ts` sobre páginas mínimas (`page.setContent`) que prueban el caso que pasa y el que falla de cada una, más `contrasteDeNodo`. Las utilidades y su spec se escribieron juntos; los casos negativos demuestran que cada aserción falla cuando debe. `recorridoTab` se salta en los proyectos táctiles.
- 1.5 `tests/ui/fake-api.ts` y `tests/ui/fixtures.ts`. Comprobado contra la app actual (spec de humo fuera del repo): arranca sin errores de consola ni peticiones sin simular; la primera versión detectó `GET /api/readings?track=b1b2` al arrancar (no estaba en la lista de la tarea) y se añadió a la base con `{ textos: [] }`. Con `progresoReal` y sin el archivo, falla con "Falta …progreso-local-real.json (tarea 1.6 …)".
- 1.6 **Bloqueada**: `tests/fixtures/progreso-local-real.json` no existe (ni `ruta-b2-c1` ni `landing-y-acceso` lo han dejado). Hace falta un "Exportar progreso" real del dueño (Ajustes → Copia de seguridad), que se anonimiza con las reglas de `landing-y-acceso` 0.5 (textos de writing y de errores sustituidos por texto de la misma longitud; sin `ai`). Sin él no se pueden hacer 1.7 y 1.8 ("con y sin el progreso real"), ni el punto de control 1.10.

Estado de las suites al parar (no es el punto de control):
- `npm test`: 101 pass / 0 fail (94 de la línea base + 7 de `contraste.test.mts`).
- `npm run test:plan`: "Plan correcto en todas las rutas."
- `npm run check`: 190 archivos, 0 errores, 0 avisos, 0 sugerencias.
- `npm run build`: verde; precache igual que la línea base (11 archivos · 286 KB; 10 · 752 KB).
- `npm run test:ui`: 28 pass / 2 skip (`recorridoTab` en `movil-375` y `movil-320`) / 0 fail.
- `git diff --stat src/data`: vacío.

## Decisión 2026-12-08 — Dirección v3 y re-plan (tarea 0.6)

- Origen: crítica `docs/diseno/critica-2026-12.md` (26 hallazgos: 9 altos, 12 medios, 5 bajos), dirección `docs/diseno/direccion-v3.md` y variantes A/B/C en `docs/diseno/variantes/`.
- El dueño eligió (`.agentflow/DECISIONS.md`, "Rediseño v3: variante y ajustes"): **Hoy** = variante B (reloj de 45 minutos y una sola tarjeta "Ahora", con la principal lo más arriba posible en móvil) con el contexto lateral de la variante A en escritorio; **Vocabulario** = variante C (tabla de mazos con cajas 1–5 y filtros por estado; filas en móvil). Aceptó los 7 ajustes: radios 12/8/6 y píldora; cifra de tile 28 px; `--warn` solo para avisos reales; barra de dominio con marca fija al 70 % y estado en texto; sin iniciales en filas; principal visible en el primer pantallazo del móvil; `--d-exit` 140 ms.
- Specs actualizados (solo documentación, sin código):
  - `spec.md`: nota de cambio arriba; sección "Dirección v3 (2026-12-08)" con AC-25 a AC-31 (ajustes), AC-32 a AC-38 (Hoy), AC-39 a AC-43 (Vocabulario) y AC-44 a AC-50 (fallos reales de la crítica: "null" en Panel, Vocabulario descuadrado, dos principales en Plan, dos `h1` antes de elegir ruta, dianas < 44 px, leyenda "Amarillo", contenido real); tablas de radios, cifra, movimiento y usos de `--warn`/`--bad` enmendadas (texto anterior conservado); 6 parejas nuevas en la tabla de contraste (41 filas); Open Questions v3-1 a v3-4; dependencia de `cuenta-y-perfil`.
  - `plan.md`: sección "Dirección v3 (enmienda 2026-12-08)" con hechos del código, valores exactos de fichas, estructura de Hoy y Vocabulario con su capa según ADR 0005 (módulos puros nuevos `src/scripts/reloj.ts` y `src/scripts/mazos.ts`), plan de tests por AC y riesgos.
  - `tasks.md`: re-plan de las pendientes (las hechas y la 1.6 sin tocar). Nuevo orden: fichas y fuente (2) → componentes base (3, antes 4) → navegación (4, antes 3, mismo sufijo) → Hoy (5) → Vocabulario (6) → resto de vistas una a una (7) → móvil y limpieza (8) → cierre con revisores y responsive 360/390/768/1366/1920 (9). 90 tareas, 12 puntos de control. Nuevas 0.6 (esta decisión, hecha) y 0.7 (dependencia).
- Hallazgo al preparar el plan: el "null" de Panel no lo produce `el()` (ya filtra nulos, `src/scripts/dom.ts:28-30`) sino el `append()` nativo de `panel.ts:126-133`. Se arregla en la llamada (tarea 5.4).
- Bloqueos que siguen: 1.6 (fixture real del dueño), 0.4 (SEL sin cerrar), **0.7 (CYP sin confirmar: comparte `global.css`, `index.astro`, `nav.ts`, `main.ts`; ninguna implementación empieza antes)**, 4.0 (maqueta de navegación y D-N1 a D-N5).
- Sin suites ejecutadas en este paso (solo se editaron specs).

## Fase 1 — Suite de interfaz (cierre) — 2026-12-08

- 1.6 Fixture **generado y ficticio** (decisión del dueño, `.agentflow/DECISIONS.md` "Navegación, detalles v3, datos de prueba, selector"), en vez del "Exportar copia" anonimizado.
  - `tests/fixtures/alumno-ficticio.mts`: generador determinista (semilla fija, `HOY_FIXTURE` = `2026-12-08T15:00:00.000Z`, contenido de `src/data/b1b2/index.ts` tal como lo ensambla la app). Ejecutado como script escribe `tests/fixtures/progreso-alumno-ficticio.json`. Alumno B1 → B2 de ~3,5 semanas: diagnóstico hecho (~65 %), días 1–17 menos el 9 (día actual 9, abierto el 18), dos mazos con cajas variadas, dos unidades de gramática limpias y dos a medias, racha con huecos, un simulacro, una prueba rápida, dos palabras difíciles, tres errores, un borrador de writing.
  - Rojo antes de verde: `tests/alumno-ficticio.test.mts` falló por módulo inexistente → 5 pass.
  - Desajustes corregidos frente al generador del borrador (revisado contra `src/scripts/state.ts` y lo que escriben las vistas): (1) salía envuelto en `{ data, version }` (formato del servidor); `localStorage` y "Exportar progreso" guardan `AppState` a secas; (2) `mine` sin `id`, `ex`, `added`, `from` (`MyWord`); (3) `quiz.history` sin `secs` ni `areas` (`QuizRun`); (4) `mock.best` y `quiz.best` como aciertos (34, 8) cuando la app los guarda en porcentaje (62, 80); (5) ruta vacía escrita a mano → `blankTrack()`; (6) `gram` vacío con 198 respuestas en `stats` → registros por unidad con el formato de `grammar.ts`; (7) mazos y unidades de los archivos sueltos (`decks.ts`, `grammar.ts`) → los ensamblados de `index.ts` (con los drills extra, si no la "unidad limpia" no cuenta); (8) `seen: []` → los logros que gana en `HOY_FIXTURE` (si no, el Panel los marca a los 5 s y escribe); (9) borrador de writing con su recuento de palabras en el contador de hoy (si no, abrir Writing escribe `words`); (10) dependía del reloj → `HOY_FIXTURE`; (11) añadido `stats.mine`.
  - `tests/ui/fixtures.ts`: `FIXTURE_PROGRESO` apunta al JSON nuevo; `progresoReal: true` siembra el progreso **y** un marcador de cuenta local sin salida (`MARCADOR_LOCAL`, id inventado; sin él el guardián de `index.astro` manda a la landing) y fija el reloj de la página con `page.clock.setFixedTime(HOY_FIXTURE)`; opción nueva `cuentaLocal: true` para entrar con progreso vacío. `tests/ui/fake-api.ts`: `POST /api/pulse` en la base (lo manda `main.ts` 8 s después de arrancar; daba fallos intermitentes por petición sin simular).
- 1.7 `tests/ui/caracterizacion.spec.ts` + `tests/ui/util/vistas.ts` (`VISTAS`, `abrirApp`, `irAVista`). Verde desde el principio (caracterización). Son **19 vistas**, no 18: `cuenta-y-perfil` añadió `perfil`.
  - Progreso vacío: la bienvenida (`.onb[role=dialog]`, h1 "¿Por dónde empiezas?") tapa la app (`.app[inert]`); tras "Saltar y explorar por mi cuenta" cada vista abre con su h1.
  - Alumno: cada vista abre con su h1; Panel: "Días hechos" 16/120, "Tarjetas para hoy" y "de N en los mazos" calculados del fixture con `HOY_FIXTURE`, los 8 medidores de destreza = `round(ok/n·100)` de `stats`.
  - Destinos del día abierto (día 18, "Escucha: planes, predicciones y citas"; para 5.7): paso 1 Vocabulario → en línea (sin botón); paso 2 Escucha → botón "Abrir el audio de hoy" → vista `input` (`#input`), `{ module: "input", listen: 1 }`; paso 3 Use of English → en línea; paso 4 Shadowing → sin botón ni contenido en línea. El test lo adjunta como `destinos-del-dia.txt`.
  - Selectores usados (los que el rediseño tendrá que actualizar y anotar): `#nav button[data-go=…]`, `#v-<id>.on`, `#v-<id> h1`, `#tiles .tile .l/.v/.tiny`, `#meters .meter .mn/.mv`, `#v-plan .stepcard`, `.caret`, `.btn`, `.onb[role=dialog]`.
- 1.8 `tests/ui/datos.spec.ts` (AC-22). Visto fallar mientras el fixture tenía desajustes (escrituras de `seen`, `writing`, `counters.words`): detecta escrituras. Con el fixture corregido, tras recorrer las 19 vistas y esperar las escrituras diferidas (9 s), `ruta-b1b2-v1` y el marcador quedan idénticos. Claves nuevas que la app ya escribe hoy (caracterizadas, son del aparato y no del progreso): `ruta-b1b2-device`, `ruta-b1b2-sync-version`, `ruta-b1b2-biblioteca`, `ruta-b1b2-modulos-vistos` (= las 19 vistas en orden), `ruta-b1b2-pulso`.
  - Comportamiento actual anotado, no cubierto por `datos.spec` (no es del fixture): con progreso vacío, abrir Writing crea `writing.wr1 = { text: "", chk: {} }` en memoria y se guarda en la siguiente escritura.

## Suite de interfaz (para otras features; `landing-y-acceso` 0.2)

- Comando: `npm run test:ui` (`playwright test`). Uno solo: `npx playwright test tests/ui/<archivo>.spec.ts --project=escritorio`.
- Carpeta: `tests/ui/*.spec.ts`; configuración en `playwright.config.ts`. Proyectos: `escritorio` 1440×900, `movil-375` 375×812 y `movil-320` 320×640 (táctiles). Edge local (`channel: "msedge"`); en CI, Chromium.
- Cómo se sirve: `webServer` ejecuta `npm run build:fast` y la API `preview()` de Astro en `127.0.0.1:4329` (no la CLI: ver 1.1). En local reutiliza un servidor ya levantado: si cambias la app, para el preview viejo o el test verá el build anterior. Service workers bloqueados por defecto (`test.use({ serviceWorkers: "allow" })` para offline).
- Test base: `import { test, expect } from "./fixtures.ts"`. Falla al final si hubo errores de consola, excepciones, peticiones a `/api/**` sin simular o a terceros. Opciones: `progresoReal` (alumno ficticio + marcador + reloj fijo), `cuentaLocal` (marcador + reloj fijo, progreso vacío), `manejadores`, `colorScheme` (`TEMAS`).
- Datos: `tests/fixtures/progreso-alumno-ficticio.json` (no se edita a mano: se cambia `tests/fixtures/alumno-ficticio.mts` y se regenera con `node --experimental-strip-types tests/fixtures/alumno-ficticio.mts`; `npm test` avisa si están desfasados). `HOY_FIXTURE` se exporta desde `fixtures.ts` para calcular lo esperado.
- API simulada (`tests/ui/fake-api.ts`): base = sesión sin cuentas, cuota anónima, progreso 404, biblioteca sin textos, latido 200. Ampliar por archivo con `test.use({ manejadores: { "MÉTODO /api/ruta": (req) => ({ status, body }) } })` (clave sin query; sustituye a la base). `api.peticiones` y `api.noSimuladas` quedan para aserciones.
- Utilidades: `util/contraste.ts` (`ratio`, `contrasteDeNodo`), `util/layout.ts` (`sinScrollHorizontal`, `dianas44`), `util/foco.ts` (`focoEnH1`, `recorridoTab`), `util/vistas.ts` (`VISTAS`, `abrirApp`, `irAVista`).

### CP: Fase 1 — Suite de interfaz — 2026-12-08
tests: `npm test` 278 pass / 0 fail / 0 skip
build: pass [`npm run test:plan` "Plan correcto en todas las rutas."; `npm run check` 255 archivos, 0 errores, 0 avisos, 0 sugerencias; `npm run build` verde, precache esqueleto 18 archivos · 432 KB, contenido 10 · 668 KB]
ui: `npm run test:ui` 304 pass / 2 skip (`recorridoTab` en los móviles) / 0 fail; `caracterizacion.spec` + `datos.spec` repetidos 3 veces: 45/45
`git diff --stat src/data`: vacío
done: [1.1–1.10]
spec: AC-22 caracterizado (datos.spec); AC-23/AC-24 verdes (sin cambios en `src/data`, build y test:plan).
issues: `landing-y-acceso` 0.2 queda desbloqueada (avisar al orquestador). Su `tasks.md`/`plan.md` y el `plan.md` de este rediseño (línea 64) siguen nombrando `progreso-local-real.json`: no se editaron en esta tarea. Durante la ejecución había en el árbol cambios de otro agente (`src/scripts/views/quiz.ts`, `tests/ui/prueba-rapida.spec.ts`, `tests/ui/selector-ruta.spec.ts`) que entraron en esta ejecución de la suite.

## Fase 2 — Fichas v3, fuente alojada y reglas globales — 2026-12-08

Ejecutada por orden del orquestador con 0.4 (`selector-de-ruta`) aún abierta en `tasks.md`. 2.5 (descarga del woff2 y su OFL) **no autorizada en esta sesión**: no se descargó nada.

- 2.1 `tests/fichas.test.mts`: lee los bloques `:root`, oscuro por sistema y `[data-theme="dark"]` de `global.css` y las tablas del spec ("Color (papeles)" y las 41 parejas de contraste, leídas del propio `spec.md`). Rojo: 6 de 7 (faltaban las fichas nuevas, `--fill` #FE7F2D).
- 2.2 Fichas en `global.css`: `--fill` #C2703F, `--fill-hover` #B3652F (`--fill-2` queda como alias hasta 8.3), papeles `--bg`, `--bg-muted`, `--bg-hover`, `--bg-active`, `--nav-active-ink`, `--border`, `--border-control`, `--on-accent`, `--focus`, `--scrim`, `--shadow-dialog` en claro y oscuro; escala `--t-*` (en `font` abreviado sin familia: se usa `font:var(--t-x) var(--f-body)`), `--s*`, `--r-lg/md/sm/pill`, `--d-fast/base/slow/exit`, `--ease-out/drawer`; `--t-display` 26/32 por debajo de 960 px. Las fichas `--l-*` de la landing pasan a ser alias de estas (mismos valores, ya no se repiten en los bloques oscuros). Las fichas viejas (`--paper`, `--surface*`, `--line*`) siguen hasta que las vistas migren. 7/7 verde.
- 2.3 Mismo archivo: hex/`rgb(` fuera de fichas (excepción única: `<meta name="theme-color">` de `Base.astro`, que no admite `var()`), Newsreader/Azeret/`--f-display`/`--f-mono`, Google Fonts, `alert(`, radios y transiciones. Rojo: 4 de 6 (fuentes, Google Fonts, radios, `transition:width` de las barras).
- 2.4 `tests/ui/fuente.spec.ts`, **[~]**: dos tests. (a) "se carga desde el propio sitio": exige una `FontFace` "Instrument Sans" en estado `loaded` además de `document.fonts.check` (que da verdadero sin ninguna @font-face de esa familia; visto: `check: true, cargada: false`). Rojo hasta 2.5; marcado `test.fail()` para que la suite siga verde y avise con "unexpected pass" cuando llegue el archivo (entonces se quita la marca). (b) familia de body/h1/h2/botones y `font-stretch` 87,5 % en h1/h2: rojo (h1 en Newsreader) → verde tras 2.7.
- 2.5 **[ ] sin hacer**: falta OK del dueño a la descarga. Al hacerla: `public/fonts/instrument-sans-latin-wdth-normal.woff2` + `LICENSE`, `@font-face` (400–700, 75–100 %) en `global.css`, `preload` en `Base.astro`, quitar los tres `<link>` de Google Fonts, quitar el `todo` del test de Google Fonts en `fichas.test.mts` y el `test.fail()` de `fuente.spec.ts`. Hasta entonces Instrument Sans sigue llegando de Google Fonts (se dejó el `<link>`, solo con Instrument Sans: Newsreader y Azeret ya no se usan) y sin eje de anchura, así que el 87,5 % aún no se ve en pantalla aunque el estilo calculado lo diga.
- 2.6 `tests/precache.test.mts` (test nuevo: `./fonts/*.woff2` en el esqueleto, `LICENSE` fuera). Rojo → `scripts/precache-lib.mts` clasifica `.woff2` como esqueleto. Verde sin necesitar el archivo; el build actual no lo lleva todavía (esqueleto 18 archivos).
- 2.7 Las 57 referencias (49 en `global.css`, 8 en `style` de `mine.ts`, `plan.ts`, `speaking.ts`, `writing.ts`) pasan a la escala (`--t-micro` para lo que era mono pequeño, `--t-small`, `--t-body`, `--t-h3`, `--t-h2`/`--t-display` con `font-stretch:87.5%`, `--t-stat` en `.tile .v`, `tabular-nums` en cifras); `h1,h2,h3,h4` a 600 y `h1,h2` al 87,5 %; `.h-page` → `--t-display`, `.h-sec` → `--t-h2`. Radios: `--r` → `--r-lg`, `--rs` → `--r-md`, chips e insignias → `--r-sm`, barras → `--r-pill`, sueltos de 2–5 px → `--r-sm`, 8–10 px → `--r-md`, 12–14 px → `--r-lg`, toast → `--r-md` (incluye la landing, `Panel.astro` y `plan.ts`). Fuera las `transition:width` de las tres barras (AC-31). Se quitan `--r`, `--rs`, `--f-display` y `--f-mono`. `fichas.test` 12/12 + 1 `todo` (Google Fonts, de 2.5).
- 2.8 `tests/ui/componentes.spec.ts`, bloque "movimiento" (monta marcado en una página de prueba del mismo origen con la hoja del build, como pide la fase 3). Rojo: con reducción las duraciones eran `.01ms`; `.btn` y `dialog` sin transición (`transition-property: all` por defecto). Implementado: reducción → `0s`; `.btn` con color/borde/fondo en `--d-fast` y `transform` en `--d-base`; `dialog` entra en `--d-slow` (`--ease-out`, desde `scale(.97)` con `@starting-style`) y sale en `--d-exit` (opacidad, transform, `overlay` y `display` discretos); `.dlg-enlinea` (sin `showModal`) fijo en opacidad 1; `.spin` 16 px que gira y queda quieto con reducción. La "hoja" se prueba como `dialog` sin clase (la hoja de grupo de la fase 4 es un `dialog`; N21 amplía el bloque con su clase). Ojo: `dialogo.ts` hace `remove()` justo tras `close()`, así que la salida de 140 ms aún no se ve en el diálogo de ruta; se deja para la fase 3/4 (cambiar JS no era de esta tarea).

### CP: Fase 2 (parcial, 2.5 pendiente de OK) — 2026-12-08
tests: `npm test` 291 pass / 0 fail / 1 todo (Google Fonts, de 2.5) de 292
build: pass [`npm run test:plan` "Plan correcto en todas las rutas."; `npm run check` 258 archivos, 0 errores, 0 avisos, 0 sugerencias; `npm run build` verde, precache esqueleto 18 archivos · 434 KB, contenido 10 · 668 KB]
ui: `npm run test:ui` 319 pass (incluye 3 fallos esperados `test.fail()` de `fuente.spec` (a), uno por proyecto) / 2 skip (`recorridoTab` en los móviles, como en la fase 1) / 0 fail; `caracterizacion.spec` 12/12, `datos.spec` 3/3, `componentes.spec` 9/9
`git diff --stat src/data`: vacío
done: [2.1, 2.2, 2.3, 2.6, 2.7, 2.8]; en curso: [2.4 (rojo hasta 2.5)]; pendiente: [2.5 (OK del dueño a la descarga), 2.9]
spec: AC-7, AC-8 (fichas y 41 parejas), AC-25, AC-26 (fichas), AC-31 (fichas, transiciones, diálogo), AC-20 (reducción) verdes por test; AC-4 a medias: una familia y sin serif ni mono, pero la fuente aún viene de Google y sin eje de anchura.
issues: sin hacer las capturas de Panel claro/oscuro contra `docs/diseno/capturas/desk-*-panel.png` (No verificado; es comparación a mano del dueño). 2.9 no se marca hasta 2.5. 0.4 (`selector-de-ruta`) sigue abierta en `tasks.md` aunque la fase 2 se ejecutó.

### 2.5 y cierre de la fase 2 — 2026-12-08 (misma sesión)
- 2.5: archivos descargados el 2026-12-08 con el OK del dueño en el chat (los bajó el orquestador, no este agente): `public/fonts/instrument-sans-latin-wdth-normal.woff2` (57 332 bytes, wOF2 de `@fontsource-variable/instrument-sans@5.3.0` vía jsDelivr) y `public/fonts/OFL.txt` (su LICENSE, OFL 1.1). `@font-face` al principio de `global.css` (400–700, 75–100 %, `font-display:swap`, `url(/fonts/…)`); `<link rel="preload" as="font" type="font/woff2" crossorigin>` en `Base.astro` (con `BASE_URL`); fuera los dos `preconnect` y la hoja de Google Fonts.
- Consecuencias del cambio de fuente: en `public/sw.js` sobraba la rama stale-while-revalidate de `fonts.googleapis/gstatic` y su caché `ruta-b1b2-fonts` (quitadas; al activar el SW nuevo esa caché vieja se borra con las demás). En `tests/ui/fixtures.ts` y `landing-offline.spec.ts` sobraba servir vacías las fuentes de Google: ahora cualquier petición a terceros hace fallar el test. CSP: no hay `Content-Security-Policy` ni `font-src` en `docker/nginx/headers.conf`, `netlify.toml` ni el SW; nginx sirve `.woff2` con su tipo por defecto; nada que cambiar.
- 2.4 verde: quitado el `test.fail()` de `fuente.spec` y el `todo` del test de Google Fonts en `fichas.test`. 2.6: el build lleva el woff2 en el esqueleto del SW (19 archivos).

### CP: Fase 2 — Fichas v3, fuente alojada y reglas globales — 2026-12-08
tests: `npm test` 292 pass / 0 fail / 0 todo
build: pass [`npm run test:plan` "Plan correcto en todas las rutas."; `npm run check` (dentro de `build`) 258 archivos, 0 errores, 0 avisos, 0 sugerencias; `npm run build` verde, precache esqueleto 19 archivos · 490 KB (incluye la fuente), contenido 10 · 668 KB]
ui: `npm run test:ui` 319 pass / 2 skip (`recorridoTab` en los móviles, como en la fase 1) / 0 fail; `caracterizacion.spec` 12/12, `datos.spec` 3/3, `fuente.spec` 6/6, `componentes.spec` 9/9, `landing-offline.spec` 3/3
`git diff --stat src/data`: vacío
capturas: Panel 1440×900 claro y oscuro con el alumno ficticio (script de un solo uso fuera del repo) contra `docs/diseno/capturas/desk-{light,dark}-panel.png`. Coinciden fuente (Instrument Sans, titular y cifras estrechas), terracota del botón principal con texto negro y radios de tarjeta y botón. Difieren, como se espera hasta las fases 3–5: el shell (lateral numerado, sin iconos ni grupos), tarjetas sobre el `--surface` viejo (en oscuro #233D4D, más claro que la maqueta), etiquetas en mayúsculas espaciadas, tiles blancos con borde y el chip `warn` en "Writing".
done: [2.1–2.9]
spec: AC-4 (familia única alojada, sin serif ni mono, sin terceros), AC-7, AC-8, AC-20, AC-25, AC-26, AC-31 verdes por test; AC-23 (`src/data` intacto).
issues: `dialogo.ts` quita el `dialog` justo al cerrarlo, así que la salida de 140 ms aún no se ve (fase 3/4). 0.4 (`selector-de-ruta`) sigue abierta en `tasks.md`.

## Fase 3 — Componentes base con todos los estados — 2026-12-08

- 3.1 `tests/ui/componentes.spec.ts`, bloque "componentes base (claro/oscuro)": monta una muestra de cada componente (página de prueba del mismo origen con la hoja del build, ahora con `<meta charset>` y `viewport`) y lee los estilos calculados contra las fichas resueltas en un nodo de prueba. 9 tests por tema y proyecto: botón principal (relleno, texto negro 600, hover solo con puntero fino y sin cambio en táctil, anillo 2 px `--focus` con separación 2 px llegando con Tab, `:active` = `scale(.97)`, desactivado `--bg-muted` + `--ink-3` con opacidad 1, cargando con spinner 16 px + gerundio + `aria-busy`); secundario, discreto, pequeño y los alias `.btn.ghost`/`.btn.small`; campo (hover, foco, desactivado, placeholder `--ink-3`, 16 px, error con borde `--bad`, `aria-invalid` + `aria-describedby` a un mensaje con icono); chips (`ac`, `ok`, `bad`, `warn` neutro sin `data-aviso`) e insignias; tile 28/32 al 87,5 % y tabular; barra de dominio (relleno `--accent`, `.flojo` en `--bad`, marca `::after` al 70 % en `--ink-3`, texto "58 %, floja" entero); fila y fila actual (2 px `--accent` sobre `--accent-soft` sin cambiar de alto); pasos hecho/actual/pendiente; casilla ≥ 44 px; tarjeta, banner con "Reintentar", vacío con acción y esqueleto sin animación; radios por papel; sin sombras salvo el diálogo (`--shadow-dialog`); terracota solo en el botón principal. Rojo: 54/54 (los 9 de movimiento seguían verdes).
- Nombres: `.btn` (principal), `.btn.sec`, `.btn.q`, `.btn.pe` (los de las variantes v3); `.campo` + `.campo-err`; `.ic` (icono de línea); `.chip.ac` y `.chip[data-aviso]`; `.banner`, `.vacio`, `.esqueleto`. Se reutilizan los que ya usan las vistas: `.tile`, `.meter`/`.bar`, `.fila`, `.stepcard`/`.stepn`, `.task`, `.card`, `.badge`.
- 3.2 Botones en `global.css` según §5; hover dentro de `(hover:hover) and (pointer:fine)`; `.btn.ghost` y `.btn.small` quedan como alias de `.sec` y `.pe` (y `.chip.a` de `.chip.ac`, `.fila[aria-pressed]`/`.on` de la fila actual) hasta 8.3. `:focus-visible` global pasa a `--focus` y deja de cambiar el radio del control (antes forzaba `--r-sm`).
- 3.3 Resto de componentes. `.chip.warn` sin `data-aviso` queda neutro (AC-27): afecta al chip "Guardada" de `ai.ts`. `button.chip` (cuota de IA) lleva borde `--border-control`. El diálogo pasa de `--shadow` a `--shadow-dialog`. `.bar > i` pasa a `--accent` sin sombra interior en toda la app.
- 3.4 Test en el bloque "resaltes sin terracota": `mark`, `.hl`, `.progline i.c` y, por el mismo AC-3, `.reto .goalbar i`, `.ses-barra i`, `.pista` y `.guion p.viva`. Rojo 2/2 → petróleo (`--accent-soft`/`--accent-ink`, el día en curso con borde 2 px `--accent`). La leyenda de la franja de días en `Panel.astro` se ajusta al nuevo cuadro "en curso". `--fill` queda solo en las fichas y en `.btn`.

### CP: Fase 3 — Componentes base — 2026-12-08
tests: `npm test` 292 pass / 0 fail / 0 skip / 0 todo
build: pass [`npm run test:plan` "Plan correcto en todas las rutas."; `astro check` (dentro de `npm run build`) 258 archivos, 0 errores, 0 avisos, 0 sugerencias; precache esqueleto 19 archivos · 492 KB, contenido 10 · 668 KB]
ui: `npm run test:ui` 379 pass / 2 skip (`recorridoTab` en los móviles, como antes) / 0 fail; `caracterizacion.spec` + `datos.spec` 15/15; `componentes.spec` 69/69
`git diff --stat src/data`: vacío
done: [3.1–3.5]
comparación con `direccion-v3.md` §5: capturas 1440 px claro y oscuro de la página de componentes (script de un solo uso fuera del repo, fondo `--bg` como la zona de contenido). Reposo, desactivado, cargando, vacío, error, fila y paso actuales y foco del botón principal coinciden con la tabla; hover y pulsado no se ven en una captura estática: los cubre el test. No verificado a ojo: hover en táctil real, lector de pantalla.
crítica (`design:design-critique` sobre las capturas):
- Medio: el botón discreto (`.btn.q`) solo se distingue del texto por el tono (petróleo #233D4D frente a negro en claro); sin subrayado ni otra forma. La tabla §5 lo define así; decide la dueña (la landing ya subraya su `.l-btn-quiet`).
- Medio: en claro, tile, botón desactivado y esqueleto usan `--bg-muted`, igual que el `--paper` del cuerpo actual: sobre el fondo de hoy (Panel) los tiles pierden su caja hasta que la fase 4 ponga la zona de contenido en `--bg`.
- Bajo: el ✓ del paso hecho es un carácter, no el icono de línea de §5 (marcado de `plan.ts`, fase 5); los iconos de error/banner esperan al sprite (R-9, fase 4).
- Bajo: el carril de la barra (`--bg-muted` sobre blanco) es muy suave; el dato lo llevan el relleno, la marca y el texto. Contraste carril/fondo no medido.
- Bien: una sola mancha terracota; fila y paso actuales se leen por forma; desactivado sin opacidad; oscuro coherente; sombra solo en el diálogo.
spec: AC-3 y AC-5 (componentes), AC-9, AC-10, AC-11, AC-25 a AC-28 verdes por test sobre componentes; en las vistas se comprueban en fases 5–7.
issues: `plan.ts` (cuadrícula de 120 días) aún pinta el día de hoy con `--fill`/`--on-fill` en un `style` en línea (AC-3, fase 7). `.fc`, `.ses-cuerpo` y `.toast` siguen con `--shadow` (AC-5, vistas). La barra de dominio de Panel ya lleva la marca del 70 % pero aún sin el texto de estado ni la frase que la explica (fase 5). El `@font-face` con `url(/fonts/…)` absoluta no se tocó: No verificado si Vite le antepone `base` (hoy `base` no está puesto).
