# Rediseño limpio — Tareas

Fuente: `specs/rediseno-limpio/spec.md` y `plan.md`. Referencia visual: `docs/diseno/maqueta-rediseno.html`. Progreso de cada sesión en `specs/rediseno-limpio/progress.md` (lo crea la tarea 0.1).

> **Re-plan 2026-12-08 — dirección v3.** Referencias visuales nuevas: `docs/diseno/variantes/variante-b-reloj.html` (Hoy), `variante-a-sesion.html` (columna lateral de Hoy en escritorio) y `variante-c-cuaderno.html` (Vocabulario); reglas de detalle en `docs/diseno/direccion-v3.md`. Criterios AC-25 a AC-50 del spec y sección "Dirección v3 (enmienda 2026-12-08)" del plan. Las tareas hechas (`[x]`) y la 1.6 en curso no cambian. Las pendientes se reordenan así: fichas y fuente alojada → componentes base con todos los estados → navegación → Hoy → Vocabulario → resto de vistas, una a una → móvil y limpieza → cierre. Cada fallo real de la crítica va dentro de la tarea de su vista, con su test en rojo antes del arreglo. **Ninguna tarea de implementación (fase 2 en adelante) empieza antes de que `cuenta-y-perfil` esté confirmado en git (0.7)**: comparte `global.css`, `index.astro`, `nav.ts` y `main.ts`.
>
> Numeración anterior → nueva: 0.x, 1.x y 2.x conservan su número (2.x con los valores v3). Navegación 3.0–3.16 → **4.0–4.16** (mismo contenido y mismo sufijo). Componentes 4.1–4.5 → **3.1–3.5**. Vistas maquetadas 5.1–5.7 → sustituidas por las fases **5 (Hoy)** y **6 (Vocabulario)**. Resto de vistas 6.1–6.9 → fase **7**, una vista por tarea (6.8 → 7.15). Móvil y limpieza 7.1–7.4 → **8.1–8.4**. Cierre 8.1–8.4 → **9.1, 9.3, 9.4, 9.5** (9.2, responsive, es nueva).

Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[P]` paralelizable con las otras `[P]` de su fase (archivos disjuntos) · `[C]` punto de control · **[AUT]** necesita autorización explícita del dueño · **[DEC]** espera una decisión del dueño (plan, "Decisiones para el dueño").

Reglas:
- Test primero: cada "Test" se escribe, se ejecuta y se ve fallar antes de su "Implementar". Las tareas de **caracterización** son la excepción: fijan lo que ya hace la app y deben pasar en verde desde el principio.
- Unitarios con `node:test` en `tests/*.test.mts` (entran en `npm test`). Navegador con Playwright en `tests/ui/*.spec.ts` (`npm run test:ui`, contra `astro preview` del build).
- Comandos de punto de control (`.claude/CLAUDE.md`): `npm test`, `npm run test:plan`, `npm run check`, `npm run build`; desde la fase 1, también `npm run test:ui`.
- En cada `[C]`: suites y build en verde, `git diff --stat src/data` vacío, marcas de tareas revisadas, criterios del spec de la fase comprobados y resultado anotado en `progress.md`.
- `src/styles/global.css` es un solo archivo: ninguna tarea que lo edite es `[P]`.
- Orden con otras features: `specs/ORDEN.md` y la tabla "Dependencias y orden" del plan. Tras BES 6.2 las rutas `src/…` pasan a `frontend/src/…`.
- (2026-12-08) Fallos de la crítica: el test que lo reproduce se escribe y se ve fallar contra la app actual antes de tocar el código; el id del hallazgo (A5, J2, J3, A2, A1, J7, K2) va en el nombre del test.

## Fase 0 — Requisitos previos

- [x] 0.1 Línea base: `npm test`, `npm run test:plan`, `npm run check`, `npm run build` en verde; anotar números (tests, avisos de `check`, tamaño del esqueleto que imprime `precache`) en `progress.md`.
  - Archivos: `specs/rediseno-limpio/progress.md`.
- [x] 0.2 **[DEC]** Aprobación de la maqueta (`docs/diseno/maqueta-rediseno.html` + `docs/diseno/capturas/`, terracota #C2703F) y respuesta a las dos preguntas abiertas del spec (uso del terracota; Mi seguimiento en "Atajos"). Sin ella no empieza la fase 2.
- [x] 0.3 **[AUT]** OK del dueño a la dependencia `@playwright/test` (versión exacta) con navegador Edge local (plan R-1, R-2). Sin él no empieza la fase 1.
- [ ] 0.4 Dependencia: `selector-de-ruta` cerrado (toca `dom.ts`, `Base.astro`, `global.css`, `dialogo.ts`). Sin él no empieza la fase 2; la fase 1 sí.
- [x] 0.5 [C] Punto de control: línea base, decisiones y dependencias anotadas en `progress.md`.
- [x] 0.6 **[DEC]** (2026-12-08) Dirección v3: Hoy = variante B con el contexto lateral de A; Vocabulario = variante C; los 7 ajustes de `direccion-v3.md` aceptados (`.agentflow/DECISIONS.md`, "Rediseño v3: variante y ajustes"). Quedan v3-1 a v3-4 del spec con opción recomendada.
- [x] 0.7 Dependencia (2026-12-08): `cuenta-y-perfil` confirmado en git (00c22b0) (hoy sus cambios en `src/styles/global.css`, `src/pages/index.astro`, `src/scripts/nav.ts` y `src/scripts/main.ts` están sin confirmar en `redesign/ui`). Sin ella no empieza ninguna tarea de la fase 2 en adelante; la fase 1 sí.

## Fase 1 — Suite de interfaz (la que comparten todas las features)

- [x] 1.1 Instalar `@playwright/test` con versión exacta (≥ 2 semanas publicada) en `devDependencies`; script `"test:ui": "playwright test"`; `playwright.config.ts` con `webServer` (`npm run build:fast` + `astro preview --port 4329`), `channel: "msedge"` en local, proyectos escritorio 1440×900, móvil 375×812 (`isMobile`, `hasTouch`) y móvil 320×640; `testDir: tests/ui`. Anotar versión y motivo en `progress.md`.
  - Archivos: `package.json`, `package-lock.json`, `playwright.config.ts`.
- [x] 1.2 Test (falla primero): `tests/contraste.test.mts` — `ratio("#000000", "#C2703F")` = 5,68 ± 0,01; `ratio("#FFFFFF","#FFFFFF")` = 1; acepta `rgb()`/`rgba()` opacos y rechaza los translúcidos con error explícito.
  - Archivos: `tests/contraste.test.mts`.
- [x] 1.3 Implementar `tests/ui/util/contraste.ts` (luminancia WCAG 2.x pura, exportable a `node:test`) + `contrasteDeNodo(page, locator)` que resuelve el fondo opaco efectivo.
  - Archivos: `tests/ui/util/contraste.ts`.
- [x] 1.4 [P] Implementar utilidades de página con su propio spec de prueba (`tests/ui/util.spec.ts` sobre una página `data:` mínima: una con desbordamiento y otra sin él; un botón de 40 px y otro de 44 px; un `h1[tabindex=-1]`): `sinScrollHorizontal`, `dianas44`, `focoEnH1`, `recorridoTab`.
  - Archivos: `tests/ui/util/layout.ts`, `tests/ui/util/foco.ts`, `tests/ui/util.spec.ts`.
- [x] 1.5 [P] `tests/ui/fake-api.ts` (rutas `/api/**`: sesión con cuentas apagadas, cuota, progreso 404, todo lo demás 404 con registro) y `tests/ui/fixtures.ts` (test extendido: tema claro/oscuro por `colorScheme`, carga opcional de `tests/fixtures/progreso-local-real.json` en `localStorage` antes de navegar, fallo si hay errores de consola o peticiones no simuladas).
  - Archivos: `tests/ui/fake-api.ts`, `tests/ui/fixtures.ts`.
- [x] 1.6 Fixture de interfaz (2026-12-08: el dueño eligió un alumno **generado y ficticio**, sin datos reales; sustituye al "Exportar copia" anonimizado): `tests/fixtures/alumno-ficticio.mts` (generador determinista: semilla fija, contenido real de la ruta B1 → B2, "hoy" fijo en `HOY_FIXTURE` = 2026-12-08T15:00Z) escribe `tests/fixtures/progreso-alumno-ficticio.json` (forma de `AppState`, la misma que exporta Ajustes). `tests/alumno-ficticio.test.mts` vigila que el JSON esté al día y tenga la forma de `state.ts`. En la suite: `test.use({ progresoReal: true })` (siembra el progreso, un marcador de cuenta local y fija el reloj de la página en `HOY_FIXTURE`); `test.use({ cuentaLocal: true })` para entrar con progreso vacío. Donde otras tareas dicen `progreso-local-real.json` del rediseño, léase este fixture.
  - Archivos: `tests/fixtures/alumno-ficticio.mts`, `tests/fixtures/progreso-alumno-ficticio.json`, `tests/alumno-ficticio.test.mts`, `tests/ui/fixtures.ts`, `tests/ui/fake-api.ts`.
- [x] 1.7 Caracterización (verde desde el principio): `tests/ui/caracterizacion.spec.ts` — en la app **actual**, con y sin el progreso del alumno ficticio, abrir cada una de las vistas (19 desde `cuenta-y-perfil`) por su ítem del menú: existe su `h1`, no hay errores de consola, y las cifras del Panel (días hechos, tarjetas para hoy, dominio por destreza) coinciden con las del fixture. Esta prueba no se edita durante el rediseño salvo para cambiar selectores, y cada cambio de selector se anota.
  - Archivos: `tests/ui/caracterizacion.spec.ts`, `tests/ui/util/vistas.ts`.
  - (2026-12-08) Anotar además, por cada paso del día abierto, a dónde lleva su botón (vista, pestaña y parámetros): 5.7 lo compara con la tarjeta "Ahora".
- [x] 1.8 Caracterización de datos: `tests/ui/datos.spec.ts` — con el fixture cargado, recorrer las 19 vistas y comparar `localStorage` antes/después (claves y valores; solo `theme` puede cambiar si se pulsa el tema). (AC-22)
  - Archivos: `tests/ui/datos.spec.ts`.
- [x] 1.9 Documentar la suite para otras features: comando, carpeta, cómo se sirve el build, utilidades y cómo ampliar `fake-api.ts` (sección "Suite de interfaz" en `progress.md`; `landing-y-acceso` 0.2 la lee).
  - Archivos: `specs/rediseno-limpio/progress.md`.
- [x] 1.10 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui` en verde (la app aún no ha cambiado); avisar a `landing-y-acceso` de que su 0.2 está desbloqueada.

## Fase 2 — Fichas v3, fuente alojada y reglas globales

Bloqueada por 0.4 y 0.7.

- [x] 2.1 Test (falla primero): `tests/fichas.test.mts` — lee los bloques de fichas de `src/styles/global.css` (`:root`, oscuro por `prefers-color-scheme` y `[data-theme="dark"]`) y comprueba: los valores de la tabla "Color (papeles)" del spec; `--fill` = #C2703F y `--fill-hover` = #B3652F en los dos temas, `--on-fill` = #000000; **v3**: `--r-lg` 12px, `--r-md` 8px, `--r-sm` 6px, `--r-pill` 999px y ningún `--r-xs`; `--t-stat` = `600 28px/32px`; `--d-exit` = 140ms junto a `--d-fast` 120ms, `--d-base` 160ms, `--d-slow` 200ms; cada una de las **41** parejas de la tabla de contraste del spec ≥ su mínimo; los tres bloques oscuros son idénticos entre sí. (AC-7, AC-8, AC-25, AC-26, AC-31)
  - Archivos: `tests/fichas.test.mts`.
- [x] 2.2 Implementar las fichas en `global.css`: `--fill` de #FE7F2D a **#C2703F** y `--fill-2` (#E96C17) por `--fill-hover` **#B3652F** (con alias `--fill-2: var(--fill-hover)` hasta 8.3), más el resto de fichas de la maqueta (`--bg-muted`, `--bg-hover`, `--bg-active`, `--ink-2/3`, `--nav-active-ink`, `--border-control`, `--ok/warn/bad` y sus suaves, `--focus`, `--scrim`, `--shadow-dialog`) y la escala, espaciado, radios y movimiento **con los valores v3** del plan ("Fichas: cambio exacto").
  - Archivos: `src/styles/global.css`.
- [x] 2.3 Test (falla primero): en `tests/fichas.test.mts` — ningún hex/`rgb(` fuera de los bloques de fichas en `global.css`, `src/components/**`, `src/layouts/**` y `src/scripts/**` (principio 10); ninguna referencia a `Newsreader`, `Azeret`, `--f-display`, `--f-mono` ni `fonts.googleapis`/`fonts.gstatic`; cero `alert(` en `src/scripts`; **v3**: todo `border-radius` de `global.css` es `0` o `var(--r-*)`; ninguna `transition: all` ni transición de `width`/`height`. (AC-4, AC-12, AC-25, AC-31)
  - Archivos: `tests/fichas.test.mts`.
- [x] 2.4 Test (falla primero): `tests/ui/fuente.spec.ts` — con la red a terceros bloqueada, `document.fonts.check('600 16px "Instrument Sans"')` es verdadero tras cargar; el `font-family` calculado de `body`, `h1` y botones empieza por "Instrument Sans"; `font-stretch` de `h1` y `h2` = 87,5 %. (AC-4)
  - (2026-12-08) Visto en rojo (sin fuente alojada `check` daba verdadero sin ninguna cara cargada: el test exige además una `FontFace` cargada); verde tras 2.5.
  - Archivos: `tests/ui/fuente.spec.ts`.
- [x] 2.5 Implementar la fuente alojada (descarga autorizada el 2026-11-06, ver `progress.md` 0.3): descargar una vez `instrument-sans-latin-wdth-normal.woff2` de `@fontsource-variable/instrument-sans@5.3.0` (jsDelivr) y su `LICENSE` (OFL 1.1) a `public/fonts/`; `@font-face` con `font-weight:400 700` y `font-stretch:75% 100%` en `global.css`; `<link rel="preload" as="font" crossorigin>` en `Base.astro`; quitar los `<link>` de Google Fonts.
  - Archivos: `public/fonts/instrument-sans-latin-wdth-normal.woff2`, `public/fonts/OFL.txt`, `src/styles/global.css`, `src/layouts/Base.astro`.
- [x] 2.6 Test (falla primero) + implementar: el woff2 entra en el esqueleto del precache (test de clasificación de `scripts/precache-lib.mts` si existe; si no, sobre la lista de salida de `precache.mts`).
  - Archivos: `scripts/precache.mts` (o `scripts/precache-lib.mts`), `tests/precache.test.mts`.
- [x] 2.7 Sustituir los 57 usos de `--f-display`/`--f-mono` por la escala de Instrument Sans (`--t-*`, `font-stretch:87.5%` en titulares y cifras, `tabular-nums` en cifras) y los radios viejos por las fichas v3. Solo CSS y clases; 2.3 pasa a verde.
  - Archivos: `src/styles/global.css`, `src/components/**/*.astro` donde haya `style` con esas variables.
- [x] 2.8 Test (falla primero) + implementar movimiento global: `tests/ui/componentes.spec.ts` (bloque "movimiento") — con `reducedMotion: "reduce"`, `transition-duration` y `animation-duration` 0 en botón, diálogo y hoja, spinner sin rotación; sin reducción, la salida del diálogo dura `--d-exit` (140 ms) y su entrada 200 ms. (AC-20, AC-31)
  - Archivos: `tests/ui/componentes.spec.ts`, `src/styles/global.css`.
- [x] 2.9 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `caracterizacion.spec` y `datos.spec` en verde; `git diff --stat src/data` vacío; capturas de Panel claro/oscuro a mano contra `docs/diseno/capturas/desk-*-panel.png` (solo color, fuente y radios: el shell aún no cambió); anotar.

## Fase 3 — Componentes base con todos los estados (antes fase 4)

Los componentes se prueban montando su marcado con `page.setContent` y la hoja `global.css` del build (página solo de test, no se publica; cambia el "sobre vistas reales" del plan porque las vistas aún no tienen la piel nueva). Las vistas comprueban después que los usan.

- [x] 3.1 Test (falla primero): `tests/ui/componentes.spec.ts` — botón principal (`--fill`, texto negro, hover `--fill-hover` solo con puntero fino, foco anillo 2 px `--focus` con separación 2 px, `:active` escala 0,97, desactivado `--bg-muted` + `--ink-3` sin opacidad, cargando con spinner 16 px + gerundio + `aria-busy`); secundario y discreto con los suyos; campo (hover, foco, desactivado, 16 px, error con borde `--bad`, icono, `aria-invalid` + `aria-describedby`); chip neutro, `chip.ac`, `ok`, `bad` y `warn` solo con `data-aviso`; tile con `--t-stat` 28/32; barra de dominio con relleno `--accent`, marca al 70 % y texto de estado ("58 %, floja"); fila-tarjeta y fila actual (borde 2 px `--accent`, `--accent-soft`, `aria-current`); paso hecho/actual/pendiente por forma (✓ de línea sobre `--ok-soft`, número sobre petróleo, número con borde `--border-control`); casilla dentro de etiqueta de fila ≥ 44 px; tarjeta; banner de error con "Reintentar"; estado vacío con acción; esqueleto `--bg-muted` sin brillo con `aria-busy`; radios según su papel; `box-shadow` none salvo el diálogo. (AC-2, AC-3, AC-5, AC-9, AC-10, AC-11, AC-25 a AC-28)
  - Archivos: `tests/ui/componentes.spec.ts`.
- [x] 3.2 Implementar botones (principal, secundario, discreto, pequeño) en `global.css`, con alias de clases viejas (`.btn.ghost`, `.btn.small`) hasta 8.3.
  - Archivos: `src/styles/global.css`.
- [x] 3.3 Implementar campo, chip (con `chip.ac` y `[data-aviso]` para `--warn`), insignia, tile, barra de dominio (marca 70 % y texto), fila-tarjeta y fila actual, paso, casilla en etiqueta, tarjeta, banner de error, estado vacío y esqueleto.
  - Archivos: `src/styles/global.css`.
- [x] 3.4 Test (falla primero) + implementar: `mark`/`.hl` y `.progline i.c` dejan de usar `--fill` (petróleo), como decidió el dueño en 0.2 (terracota solo en el botón principal). (AC-3)
  - Archivos: `tests/ui/componentes.spec.ts`, `src/styles/global.css`.
- [x] 3.5 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `git diff --stat src/data` vacío; comparar la página de componentes con la tabla de estados de `direccion-v3.md` §5 (claro y oscuro); `design:design-critique`; anotar.

## Fase 4 — Shell y navegación (reescrita el 2026-11-18; antes fase 3, renumerada el 2026-12-08)

Sustituye a la fase 3 original (lateral Estudiar/Atajos con pie y cajón móvil; ninguna de sus tareas se había empezado). Fuente: spec "Navegación (2026-11-18)" (AC-N1 a AC-N22, mapa de rutas) y plan "Navegación (enmienda 2026-11-18)". Referencia visual: `docs/diseno/maqueta-navegacion.html` (y el shell de las variantes v3, que lo repite con los radios nuevos). Contenido igual al de las tareas 3.0–3.16; solo cambia el número.

- [x] 4.0 **[DEC]** El dueño aprueba `docs/diseno/maqueta-navegacion.html` y responde D-N1 a D-N5 del spec. Sin ella no empieza 4.4. — 2026-12-08: aprobado por el dueño en el chat, ver `.agentflow/DECISIONS.md` ("Navegación, detalles v3, datos de prueba, selector"); D-N1 a D-N5 como se recomiendan.
- [x] 4.1 Test (falla primero): `tests/rutas.test.mts` — tabla de casos con el mapa de rutas completo del spec (`panel`→`hoy`, `plan`→`hoy`, `uoe`→`gram/uoe`, `mine`→`vocab/mias`, `tutor`→`hoy` + tutor, las 13 que no cambian, `seguimiento`, `perfil`, desconocida y vacía → `hoy`, `auth=…` intacto); `GRUPOS` tiene los 5 grupos en orden con sus ítems; `grupoDe()` de cada vista; cada vista de `GRUPOS` tiene su `<section id="v-…">` (salvo `seguimiento` y `perfil` mientras sus features no existan). (AC-N1, AC-N2, AC-N4)
  - Archivos: `tests/rutas.test.mts`.
- [x] 4.2 Implementar `src/scripts/rutas.ts` (puro, sin DOM) hasta que 4.1 pase.
  - Archivos: `src/scripts/rutas.ts`.
- [x] 4.3 Test (falla primero): `tests/ui/navegacion.spec.ts` (escritorio 1440, claro y oscuro) — hitos con nombre; cinco grupos con etiqueta y separación ≥ 24 px; solo el grupo activo expandido; botones de grupo con `aria-expanded`/`aria-controls`, Enter/Espacio, foco que se queda; ítems de grupos plegados fuera del Tab; grupo plegado con la vista actual marcado y con ", contiene la vista actual"; `aria-current="page"` en el ítem; foco al `h1` al navegar; iconos del sprite sin emoji; sin pie, sin "Reiniciar", sin contador de cuota en el lateral; `/#uoe` y `/#mine` abren la pestaña correcta con `replaceState` (sin crecer `history.length`). (AC-N1 a AC-N6, AC-N16 a AC-N18, AC-6, AC-17, AC-19)
  - Archivos: `tests/ui/navegacion.spec.ts`.
- [x] 4.4 Implementar el lateral: iconos nuevos en el sprite de `Base.astro`; `Rail.astro` con selector de ruta y grupos plegables, **sin `#resetBtn` ni `#themeBtn`** (el listener de `#resetBtn` en `main.ts:103-110` según D-N2; `resetState()` no se toca); `nav.ts` pinta el árbol de `rutas.ts`, `go()` resuelve alias con `replaceState`, `aria-current`, foco al `h1`; arranque y `hashchange` de `main.ts` por `resolverRuta()`.
  - Archivos: `src/layouts/Base.astro`, `src/components/Rail.astro`, `src/scripts/nav.ts`, `src/scripts/main.ts`, `src/styles/global.css`.
- [x] 4.5 Test (falla primero) + implementar las fusiones: Hoy (regiones de `Panel` y `Plan`; desde el 2026-12-08, con las regiones de la estructura de Hoy del plan: principal, contexto y "Tu progreso completo", aún con la piel vieja), Gramática (pestañas Unidades / Use of English) y Vocabulario (pestañas Tarjetas / Mis palabras) con `tablist`, flechas, `aria-selected` y pestaña en la ruta; un solo `h1` por vista; cifras del Panel y pasos del Plan idénticos a la caracterización (1.7, solo selectores actualizados y anotados). Sin cambios en `panel.ts`, `plan.ts`, `grammar.ts`, `uoe.ts`, `vocab.ts`, `mine.ts` salvo el contenedor donde pintan. (AC-N3, AC-21)
  - Archivos: `tests/ui/navegacion.spec.ts`, `src/pages/index.astro`, `src/components/views/{Panel,Plan,Grammar,Uoe,Vocab,Mine}.astro`, `src/scripts/nav.ts`, `src/styles/global.css`.
- [x] 4.6 Test (falla primero) + implementar el lateral contraído: botón Contraer/Expandir con `aria-expanded`; 72 px, iconos con nombre y rótulo al foco/hover, filetes entre grupos, `aria-current`; preferencia en `localStorage["ruta-ui-lateral"]` con `try/catch` (D-N3); contenido a todo el ancho, dos columnas desde 1000 px de área de contenido (consulta de contenedor) en Hoy, Vocabulario y Mi seguimiento. (AC-N7, AC-N8)
  - Archivos: `tests/ui/navegacion.spec.ts`, `src/components/Rail.astro`, `src/scripts/nav.ts`, `src/styles/global.css`.
  - (2026-12-08) Dos columnas hechas y probadas solo en Hoy: Vocabulario no tiene aún regiones que repartir (las trae la fase 6, variante C) y Mi seguimiento no existe (landing-y-acceso fase 8). El tope de "≤ 2 contenedores con borde por columna" de Hoy queda para la fase 5.
- [x] 4.7 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `caracterizacion.spec` (selectores actualizados y anotados) y `datos.spec` en verde (sin claves nuevas en el progreso; `ruta-ui-lateral` es aparte); `git diff --stat src/data` vacío; anotar en `progress.md` el corte de ids de `pulse` (`hoy`).

## Fase 4b — Dirección v4 (decisión del dueño 2026-12-08)

Fuente: `docs/diseno/direccion-v4.md`, AC-51 a AC-55. Va antes de 4.8: la barra superior y el botón de tema se construyen ya con las fichas v4 y con el oscuro por defecto.

- [x] 4b.1 Spec a v4: tablas "Color (papeles)", "Tipografía", "Espaciado", "Radios" y "Tabla de contraste" (41 filas recalculadas + 33 de `direccion-v4.md` §8 = 74), regla de sombras (AC-5 enmendado) y AC-51 a AC-55.
  - Archivos: `specs/rediseno-limpio/spec.md`, `specs/rediseno-limpio/tasks.md`.
- [x] 4b.2 Test (falla primero): `tests/fichas.test.mts` con los valores v4 — `:root` oscuro y `:root[data-theme="light"]` claro contra la tabla de color (resolviendo los alias `var(--…)`), lima `--fill`/`--fill-hover`/`--on-fill`, radios 16/10/6/píldora, escala tipográfica v4, sombras v4 en tarjeta y diálogo, sin `prefers-color-scheme` en `global.css`, las 74 parejas de contraste y todo `font:` con ficha `--t-*` con familia. (AC-51 a AC-54)
  - Archivos: `tests/fichas.test.mts`.
- [x] 4b.3 Implementar fichas v4 en `global.css` (oscuro en `:root`, claro en `[data-theme="light"]`, sin auto-cambio por sistema), escala y aire v4 (cuerpo 17/28, márgenes 48/20, tarjeta 24 con `--shadow`, lateral 280, botón principal con borde `--accent`). Tema: `temaEfectivo()` lee `null` como oscuro (sin reescribir lo guardado), fuera el oyente de `prefers-color-scheme`; Ajustes sigue eligiendo Claro/Oscuro a mano. En `tests/ui/fixtures.ts`, opción `tema` que reproduce la elección explícita del alumno (el claro ya no sale del sistema).
  - Archivos: `src/styles/global.css`, `src/scripts/nav.ts`, `src/scripts/views/settings.ts`, `src/layouts/Base.astro`, `tests/ui/fixtures.ts`.
- [x] 4b.4 Test (falla primero): `tests/ui/vocabulario.spec.ts` (escritorio 1440, alumno ficticio) — (a) en cada fila de mazo el nombre está a la izquierda del chip "N hoy"/"al día" y el chip no se estira; (b) el filtro de familia elegido ("Todas") lleva `aria-pressed="true"`, fondo `--accent-soft`, borde `--accent` y nunca `--fill`. (AC-45, AC-55)
  - Archivos: `tests/ui/vocabulario.spec.ts`.
- [x] 4b.5 Implementar los dos arreglos: `.fila .chip` en la columna 2 (la causa: `grid-row` sin `grid-column` lo mandaba a la columna 1) y filtros de familia como botón secundario con `aria-pressed` y estilo de lo actual.
  - Archivos: `src/styles/global.css`, `src/scripts/views/vocab.ts`.
- [x] 4b.6 Ajustar los tests de interfaz que suponían claro por defecto o colores v3 (`componentes.spec`, `navegacion.spec`, `landing-contenido.spec`, `fuente.spec`) sin aflojar ninguna aserción de comportamiento.
  - Archivos: `tests/ui/*.spec.ts`.
- [x] 4b.7 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `git diff --stat src/data` vacío; capturas 1440×900 de Hoy y Vocabulario (oscuro y claro) con el alumno ficticio contra `docs/diseno/capturas/v4-*.png`; `design:accessibility-review`; anotar en `progress.md`.

## Fase 4c — Paleta A/B (decisión del dueño 2026-12-09)

Fuente: AC-56 y `docs/diseno/direccion-v4.md` §11. Solo valores de color; la acceso (`/bienvenida/`) se rehace en `specs/landing-y-acceso/` (fase 3b).

- [x] 4c.1 Spec a la paleta A/B: nota de cabecera, AC-56, tabla "Color (papeles)" (con `--field` y `--art-*`) y tabla de contraste recalculada (74 + 3 parejas de campo = 77, 0 fallos); `direccion-v4.md` §11.
  - Archivos: `specs/rediseno-limpio/spec.md`, `docs/diseno/direccion-v4.md`.
- [x] 4c.2 Test (falla primero): `tests/fichas.test.mts` — relleno y acento por tema (A: lima con texto `#111111`; B: tinta `#1A1A17` con texto `#F3F0E8`), `--paper` `#18181B`, 77 parejas, `theme-color` y manifiesto `#18181B`. (AC-56)
  - Archivos: `tests/fichas.test.mts`.
- [x] 4c.3 Implementar las fichas A/B en `global.css` (`--field` en los campos), `Base.astro` y `manifest.webmanifest`.
  - Archivos: `src/styles/global.css`, `src/layouts/Base.astro`, `public/manifest.webmanifest`.
- [x] 4c.4 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; capturas `docs/diseno/capturas/v5-*.png`; anotar en `progress.md`.

### 4t — Botón de tema y cuatro temas (decisión del dueño 2026-12-09, AC-57 a AC-63)

Sustituye la parte de **tema** de 4.8–4.9 (interruptor único "Tema oscuro" y Ajustes sin selector): el botón abre un menú de cuatro temas y Ajustes conserva un selector de cuatro. El avatar y la barra superior de 4.8–4.9 siguen pendientes tal cual.

- [x] 4t.1 Spec: nota de cabecera, sección "Tema (2026-12-09)" (AC-57 a AC-63), columna Sepia en "Color (papeles)" y en la tabla de contraste (77 parejas medidas, 0 fallos), AC-N10 y D-N1 marcados como sustituidos.
  - Archivos: `specs/rediseno-limpio/spec.md`, `specs/rediseno-limpio/tasks.md`.
- [x] 4t.2 Test (falla primero): `tests/fichas.test.mts` — bloque `:root[data-theme="sepia"]` con los valores de la columna Sepia, `--fill`/`--accent`/`--focus` `#5E44C4` con `--on-fill` blanco, `--art-1` y `--marca` lila, 77 parejas en los tres papeles; sigue sin `prefers-color-scheme` en `global.css`. `tests/tema.test.mts` (lógica pura de `src/scripts/tema.ts`): valores válidos, prioridad `ruta-b1b2-tema` → `theme` del progreso → nada, valores desconocidos ignorados, `auto` resuelto con el sistema. (AC-57, AC-58)
  - Archivos: `tests/fichas.test.mts`, `tests/tema.test.mts`.
- [x] 4t.3 Implementar fichas sepia en `global.css` y `src/scripts/tema.ts` (tipos, lectura, resolución de Automático, `data-theme`, `theme-color`, oyente del sistema, menú). `S.theme` amplía su tipo sin migración.
  - Archivos: `src/styles/global.css`, `src/scripts/tema.ts`, `src/scripts/state.ts`.
- [x] 4t.4 Test (falla primero): `tests/ui/tema.spec.ts` — en la app, `/bienvenida/` y `/entrar/`: botón de 44 px con nombre "Tema" y `aria-haspopup="menu"`; abre el menú con el foco en la opción marcada; flechas con vuelta, Inicio/Fin, Escape devuelve el foco, clic fuera y Tab cierran; cada tema pone `data-theme` y sobrevive a recargar; Automático sigue a `colorScheme` emulado y cambia en vivo; `data-theme` ya está puesto en el primer pintado (antes de cualquier módulo); `theme-color` sigue a `--paper`; Ajustes con cuatro opciones sincronizadas con el botón; sin scroll horizontal a 320 px. (AC-58 a AC-63)
  - Archivos: `tests/ui/tema.spec.ts`, `tests/ui/fixtures.ts`.
- [x] 4t.5 Implementar `TemaBoton.astro` en el lateral, `/bienvenida/` y `/entrar/`; script de `<head>` en `Base.astro` (fuera los de cada página); `nav.ts` y Ajustes con cuatro opciones; landing y acceso montan el menú escribiendo solo `ruta-b1b2-tema`.
  - Archivos: `src/components/TemaBoton.astro`, `src/components/Rail.astro`, `src/layouts/Base.astro`, `src/pages/bienvenida.astro`, `src/pages/entrar.astro`, `src/scripts/nav.ts`, `src/scripts/views/settings.ts`, `src/scripts/landing/main.ts`, `src/scripts/landing/acceso.ts`, `src/styles/global.css`.
- [x] 4t.6 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; capturas `docs/diseno/capturas/v6-tema-*.png` (Hoy en los cuatro temas a 1366, menú abierto en escritorio y a 390, `/bienvenida/` en sepia); anotar en `progress.md`.

### 4i — Iconos en botones, secciones y avisos (decisión del dueño 2026-12-09, AC-64 a AC-68)

- [x] 4i.1 Spec: nota de cabecera y sección "Iconos (2026-12-09)" (AC-64 a AC-68).
  - Archivos: `specs/rediseno-limpio/spec.md`, `specs/rediseno-limpio/tasks.md`.
- [x] 4i.2 Test (falla primero): `tests/iconos.test.mts` — `icono()` con un documento mínimo devuelve `svg.i` con `aria-hidden="true"`, `focusable="false"` y `use` a `#i-<nombre>`; todo nombre pedido en `src/` a `icono()`/`Icono.astro` existe en `Iconos.astro`; `bienvenida.astro` y `entrar.astro` sin sprite propio. (AC-64, AC-65)
  - Archivos: `tests/iconos.test.mts`.
- [x] 4i.3 Implementar `Iconos.astro`, `Icono.astro` e `icono()`; `Rail.astro`, `/bienvenida/` y `/entrar/` montan el sprite único; `nav.ts` y `landing/comun.ts` usan el ayudante.
  - Archivos: `src/components/Iconos.astro`, `src/components/Icono.astro`, `src/scripts/dom.ts`, `src/components/Rail.astro`, `src/pages/bienvenida.astro`, `src/pages/entrar.astro`, `src/scripts/nav.ts`, `src/scripts/landing/comun.ts`.
- [x] 4i.4 Test (falla primero): `tests/ui/iconos.spec.ts` — en cada vista de `VISTAS`, `/bienvenida/` y `/entrar/`: todo `svg.i` y `svg.l-icon` con `aria-hidden="true"` y `focusable="false"`, todo `use[href^="#i-"]` resuelve a un símbolo, todo botón visible con nombre accesible; antetítulo o `h1` de cada vista con icono; pestañas con icono; fichas de Hoy con icono; botones clave con icono. (AC-66, AC-67)
  - Archivos: `tests/ui/iconos.spec.ts`.
- [x] 4i.5 Implementar los iconos en vistas, botones, avisos y estados vacíos; reglas de tamaño en `global.css`.
  - Archivos: `src/components/views/*.astro`, `src/pages/index.astro`, `src/scripts/views/*.ts`, `src/scripts/pasos.ts`, `src/styles/global.css`.
- [x] 4i.6 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; capturas `docs/diseno/capturas/v7-iconos-*.png`; anotar en `progress.md`.

- [x] 4.8 Test (falla primero): `tests/ui/navegacion.spec.ts` (barra superior) — miga; orden Tutor, tema, avatar; **tema** *(sustituido por 4t, 2026-12-09: el botón de tema ya existe en el lateral; si la barra superior llega, se mueve allí sin cambiar su comportamiento)*: nombre fijo "Tema oscuro", `aria-pressed` según `temaEfectivo()`, pulsar guarda `S.theme` (`"light"`/`"dark"`) en `localStorage` sin recargar y anuncia por la región viva; Ajustes ya no tiene selector de tema (D-N1); **avatar**: inicial (nombre de perfil → correo → icono), `aria-haspopup="menu"`, menú con Mi perfil, Cuenta, Ajustes, separador, Cerrar sesión; flechas con vuelta, Inicio/Fin, Enter/Espacio, Escape devuelve el foco, Tab y clic fuera cierran. (AC-N9, AC-N10, AC-N12, AC-N18)
  - Archivos: `tests/ui/navegacion.spec.ts`.
- [x] 4.9 Implementar barra superior, tema y menú del avatar ("Cerrar sesión" llama a lo mismo que la vista Cuenta; Mi perfil apunta a `#perfil` cuando exista la vista de `cuenta-y-perfil`, sin tocar sus archivos). Quitar el uso de `cycleTheme()` de la interfaz. *(2026-12-09: `temaCard` se queda en Ajustes con cuatro opciones, AC-63.)*
  - Archivos: `src/components/TopBar.astro`, `src/scripts/menu-cuenta.ts`, `src/scripts/nav.ts`, `src/scripts/main.ts`, `src/scripts/views/settings.ts`, `src/pages/index.astro`, `src/styles/global.css`.
- [x] 4.10 Test (falla primero): panel del Tutor — se abre desde todas las vistas sin cambiar de vista; `aria-expanded`/`aria-controls`; foco al campo; escritorio no modal (`complementary`, el contenido sigue enfocable) que empuja o cubre según el ancho; Escape y "Cerrar tutor" devuelven el foco al botón; `/#tutor` abre Hoy con el panel abierto; el contador de créditos está en su cabecera. (AC-N11, AC-N4)
  - Archivos: `tests/ui/navegacion.spec.ts`.
- [x] 4.11 Implementar el panel del Tutor montando el contenido actual de `Tutor.astro`/`tutor.ts` (sin cambiar su lógica) y mover `quotaChip` a su cabecera; el selector de `main.ts:164` apunta al ítem Cuenta del menú.
  - Archivos: `src/components/TutorPanel.astro`, `src/scripts/tutor-panel.ts`, `src/scripts/main.ts`, `src/pages/index.astro`, `src/styles/global.css`.
- [x] 4.12 Test (falla primero): `tests/ui/movil.spec.ts` (375 y 320, claro y oscuro, táctil) — sin lateral; barra superior de una línea (nombre de vista, Tutor icono, tema, avatar); barra inferior `nav[aria-label="Secciones"]` con Hoy, Destrezas, Práctica, Progreso, `aria-current` y marca de forma; Destrezas/Práctica/Progreso abren su hoja modal con foco en el ítem actual, Escape/velo/elegir cierran y devuelven el foco; el menú del avatar añade Recursos y el selector de ruta (D-N4); Tutor modal a pantalla completa; con cada capa abierta `scrollWidth === clientWidth`, dianas ≥ 44, el último elemento de la vista no queda bajo la barra; a 320 px los cuatro textos caben. (AC-N13 a AC-N15, AC-N22)
  - Archivos: `tests/ui/movil.spec.ts`.
- [x] 4.13 Implementar barra inferior y hojas de grupo; Tutor en `dialog.showModal()` por debajo de 960 px.
  - Archivos: `src/components/BottomBar.astro`, `src/scripts/nav.ts`, `src/scripts/tutor-panel.ts`, `src/styles/global.css`.
- [~] 4.14 Test (falla primero) + implementar: contraste de las parejas nuevas (AC-N20) añadidas a la tabla del spec y a `tests/fichas.test.mts`; `contrasteDeNodo` sobre lateral, barra superior, menú, barra inferior y hoja en ambos temas; movimiento reducido (duración 0) en grupo, lateral, panel, menú y hoja, ninguna transición > 200 ms y (2026-12-08) salida de hoja, panel y menú con `--d-exit` 140 ms. (AC-N19 a AC-N21, AC-31)
  - Archivos: `tests/fichas.test.mts`, `tests/ui/componentes.spec.ts`, `specs/rediseno-limpio/spec.md`, `src/styles/global.css`.
- [ ] 4.15 Test (falla primero) + implementar la piel del diálogo de ruta (`dialogo.ts` de SEL sin cambiar su comportamiento): sombra solo aquí, entrada desde escala 0,97 y salida en 140 ms, opciones con `checked` + borde, principal desactivado hasta elegir otra ruta. Se abre desde el lateral (escritorio) y desde el menú del avatar (móvil). (AC-5, AC-9, AC-31)
  - Archivos: `tests/ui/navegacion.spec.ts`, `src/styles/global.css`.
- [ ] 4.16 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `caracterizacion.spec` y `datos.spec` en verde; `git diff --stat src/data` vacío; capturas de la app contra los seis estados de `docs/diseno/maqueta-navegacion.html`; `design:design-critique`, `design:accessibility-review` y `break-ui` (nombre de 40 caracteres, correo sin espacios, 320 px) sobre el shell; anotar.

## Fase 5 — Hoy (variante B + contexto lateral de A)

Fuente: AC-25 a AC-38 y AC-44, AC-46 a AC-50; plan "Hoy: estructura y capas". Necesita 4.5 (regiones de Hoy) y 3.x (componentes).

- [ ] 5.1 Test (falla primero): `tests/reloj.test.mts` — `tramos()` con un día real de `src/data/b1b2` (minutos y nombres iguales a los del plan), con 3 y 5 bloques, con ninguno, algunos y todos los pasos hechos (`ahora` = primer pendiente; ninguno `ahora` si todos hechos), con "0–8" y "0-8", y con un `min` ilegible (ancho igual, texto tal cual); el módulo se importa en Node sin DOM ni `localStorage`. (AC-33, AC-50)
  - Archivos: `tests/reloj.test.mts`.
- [ ] 5.2 Implementar `src/scripts/reloj.ts` (módulo puro, ADR 0005) hasta que 5.1 pase.
  - Archivos: `src/scripts/reloj.ts`.
- [ ] 5.3 Test (falla primero, A5): `tests/ui/sin-null.spec.ts` — en cada vista del shell, con progreso vacío y con el real, ningún nodo de texto visible o accesible es "null", "undefined" ni "NaN" (fuera de contenido `lang="en"`). Debe fallar hoy en Hoy ("Lo que llevas hecho"). (AC-44)
  - Archivos: `tests/ui/sin-null.spec.ts`.
- [ ] 5.4 Arreglar A5 en el origen: no pasar `null` al `append()` nativo en `src/scripts/views/panel.ts:126-133`; buscar con `grep` el mismo patrón (`.append(` con rama a `null`) en `src/scripts/views/` y arreglarlo en la misma tarea; 5.3 en verde en todas las vistas.
  - Archivos: `src/scripts/views/panel.ts` y las vistas que salgan del `grep`.
- [ ] 5.5 Test (falla primero, A2): `tests/ui/primera-visita.spec.ts` — sin ruta elegida (progreso vacío, cuenta local), hay exactamente un `h1` visible y accesible ("¿Por dónde empiezas?"); la vista de debajo está `inert` o sin montar; tras elegir ruta, el foco va al `h1` de Hoy. (AC-47)
  - Archivos: `tests/ui/primera-visita.spec.ts`.
- [ ] 5.6 Arreglar A2: la bienvenida de ruta vuelve `inert` (y oculta al lector) el contenido de la app mientras está abierta, o Hoy no se monta hasta elegir; sin cambiar la lógica de elegir ruta.
  - Archivos: `src/scripts/views/onboarding.ts`, `src/scripts/main.ts`, `src/styles/global.css`.
- [ ] 5.7 Test (falla primero): `tests/ui/vistas-hoy.spec.ts` (escritorio 1440 y 1366, móvil 390×844 y 360×800, claro y oscuro, progreso vacío y real) — encabezado (AC-32); reloj con un segmento por bloque, anchos proporcionales, textos de minutos y `aria-current="step"` (AC-33); tarjeta "Ahora" con la única acción principal y el mismo destino que anotó 1.7 (AC-34); casilla de "hecho" en etiqueta ≥ 44 (AC-48, A1); "Después", "Hecho hoy" con "Repetir <paso>", pie con "Dar el día por terminado" secundario después de los pasos (AC-35); **exactamente un** nodo con fondo `--fill` en día sin empezar y a medias, y ninguno en día terminado (AC-46, J3); dos columnas ≥ 1000 px con ≤ 2 contenedores con borde por columna y el orden de la lateral (AC-36); orden móvil y principal en el primer pantallazo (AC-30, AC-37); región "Tu progreso completo" con lo que sale de Hoy (AC-38); barras de dominio con marca 70 % y texto (AC-28); ninguna `chip` con `--warn` sin `data-aviso` (AC-27); sin iniciales de fila (AC-29); leyenda del calendario sin "Verde"/"Amarillo" y día actual con `aria-current` y borde 2 px (AC-49, J7); título, bloques y minutos iguales a los de `src/data` del día abierto (AC-50, K2); sin "→" en botones; contraste de cada texto visible ≥ 4,5 y bordes ≥ 3.
  - Archivos: `tests/ui/vistas-hoy.spec.ts`.
- [ ] 5.8 Implementar la región principal de Hoy: encabezado con botones de día, reloj (desde `reloj.ts`), tarjeta "Ahora" (principal única, casilla en etiqueta, momento animado del último paso), "Después", "Hecho hoy" y pie. "Mostrar / ocultar significados" y "Dar el día por terminado" dejan de usar `--fill`. Sin cambios en `stepsOf`/`setStep`/`openDay` ni en los destinos de los pasos.
  - Archivos: `src/scripts/views/plan.ts`, `src/components/views/Plan.astro`, `src/pages/index.astro`, `src/styles/global.css`.
- [ ] 5.9 Implementar la región de contexto y "Tu progreso completo": "Qué toca después", "Dominio por destreza" (marca 70 % y texto), hueco "Fuera de la app" (sin borde; no se pinta si no hay enlaces), tiles a 28 px, reto, línea diaria, "Lo que llevas hecho", radar e insignias en "Tu progreso completo" (v3-1); "Consolidar" y lo pendiente en `chip.ac`; sin iniciales. Mismos cálculos.
  - Archivos: `src/scripts/views/panel.ts`, `src/components/views/Panel.astro`, `src/styles/global.css`.
- [ ] 5.10 Arreglar J7: el calendario de las 24 semanas (va a "Tu progreso completo") marca el día actual por forma (borde 2 px `--accent`, `aria-current="date"`) y su leyenda lo dice sin nombres de color; `weekProgress()` no cambia.
  - Archivos: `src/scripts/views/plan.ts`, `src/styles/global.css`.
- [ ] 5.11 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `caracterizacion.spec`, `datos.spec` y `sin-null.spec` en verde; `git diff --stat src/data` vacío; capturas de Hoy a 390×844 y 1440 (claro y oscuro) contra `variante-b-reloj.html` (y la lateral contra `variante-a-sesion.html`); posición medida del botón principal en móvil anotada; `design:design-critique`, `design:accessibility-review` y `break-ui` (título de día más largo de los datos, progreso vacío, día terminado, 999 tarjetas pendientes); anotar.

## Fase 6 — Vocabulario (variante C)

Fuente: AC-39 a AC-43, AC-45, AC-50; plan "Vocabulario: estructura".

- [ ] 6.1 Test (falla primero): `tests/mazos.test.mts` — `grupoDe()` para las 10 familias y para un mazo sin familia (v3-4); `estadoMazo()` da "N para hoy", "Al día" o "Sin empezar"; `filtrar()` con "todos", "hoy" y "sin-empezar" (y lista vacía); `resumenCabecera()` con los mazos reales de B1 → B2 da "11 mazos, …" con la suma de sus tarjetas calculada de `src/data`; el módulo se importa en Node sin DOM ni `localStorage`. (AC-39 a AC-41, AC-50)
  - Archivos: `tests/mazos.test.mts`.
- [ ] 6.2 Implementar `src/scripts/mazos.ts` (módulo puro) hasta que 6.1 pase.
  - Archivos: `src/scripts/mazos.ts`.
- [ ] 6.3 Test (falla primero): `tests/ui/vistas-vocab.spec.ts` (escritorio y móvil, claro y oscuro, progreso vacío y real) — **J2**: cada clase de `#v-vocab` tiene regla en las hojas cargadas, ningún chip más ancho que su contenido, nombre del mazo a la izquierda de su acción (AC-45); encabezado "N mazos, M palabras" y principal "Repasar las N de hoy" con N real, o sin principal y "Al día" con N = 0 (AC-39); filtros con `aria-pressed`, números reales y foco conservado; filtro vacío con estado vacío (AC-40); tabla con `th[scope=colgroup]` en el orden Base / Para sonar natural / Por tipo de palabra, mazo de la semana con `aria-current`, texto y borde, ceros en `--ink-3`, acción por estado y nombre "<Acción> <mazo>" (AC-41); a < 700 px de contenedor filas con "64 palabras, 12 para hoy" y "Cajas: …", sin scroll horizontal a 320 px, dianas ≥ 44, roles de tabla conservados (AC-42); Mis palabras con `lang="en"` y chips (AC-43); principal en el primer pantallazo a 390×844 y 360×800 (AC-30); números iguales a los calculados de `src/data` (AC-50, K2); sin `--warn` en "para hoy" (AC-27); sin "→".
  - Archivos: `tests/ui/vistas-vocab.spec.ts`.
- [ ] 6.4 Implementar Vocabulario › Tarjetas: encabezado y principal, filtros, tabla agrupada con cajas 1–5, filas en móvil; cuentas con el código actual (`dueCards`, `srs`) y agrupación con `mazos.ts`. La sesión de repaso y sus modos no cambian.
  - Archivos: `src/scripts/views/vocab.ts`, `src/components/views/Vocab.astro`, `src/styles/global.css`.
- [ ] 6.5 Implementar Vocabulario › Mis palabras (solo marcado y clases).
  - Archivos: `src/scripts/views/mine.ts`, `src/components/views/Mine.astro`, `src/styles/global.css`.
- [ ] 6.6 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `caracterizacion.spec` y `datos.spec` en verde (el filtro no escribe en el progreso); `git diff --stat src/data` vacío; capturas contra `variante-c-cuaderno.html` a 390×844 y 1440; `design:design-critique`, `design:accessibility-review` y `break-ui` (0 tarjetas, 999 pendientes, nombre de mazo largo, 320 px); anotar.

## Fase 7 — Resto de vistas, una a una

Cada tarea: test de la vista en rojo primero (`tests/ui/vistas-<vista>.spec.ts`: esqueleto de AC-1, como mucho una principal (AC-2) y en el primer pantallazo del móvil (AC-30), estados de AC-10 donde haya datos (esqueleto `aria-busy`, vacío con acción, banner con reintento con la API simulada caída), contraste en claro y oscuro (AC-7, AC-8), radios y chips v3 (AC-25, AC-27), sin iniciales (AC-29), sin "null" (AC-44), sin "→"), después el marcado y las clases; sin cambios de lógica. La comprobación común se escribe en 7.1 como `tests/ui/util/vista.ts` y la reutilizan las demás. Orden con SEL/TUT/C1/RD según `ORDEN.md`.

- [ ] 7.1 Gramática (pestañas Unidades y Use of English). Crea `tests/ui/util/vista.ts`.
  - Archivos: `tests/ui/util/vista.ts`, `tests/ui/vistas-gram.spec.ts`, `src/components/views/{Grammar,Uoe}.astro`, `src/scripts/views/{grammar,uoe}.ts`, `src/styles/global.css`.
- [ ] 7.2 Reading & Listening (incluido el dictado).
  - Archivos: `tests/ui/vistas-input.spec.ts`, `src/components/views/Reading.astro`, `src/scripts/views/{reading,listening,dictation}.ts`, `src/styles/global.css`.
- [ ] 7.3 Writing.
  - Archivos: `tests/ui/vistas-writing.spec.ts`, `src/components/views/Writing.astro`, `src/scripts/views/writing.ts`, `src/styles/global.css`.
- [ ] 7.4 Speaking.
  - Archivos: `tests/ui/vistas-speak.spec.ts`, `src/components/views/Speaking.astro`, `src/scripts/views/speaking.ts`, `src/styles/global.css`.
- [ ] 7.5 Contenido del panel del Tutor.
  - Archivos: `tests/ui/vistas-tutor.spec.ts`, `src/components/views/Tutor.astro`, `src/scripts/views/tutor.ts`, `src/styles/global.css`.
- [ ] 7.6 Prueba rápida.
  - Archivos: `tests/ui/vistas-quiz.spec.ts`, `src/components/views/Quiz.astro`, `src/scripts/views/quiz.ts`, `src/styles/global.css`.
- [ ] 7.7 Simulacro.
  - Archivos: `tests/ui/vistas-mock.spec.ts`, `src/components/views/Mock.astro`, `src/scripts/views/mock.ts`, `src/styles/global.css`.
- [ ] 7.8 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `caracterizacion.spec`, `datos.spec` y `sin-null.spec` en verde; `git diff --stat src/data` vacío; `design:design-critique` y `design:accessibility-review` sobre Simulacro y Writing (las de más estados); anotar.
- [ ] 7.9 Diagnóstico.
  - Archivos: `tests/ui/vistas-diag.spec.ts`, `src/components/views/Diagnostic.astro`, `src/scripts/views/diagnostic.ts`, `src/styles/global.css`.
- [ ] 7.10 Qué examen.
  - Archivos: `tests/ui/vistas-examenes.spec.ts`, `src/components/views/Exams.astro`, `src/scripts/views/exams.ts`, `src/styles/global.css`.
- [ ] 7.11 Cuaderno de errores.
  - Archivos: `tests/ui/vistas-errors.spec.ts`, `src/components/views/Errors.astro`, `src/scripts/views/errors.ts`, `src/styles/global.css`.
- [ ] 7.12 Recursos (antes de RD fase 4, `ORDEN.md`; deja el hueco de enlaces que esa feature rellena).
  - Archivos: `tests/ui/vistas-res.spec.ts`, `src/components/views/Resources.astro`, `src/scripts/views/resources.ts`, `src/styles/global.css`.
- [ ] 7.13 Ajustes y Cuenta: solo accesibles desde el menú del avatar; ningún texto ni campo de "clave propia"/"API key"; sin selector de tema (4.9); sin "Reiniciar" (4.4, AC-N16).
  - Archivos: `tests/ui/vistas-cuenta.spec.ts`, `src/components/views/{Settings,Account}.astro`, `src/scripts/views/{settings,account}.ts`, `src/styles/global.css`.
- [ ] 7.14 Bienvenida de ruta dentro de la app (piel; el arreglo de A2 ya está en 5.6).
  - Archivos: `tests/ui/primera-visita.spec.ts`, `src/scripts/views/onboarding.ts`, `src/styles/global.css`.
- [ ] 7.15 Piel de Mi seguimiento y de la landing para `landing-y-acceso` (antes 6.8): clases de la maqueta (`.skill`, `.spark`, `.facts`, `.prop`, `.decided`, `.l-*`, `.try`, `.ans`, `.fb`, `.gain`, `.sent`, `.banner.warn` con `data-aviso`) en `global.css` con radios v3, con un test de presencia de reglas en `tests/fichas.test.mts`; test de la landing para AC-29 (sin iniciales) y AC-30 (principal en el primer pantallazo). El cambio de marcado de las iniciales de la landing se hace en su archivo respetando el orden de `bienvenida.astro` en `ORDEN.md`. No crea vistas (non-goal). (plan R-10)
  - Archivos: `src/styles/global.css`, `tests/fichas.test.mts`, `tests/ui/landing-v3.spec.ts`, `src/pages/bienvenida.astro` (solo marcado de las filas).
- [ ] 7.16 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `caracterizacion.spec`, `datos.spec` y `sin-null.spec` en verde; `git diff --stat src/data` vacío; `design:design-critique` y `design:accessibility-review` sobre Diagnóstico, Recursos y Cuenta; anotar.

## Fase 8 — Móvil, accesibilidad global y limpieza (antes fase 7)

- [ ] 8.1 Test (falla primero) + corregir: `tests/ui/movil.spec.ts` (amplía el de 4.12) — todas las vistas del shell, la hoja de grupo, el menú del avatar, el Tutor y el diálogo, a 375, 360 y 320 px, claro y oscuro: `scrollWidth === clientWidth`; dianas ≥ 44×44; campos con 16 px; acciones de fila visibles en táctil; principal de cada vista en el primer pantallazo a 390×844 y 360×800. (AC-11, AC-13, AC-16, AC-30)
  - Archivos: `tests/ui/movil.spec.ts`, `src/styles/global.css`.
- [ ] 8.2 Test (falla primero) + corregir: recorrido completo con teclado (`recorridoTab`) de lateral (expandido y contraído) + barra superior + menú del avatar + panel del Tutor + Hoy + Vocabulario + diálogo, sin perder el foco ni caer en el contenido con una capa modal abierta; foco visible en cada parada. (AC-N5, AC-N11, AC-N12, AC-17, AC-18)
  - Archivos: `tests/ui/shell.spec.ts`, `src/scripts/nav.ts`, `src/styles/global.css`.
- [ ] 8.3 Test (falla primero) + limpiar: `tests/fichas.test.mts` exige que no queden el alias `--fill-2` ni las clases viejas de 3.2 ni reglas de `global.css` sin selector vivo en `src/` (lista generada); quitar lo sobrante.
  - Archivos: `tests/fichas.test.mts`, `src/styles/global.css`.
- [ ] 8.4 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; `git diff --stat src/data` vacío; `design:accessibility-review` y `break-ui` sobre el conjunto; anotar.

## Fase 9 — Cierre (antes fase 8)

- [ ] 9.1 Rehacer capturas de la app real (no de la maqueta) en `docs/diseno/capturas/app/` con los mismos nombres `{desk,mob}-{light,dark}-{vista}.png`, desde un spec de Playwright (`tests/ui/capturas.spec.ts`, solo con `CAPTURAS=1`), con el fixture real (contenido real, AC-50).
  - Archivos: `tests/ui/capturas.spec.ts`, `docs/diseno/capturas/app/*.png`.
- [ ] 9.2 Test (falla primero) + corregir: `tests/ui/responsive.spec.ts` — todas las vistas del shell y la landing a 360×800, 390×844, 768×1024, 1366×768 y 1920×1080, claro y oscuro: 0 px de scroll horizontal, un `h1`, principal visible sin desplazar en los dos móviles, dos columnas solo con contenedor ≥ 1000 px.
  - Archivos: `tests/ui/responsive.spec.ts`, `src/styles/global.css`.
- [ ] 9.3 Revisión de supervisores sobre el diff completo: `/code-review` y `/simplify`; `design:design-critique`, `design:accessibility-review` y `break-ui`. Hallazgos altos o críticos vuelven a la tarea que los introdujo (no se parchean aquí) y se re-auditan.
- [ ] 9.4 Marcar los AC del spec cumplidos (AC-1 a AC-50 y AC-N1 a AC-N22) y anotar en `progress.md` cómo se comprobó cada uno.
  - Archivos: `specs/rediseno-limpio/spec.md`, `specs/rediseno-limpio/progress.md`.
- [ ] 9.5 [C] **Build Verification** (final): `npm run build` (incluye `astro check` y precache), `npm test`, `npm run test:plan`, `npm run check`, `npm run test:ui` — todo en verde; `git diff --stat src/data` vacío; `localStorage` del fixture idéntico (`datos.spec`); `master` intacto. Anotar números frente a la línea base de 0.1.

## Resumen

| Fase | Tareas | `[C]` |
|---|---|---|
| 0 Requisitos | 7 | 1 |
| 1 Suite de interfaz | 10 | 1 |
| 2 Fichas v3 y fuente | 9 | 1 |
| 3 Componentes base | 5 | 1 |
| 4 Shell y navegación | 17 | 2 |
| 5 Hoy | 11 | 1 |
| 6 Vocabulario | 6 | 1 |
| 7 Resto de vistas | 16 | 2 |
| 8 Móvil, accesibilidad y limpieza | 4 | 1 |
| 9 Cierre | 5 | 1 |
| **Total** | **90** | **12** |

Hechas: 0.1, 0.2, 0.3, 0.5, 0.6, 1.1–1.5 (10). En curso: 1.6 (bloqueada por el fixture real).

## Dependencias externas

| Tarea | Necesita | De |
|---|---|---|
| 1.x | OK a `@playwright/test` | dueño (0.3, hecho) |
| 1.7, 1.8, 1.10 y todo lo que usa el progreso real | Fixture real | dueño (1.6) |
| 2.x en adelante | Maqueta aprobada | dueño (0.2, hecho) |
| 2.x en adelante | SEL cerrado | `selector-de-ruta` (0.4) |
| 2.x en adelante | `cuenta-y-perfil` confirmado en git | CYP (0.7) |
| 4.4 en adelante | Maqueta de navegación aprobada y D-N1 a D-N5 | dueño (4.0) |
| 4.9 (entrada Mi perfil) | Vista `perfil` | `cuenta-y-perfil` fase 5 (quien llegue segundo a `nav.ts`/`main.ts`/`index.astro` rebasa) |
| 5.x, 6.x | v3-1 a v3-4 (si no hay respuesta, se aplica la opción recomendada) | dueño |
| 7.1–7.7, 7.9–7.12 | Tareas abiertas de SEL/TUT/C1 sobre esas vistas terminadas | `ORDEN.md` |
| 7.12 | Antes de RD fase 4 | `ORDEN.md` |
| 7.15 (marcado de `bienvenida.astro`) | Orden landing-y-acceso → CYP → ZG fase 5 | `ORDEN.md` |

| Otra feature | Necesita de aquí |
|---|---|
| `landing-y-acceso` 0.2 (fases 3–8) | 1.10 (suite lista y documentada) |
| `landing-y-acceso` 0.4 / 3.5 | 0.2 (maqueta aprobada) |
| `landing-y-acceso` en `global.css`, `Base.astro`, `index.astro` | Fases 2 a 4 terminadas; clases de 7.15 |
| `landing-y-acceso` fase 8 (Mi seguimiento) | Región "Tu progreso completo" de 5.9: al crear la vista, se mueve allí (v3-1) |
| `recursos-didacticos` fases 4–5 | 2.2 (fichas) y 7.12 (piel de Recursos); hueco "Fuera de la app" de 5.9 |
