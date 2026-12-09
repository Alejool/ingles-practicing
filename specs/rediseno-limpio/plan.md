# Rediseño limpio — Plan técnico

Fuente funcional: `specs/rediseno-limpio/spec.md` (AC-1 a AC-24). Referencia visual: `docs/diseno/maqueta-rediseno.html` y `docs/diseno/capturas/` (Panel, Plan diario, Vocabulario, Mi seguimiento, landing, hoja de estados; escritorio 1440 px y móvil 375 px, claro y oscuro). Constitución: principios 1 (test primero), 6 (lo guardado no cambia), 7 (contenido intacto), 9 (accesible por construcción) y 10 (colores solo de fichas).

Decisiones del dueño que fija este plan (`.agentflow/DECISIONS.md`, 2026-11-05 "Hazlo todo eso", punto 5, y mensaje del 2026-11-06):
- El rediseño se aplica a **todas** las vistas.
- Ajustes y Cuenta van en el **pie del lateral**.
- El acento es **terracota #C2703F** (hover y pulsado #B3652F), igual en claro y oscuro, con texto negro.
- **Instrument Sans alojada en la app** (sin Google Fonts).
- **Sin clave propia de DeepSeek** en ninguna vista (la quita `landing-y-acceso` fase 6; aquí no se maqueta).
- **Antes de aplicar el rediseño existe una suite de tests de interfaz.**

## Hechos del código (leídos el 2026-11-06)

| Hecho | Dónde | Consecuencia |
|---|---|---|
| Fichas de color en un solo bloque `:root` + oscuro; `--fill:#FE7F2D`, `--fill-2:#E96C17` | `src/styles/global.css:1-50` | El cambio de color es local al bloque de fichas. `--fill-2` pasa a llamarse `--fill-hover` como en la maqueta, con alias temporal hasta que no quede uso. |
| `--fill` se usa hoy también como relleno de barras (`.bar > i`, `.progline i.c`) y en `mark/.hl` | `global.css:91,154,219` | AC-3 lo prohíbe: barras y marca pasan a petróleo (`--accent`). Ver decisión abierta 2 del spec. |
| Tres familias: Newsreader (serif), Instrument Sans y Azeret Mono, desde Google Fonts | `src/layouts/Base.astro:34-38`, `global.css:21-23` | AC-4: queda solo Instrument Sans, servida desde `public/fonts/`. 57 usos de `--f-display`/`--f-mono` a sustituir. |
| Lateral en `Rail.astro` (14 líneas: marca, selector, nav, tema y "Reiniciar") y el menú lo pinta `nav.ts` | `src/components/Rail.astro`, `src/scripts/nav.ts` | El shell nuevo se monta ahí. **Enmendado 2026-11-18:** ya no hay grupos Estudiar/Atajos ni pie; "Reiniciar" no se mueve a Ajustes, se quita de la interfaz (ver "Navegación (enmienda 2026-11-18)"). |
| 18 vistas = 18 `.astro` en `src/components/views/` + su `.ts` en `src/scripts/views/` | árbol de `src/` | Cada vista es un par de archivos disjunto: los tests de vista se pueden escribir en paralelo. El CSS sigue en `global.css` (archivo único: se aplica en serie). |
| Cero `alert(` en `src/scripts` | `grep` | AC-12 se fija con un test de guarda, no hay nada que migrar. |
| No hay suite de interfaz; `npm test` = `node:test` sobre `tests/*.test.mts` | `package.json` | Fase 1 la monta. `tests/ui/*.spec.ts` no casa con el glob de `npm test`: las dos suites no se pisan. |
| Microsoft Edge instalado en la máquina de desarrollo | `C:/Program Files (x86)/Microsoft/Edge/` | Playwright puede usar `channel: "msedge"` sin descargar navegadores. |

## Technical Approach

1. **Suite de interfaz primero (fase 1).** Playwright Test, versión exacta fijada, contra el build servido con `astro preview`. Es **la** suite de interfaz del proyecto: `specs/landing-y-acceso/` (desde su fase 3) y las demás features añaden sus `*.spec.ts` en `tests/ui/` y usan sus utilidades; no montan otra. Antes de tocar estilos se escribe un recorrido de **caracterización** de la app actual (las 18 vistas cargan, sin errores de consola, el progreso guardado no cambia) que debe seguir en verde durante todo el rediseño.
2. **Fichas como datos comprobables.** La tabla de contraste del spec se convierte en un test `node:test` que lee los bloques de fichas de `global.css` y mide cada pareja con la fórmula WCAG. Otro test prohíbe hex/rgb fuera de esos bloques (principio 10) y las familias retiradas.
3. **Fuente alojada.** `instrument-sans-latin-wdth-normal.woff2` de `@fontsource-variable/instrument-sans@5.3.0` (OFL 1.1, ejes wght 400–700 y wdth 75–100) copiado una vez a `public/fonts/` con su licencia, `@font-face` en `global.css`, `preload` en `Base.astro` y entrada en el precache del service worker. No se añade el paquete como dependencia: es un archivo estático.
4. **Shell, componentes y vistas en ese orden**, cada paso con su spec de Playwright escrito antes. Los componentes se prueban dentro de las vistas reales donde aparecen (no hay página de galería en producción).
5. **Sin cambios funcionales verificados**: la caracterización de la fase 1, `npm test`, `npm run test:plan`, y un test de almacenamiento que compara `localStorage` antes y después de recorrer todas las vistas con un progreso real cargado.

## Decisiones

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| R-1 | Playwright Test (`@playwright/test`, versión exacta, devDependency) | Seguir sin suite; Cypress; un script CDP propio | Es la única dependencia nueva. Da contexto limpio por test, emulación de 375/320 px, `prefers-color-scheme`, `prefers-reduced-motion`, teclado real y `page.route` para simular la API. Cypress no maneja varias pestañas (landing AC-6b las necesita). Un script CDP propio (el que se usó para las capturas de la maqueta) no tiene aserciones ni informes. |
| R-2 | Navegador local `channel: "msedge"`; en CI, `npx playwright install chromium` | Descargar navegadores siempre | Sin descarga en la máquina del dueño. La versión del Chromium de CI queda fijada por la de Playwright. |
| R-3 | La suite corre contra `astro preview` del build | Contra `astro dev` | El build es lo que se publica y lo que precachea el service worker; `dev` no tiene SW ni el bundle final. |
| R-4 | API simulada con `page.route` en `tests/ui/fake-api.ts` | Levantar la API real | Determinista, sin coste y sin Docker. El smoke real lo hace `bash start.sh test` cuando lo pide el dueño. `landing-y-acceso` amplía este mismo archivo. |
| R-5 | Contraste medido en dos niveles: fichas (`tests/fichas.test.mts`, `node:test`) y en página (`tests/ui/util/contraste.ts`, colores calculados de los nodos visibles) | Solo revisión manual | AC-7/AC-8 dicen "medido, no estimado". El primero falla rápido; el segundo cubre combinaciones reales. |
| R-6 | Sin `axe-core` | `@axe-core/playwright` | Segunda dependencia; los criterios de este spec (foco, nombres, `aria-current`, `inert`, dianas, scroll) se comprueban con utilidades propias pequeñas. La revisión `design:accessibility-review` cubre el resto en los puntos de control. Revisable si el dueño lo prefiere. |
| R-7 | Barras y "día actual" en petróleo; terracota solo en el botón principal | Terracota también en barras y día actual (como la app hoy) | Lo pide AC-3. Queda como decisión abierta del dueño (spec, Open Questions 2): si se cambia, solo cambian las reglas de `.bar > i` y `.step[data-state=current]` y se añaden las parejas ya medidas. |
| R-8 | `--fill-2` se renombra a `--fill-hover` con alias `--fill-2: var(--fill-hover)` hasta la última vista | Renombrar todo de golpe | Permite migrar vista a vista sin romper las que faltan; la tarea de cierre quita el alias con un test que lo exige. |
| R-9 | Iconos de línea como `<symbol>` en un sprite en `Base.astro` | Librería de iconos | Son ~30 iconos ya dibujados en la maqueta; sin dependencia. |
| R-10 | Mi seguimiento y landing: aquí solo su piel (CSS y estructura de la maqueta); el comportamiento lo implementa `landing-y-acceso` | Implementarlos aquí | Non-goal "añadir vistas"; esas vistas son de otra feature. Este plan deja listas las clases (`.skill`, `.spark`, `.facts`, `.l-*`, `.ans`, `.try`) para que las use. |

## Arquitectura

### Archivos

```
package.json                     + devDependency @playwright/test (exacta) + script "test:ui"
playwright.config.ts             webServer: npm run build:fast && astro preview --port 4329; projects: escritorio 1440, móvil 375 (mobile:true), móvil 320; claro y oscuro por test
tests/ui/util/contraste.ts       luminancia WCAG; contraste de un nodo contra su fondo efectivo; parejas de borde de control
tests/ui/util/layout.ts          sinScrollHorizontal(page), dianas44(page, selector)
tests/ui/util/foco.ts            foco en h1 tras navegar, recorrido Tab, trampa del cajón
tests/ui/fake-api.ts             rutas /api/** simuladas (sesión sin cuentas, cuota, progreso 404) ampliables por otras features
tests/ui/fixtures.ts             test extendido: tema, progreso real cargado en localStorage, registro de errores de consola
tests/ui/caracterizacion.spec.ts recorrido de las 18 vistas en la app actual
tests/ui/shell.spec.ts, componentes.spec.ts, vistas-*.spec.ts, movil.spec.ts, datos.spec.ts
tests/fichas.test.mts            tabla de contraste del spec, sin hex fuera de fichas, familias retiradas (entra en npm test)
tests/fixtures/alumno-ficticio.mts         generador del alumno ficticio (decisión del dueño 2026-12-08: sin datos reales)
tests/fixtures/progreso-alumno-ficticio.json   JSON generado; lo siembra `test.use({ progresoReal: true })`
public/fonts/instrument-sans-latin-wdth-normal.woff2 + public/fonts/OFL.txt
src/styles/global.css            fichas nuevas, @font-face, componentes, shell, vistas
src/layouts/Base.astro           sin Google Fonts; preload de la fuente; sprite de iconos
src/components/Rail.astro        lateral nuevo; topbar y velo móvil
src/scripts/nav.ts               grupos, pie, cajón (inert, Escape, foco), foco al h1
src/components/views/*.astro, src/scripts/views/*.ts   piel de cada vista (markup y clases, sin lógica)
scripts/precache.mts             la fuente entra en el esqueleto
```

### Tokens: cambio exacto en `global.css`

| Ficha | Antes | Después (claro) | Después (oscuro) |
|---|---|---|---|
| `--fill` | #FE7F2D | #C2703F | #C2703F |
| `--fill-hover` (antes `--fill-2`) | #E96C17 | #B3652F | #B3652F |
| `--on-fill` | #000000 | #000000 | #000000 |
| resto | paleta v2 | valores de la tabla del spec | valores de la tabla del spec |

Medido (WCAG 2.x): negro sobre #C2703F 5,68:1; negro sobre #B3652F 4,82:1. #B0622F daría 4,63:1 (aceptable pero más justo); se elige #B3652F.

## Plan de tests (criterio → test)

| AC | Test |
|---|---|
| 1 | `vistas-*.spec`: cada vista tiene miga, un `h1.display`, tarjetas con borde de 1 px |
| 2, 3 | `vistas-*.spec` + `componentes.spec`: como mucho un nodo visible con fondo calculado = `--fill`, y su texto es negro; ningún texto, borde ni icono con color `--fill` |
| 4 | `fichas.test` (sin `--f-display`/`--f-mono`/Newsreader/Azeret ni `fonts.googleapis`) + `componentes.spec` (`document.fonts.check('600 16px "Instrument Sans"')` sin red) |
| 5 | `componentes.spec`: `box-shadow` = none salvo `dialog` |
| 6 | `shell.spec`: iconos son `<svg><use>` del sprite; ningún emoji en botones y menú (regex Unicode `\p{Extended_Pictographic}`) |
| 7, 8 | `fichas.test` (tabla del spec, 35 + 2 parejas) + `contraste.ts` en cada `vistas-*.spec`, claro y oscuro |
| 9 | `vistas-vocab.spec`, `shell.spec`: elegido/actual lleva `aria-current`/`aria-pressed`/`checked` y cambio de borde |
| 10 | `componentes.spec`: estados de botón (hover con ratón, foco con Tab, `:active` escala 0,97, desactivado, `aria-busy`), campo (`aria-invalid` + `aria-describedby`), lista (esqueleto `aria-busy`, vacío con acción, banner con reintento) |
| 11 | `movil.spec` (proyecto móvil, `hasTouch`): acciones de fila visibles sin hover |
| 12 | `fichas.test`: cero `alert(` en `src/scripts` |
| 13 | `movil.spec`: 18 vistas + cajón + diálogo, 375 y 320 px, claro y oscuro, `scrollWidth === clientWidth` |
| 14, 15 | `shell.spec`: topbar < 960 px; cajón con `inert`, foco al ítem actual, Escape y velo cierran y devuelven el foco; redimensionar a escritorio cierra |
| 16 | `movil.spec`: dianas ≥ 44×44; campos con `font-size` 16 px |
| 17, 18, 19 | `shell.spec`, `vistas-vocab.spec`: foco al `h1` sin anillo; filtros conservan el foco; nombre accesible contiene el texto visible |
| 20 | `componentes.spec` con `reducedMotion: "reduce"`: duraciones 0, spinner estático |
| 21 | `npm test` y `npm run test:plan` sin cambios + `caracterizacion.spec` en verde de principio a fin |
| 22 | `datos.spec`: con `progreso-alumno-ficticio.json` cargado, recorrer las 19 vistas y comparar `localStorage` (claves y valores) antes/después; sin escrituras nuevas salvo `theme` |
| 23 | `git diff --stat src/data` vacío en cada punto de control |
| 24 | Build Verification |

## Dependencias y orden con otras features

| Feature | Relación | Regla |
|---|---|---|
| `landing-y-acceso` | Usa la suite de la fase 1 (su tarea 0.2) y la maqueta aprobada (su 0.4); toca `Base.astro`, `index.astro`, `global.css` | Su fase 3 empieza cuando este plan cierra su fase 1 (suite) y la maqueta está aprobada. En los archivos compartidos entra **después** de la tarea del rediseño que los toca (fases 2–3 aquí). Amplía `tests/ui/fake-api.ts`, no lo duplica. |
| `selector-de-ruta` | `dom.ts`, `Base.astro`, `global.css`, `dialogo.ts` | Las fases 2+ de este plan van después de SEL cerrado (`specs/ORDEN.md`). La fase 1 no toca esos archivos y puede empezar ya. |
| `tutor-contextual`, `ruta-b2-c1` | `global.css`, vistas `grammar/uoe/quiz/mock/plan` | Este plan entra en cada vista después de sus tareas abiertas sobre ella (tabla de `ORDEN.md`); solo cambia markup y clases. |
| `backend-separado` fase 6 | Mueve `src/` a `frontend/src/` | Si ocurre antes, las rutas de `tasks.md` se actualizan en BES 6.5; la suite vive en `tests/ui/` y se mueve con el front. |
| `harness-alumno` | Monta su isla en Mi seguimiento / Cuenta | Solo piel aquí; no se toca `backend/` ni `specs/harness-alumno/`. |

## Cambios respecto al spec

| Spec | Cambio | Motivo |
|---|---|---|
| Alcance "18 vistas" | Vistas del shell (18 + Mi seguimiento cuando la construya `landing-y-acceso`) + landing fuera del shell | Decisión del dueño y spec de `landing-y-acceso`. |
| AC-24 | Se añaden `npm test`, `npm run check` y `npm run test:ui` | `.claude/CLAUDE.md` y la decisión de la suite de UI. |
| Dependencias | La suite la monta esta feature y la comparte | Evita una segunda suite en `landing-y-acceso`. |

## Navegación (enmienda 2026-11-18)

Fuente: spec, sección "Navegación (2026-11-18)" (AC-N1 a AC-N22, mapa de rutas, decisiones del dueño del 2026-11-18). Referencia visual: `docs/diseno/maqueta-navegacion.html` (estados: lateral expandido y contraído, grupo desplegado con ítem actual, menú del avatar, panel del Tutor, tema claro/oscuro, móvil 375 px con barra inferior y hoja de grupo). Sustituye en lo que choque a la fase 3 original (lateral con grupos Estudiar/Atajos y cajón móvil).

### Hechos del código (leídos el 2026-11-18)

| Hecho | Dónde | Consecuencia |
|---|---|---|
| `MODULES` es una lista plana de 18 `[id, número, etiqueta]`; `buildNav()` pinta un botón por módulo en `#nav`; `go(id)` repinta, alterna `.view.on`, pone `aria-current` y escribe `location.hash = id` | `src/scripts/nav.ts:9-41` | La lista pasa a ser un árbol de grupos (datos puros, testeables con `node:test`). `go()` resuelve alias antes de todo lo demás. |
| Arranque: `go(MODULES.some(…) ? initial : "panel")`; `hashchange` solo navega si el id está en `MODULES` | `src/scripts/main.ts:152-153, 203-206` | Ambos pasan por `resolverRuta()`; si no, `#uoe` o `#mine` abrirían Hoy. |
| Llamadas internas: `go("plan")` ×4, `go("cuenta")` ×5, `go("ajustes")` ×4, `go("mine")` ×2, `go("panel")`, `go("vocab")` | `panel.ts`, `diagnostic.ts`, `settings.ts`, `vocab.ts`, `ai.ts`, `account.ts`, `reading.ts`, `tutor.ts`, `main.ts` | Siguen funcionando por alias; se migran a la ruta nueva en la tarea de su vista, sin prisa. |
| **"Reiniciar"**: botón `#resetBtn` en el pie del lateral, y su listener (con `confirm()`) llama a `resetState()`, `applyTheme()`, `refreshAi()`, `repintarTodo()` | `src/components/Rail.astro:12`, `src/scripts/main.ts:103-110`, `src/scripts/state.ts:168` (`resetState`) | Se quita el botón del marcado. `resetState()` se queda (non-goal). El listener queda sin botón: D-N2. No hay "Reiniciar" en Ajustes hoy; los de `reading.ts:444` y `listening.ts:197` son de las preguntas de un texto y no se tocan. |
| Botón de tema `#themeBtn` en el pie: `cycleTheme()` recorre `null → light → dark`; Ajustes tiene un `radiogroup` de 3 opciones (`temaCard`) | `Rail.astro:11`, `main.ts:88-101`, `nav.ts:85-90`, `settings.ts:36-90` | El icono usa `setTheme()` con el contrario de `temaEfectivo()`. `cycleTheme()` y `temaCard` se retiran de la interfaz (D-N1). `S.theme` mantiene clave y valores. |
| Contador de cuota `quotaChip` se añade a `.railfoot` | `main.ts:180-195` | Pasa a la cabecera del panel del Tutor (mismo nodo, otro contenedor). |
| `main.ts:164` busca `#nav button[data-go="cuenta"] span:last-child` para renombrar Cuenta a "Tu cupo" | `main.ts:162-166` | El selector apunta ahora al ítem del menú del avatar (`[data-go="cuenta"]` se conserva como atributo). |
| `cuenta-y-perfil` añade el módulo `perfil` ("18 · Mi perfil") a `MODULES` en su fase 5 | `specs/cuenta-y-perfil/plan.md:103` | Mi perfil entra en el menú del avatar. No se tocan sus archivos: si su fase 5 llega antes, la tarea 3.N2 solo lo recoloca en el árbol; si llega después, CYP lo añade al árbol en vez de a la lista plana. |
| `.view` con `max-width:1040px` en la maqueta aprobada | `docs/diseno/maqueta-rediseno.html:94` | El tope se quita (AC-N8); se mantiene `max-width:72ch` en párrafos. |
| `anotarVisita(id)` registra el id del módulo | `src/scripts/pulse.ts` vía `nav.ts:22` | Recibe el id **canónico** nuevo (`hoy` en vez de `panel`/`plan`). No cambia la clave ni el formato (AC-22); sí los valores a partir de la fecha del cambio: se anota en `progress.md`. |

### Decisiones técnicas

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| N-1 | Árbol de navegación como datos puros en `src/scripts/rutas.ts` (`GRUPOS`, `ALIAS`, `resolverRuta(hash) → {vista, pestaña?, tutor?}`, `grupoDe(vista)`), sin DOM | Seguir con la lista plana y lógica en `nav.ts` | Se prueba con `node:test` sin navegador (mapa de rutas entero en una tabla de casos). |
| N-2 | Alias resueltos en `go()` y en el arranque, con `history.replaceState` | Redirigir con `location.hash = nuevo` | `location.hash` añade entrada al historial y "Atrás" volvería al alias, que vuelve a redirigir. |
| N-3 | Grupos como **disclosure** (`button[aria-expanded]` + lista), no `role="tree"` ni `menubar` | Árbol ARIA con flechas | Es navegación de sitio: el patrón APG recomendado es disclosure; el árbol obliga a foco itinerante y lo anuncian peor los lectores. |
| N-4 | Avatar como **menu button** APG (`role="menu"`, flechas, Inicio/Fin, Escape) | Disclosure con enlaces | Contiene una acción ("Cerrar sesión"), no solo navegación; el patrón de menú es el que esperan los lectores. |
| N-5 | Tema: `button[aria-pressed]` con nombre fijo "Tema oscuro" | Nombre que cambia ("Cambiar a claro") | APG: en un botón de alternancia el nombre no cambia; el estado lo da `aria-pressed`. |
| N-6 | Tutor: `aside[role=complementary]` no modal en escritorio; `dialog.showModal()` por debajo de 960 px | Siempre modal | En escritorio se pregunta al tutor mirando el ejercicio (no debe taparlo ni volver `inert` la vista). En móvil no hay sitio para los dos. |
| N-7 | Fusiones con `role="tablist"` dentro de la vista, pestaña en la ruta (`#gram/uoe`) | Dos secciones apiladas | Menos scroll y menos tarjetas apiladas (decisión 5), y deja enlazar cada parte. Los `.astro` y `.ts` de cada parte **no se fusionan**: Hoy monta `Panel` y `Plan` como regiones; Gramática monta `Grammar` y `Uoe` como paneles; Vocabulario monta `Vocab` y `Mine`. Cero cambios de lógica. |
| N-8 | Lateral contraído por CSS (`[data-lateral="contraido"]` en `.app`) con preferencia en `localStorage["ruta-ui-lateral"]` | Guardarla en `S` | AC-22: no se toca el formato del progreso (D-N3). Lectura y escritura con `try/catch` (modo privado). |
| N-9 | Móvil: barra inferior + hojas (`dialog` modal) por grupo; sin cajón | Mantener el cajón | Decisión del dueño 6. Se elimina el código del cajón previsto en la fase 3 original antes de escribirlo. |
| N-10 | Iconos nuevos en el mismo sprite (`i-hoy`, `i-skills`, `i-practice`, `i-progress`, `i-collapse`, `i-sun`, `i-logout`, `i-profile`) | Librería | R-9. |

### Archivos (además de los de la fase 3 original)

```
src/scripts/rutas.ts               árbol de grupos, alias, resolverRuta, grupoDe (puro)
tests/rutas.test.mts               mapa de rutas completo + árbol (entra en npm test)
src/components/Rail.astro          lateral con grupos plegables y botón contraer; sin pie
src/components/TopBar.astro        miga, Tutor, tema, avatar + menú
src/components/TutorPanel.astro    contenedor del panel; dentro, el contenido de views/Tutor.astro
src/components/BottomBar.astro     barra inferior y hojas de grupo (móvil)
src/scripts/nav.ts                 pinta el árbol, go() con alias, grupos, contraer, barra inferior
src/scripts/menu-cuenta.ts         patrón menu button del avatar
src/scripts/tutor-panel.ts         abrir/cerrar panel, foco, modo modal < 960 px
src/scripts/main.ts                arranque y hashchange por resolverRuta; quotaChip al panel; sin #themeBtn/#resetBtn
src/pages/index.astro              monta TopBar, TutorPanel, BottomBar; Hoy/Gramática/Vocabulario con pestañas
src/scripts/views/settings.ts      sin temaCard
tests/ui/navegacion.spec.ts        AC-N1 a AC-N22 en escritorio, 375 y 320 px, claro y oscuro
```

`src/components/views/Tutor.astro` y `scripts/views/tutor.ts` no cambian de lógica: su contenido se monta dentro del panel.

### Plan de tests (criterio → test)

| AC | Test |
|---|---|
| N4 (y mapa) | `tests/rutas.test.mts`: cada fila del mapa (`panel`, `plan`, `uoe`, `mine`, `tutor`, desconocida, vacía, `auth=…` no se toca) → `{vista, pestaña, tutor}` esperado; todo id de `GRUPOS` es una sección `v-*` (lista sacada de `index.astro`). `navegacion.spec`: cargar `/#uoe` abre Gramática con la pestaña Use of English, la URL queda `#gram/uoe` y `history.length` no crece; `hashchange` a `#mine` igual. |
| N1, N2, N5, N6 | `navegacion.spec` (escritorio): orden de grupos, etiquetas, separación ≥ 24 px (`getBoundingClientRect`), solo el grupo activo expandido, `aria-expanded`/`aria-controls`, Enter/Espacio, ítems plegados fuera del orden de Tab, marca de grupo plegado con vista actual y su nombre accesible. |
| N3 | `navegacion.spec`: un `h1` por vista; pestañas con flechas y `aria-selected`; la ruta refleja la pestaña. |
| N7 | `navegacion.spec`: contraer → ancho 72 px, cada ítem con nombre igual a su etiqueta, rótulo visible al foco, `aria-current`; recargar conserva el estado; con `localStorage` bloqueado no falla. |
| N8 | `navegacion.spec` a 1440 px: Hoy en dos columnas, ≤ 2 contenedores con borde por columna; con el Tutor abierto o a 1100 px, una. |
| N9, N10 | `navegacion.spec`: orden Tutor-tema-avatar; tema con `aria-pressed`, nombre fijo, `S.theme` guardado en `localStorage` tras pulsar, sin recarga, anuncio en la región viva; con `S.theme = null` y sistema oscuro, `aria-pressed="true"` al cargar. `datos.spec` sigue permitiendo solo el cambio de `theme`. |
| N11 | `navegacion.spec`: abrir en cada vista, foco en el campo, Escape devuelve el foco; escritorio no modal (el contenido sigue enfocable); 375 px modal (`inert` fuera). |
| N12 | `navegacion.spec`: patrón de menú completo con teclado; clic fuera; inicial y nombre accesible. |
| N13, N14, N15, N22 | `movil.spec` (375 y 320, claro y oscuro): barra inferior, `aria-current`, hojas con foco y cierre, sin scroll horizontal con cada capa abierta, dianas ≥ 44, el último elemento de la vista visible sobre la barra. |
| N16 | `navegacion.spec`: ningún control con nombre /reiniciar/i fuera de Reading & Listening; `tests/fichas.test.mts`: `resetBtn` no aparece en `src/components/**`. |
| N17, N18 | `navegacion.spec`: hitos con nombre; roles y estados por `getByRole` (nombre, `expanded`, `pressed`, `current`). |
| N19, N20 | `contraste.ts` sobre lateral, barra superior, menú, barra inferior, ambos temas; parejas nuevas añadidas a la tabla del spec y a `fichas.test`. |
| N21 | `componentes.spec` (bloque "movimiento") ampliado a grupo, lateral, panel, menú y hoja. |

### Orden y coordinación

- Va en la fase 3 (shell), con las mismas dependencias: fase 1 cerrada (fixture real, 1.6) y SEL cerrado (0.4).
- **cuenta-y-perfil fase 5** toca `nav.ts`, `main.ts` e `index.astro` (módulo `perfil`). Regla: el archivo lo edita una lista cada vez; quien llegue segundo rebasa. Se anota en `specs/ORDEN.md` (lo hace el dueño o el orquestador; esta enmienda no toca ese archivo).
- **landing-y-acceso fase 8** añade `#seguimiento` en el grupo Mi progreso (ya no en "Atajos").
- **tutor-contextual**: sus puntos de entrada abren el panel del Tutor con contexto en vez de navegar a `#tutor`.

### Riesgos

- **Tres fusiones de vista** cambian la forma de pantallas conocidas: la caracterización (1.7) se actualiza solo en selectores (abrir Gramática y pulsar la pestaña en vez del ítem "Use of English"), cada cambio anotado.
- **Pulse** recibe ids nuevos (`hoy`): las estadísticas de visitas cortan en esa fecha.
- **Teclas del menú** pueden chocar con atajos de las vistas (Speaking, Simulacro): el menú solo escucha teclas con foco dentro.

## Riesgos

- **Una dependencia nueva** (`@playwright/test`): mantenida por Microsoft, publicada cada mes; se fija versión exacta con al menos dos semanas de antigüedad y se revisa al actualizar.
- **CSS en un solo archivo** (`global.css`, 559 líneas): el rediseño lo reescribe casi entero. Se hace por bloques (fichas → shell → componentes → vistas) con la caracterización en verde entre cada uno; nunca en paralelo con otra feature sobre el mismo archivo.
- **Pruebas de contraste frágiles** con transparencias: `contraste.ts` solo mide nodos de texto con fondo opaco resuelto; los demás se listan y se revisan a mano en el punto de control.
- **Fuente sin red en la primera visita**: cae a Helvetica/Arial (métricas parecidas); tras instalar, sale del precache.
- **Cambio de color en vuelo**: el acento cambió el 2026-11-06; cualquier captura o test anterior con #FE7F2D queda obsoleto (las capturas ya se rehicieron).

## Decisiones para el dueño

1. **Aprobar la maqueta** (`docs/diseno/maqueta-rediseno.html` y sus 24 capturas) con terracota, landing y Mi seguimiento. Bloquea la fase 2.
2. **Uso del terracota** (spec, Open Questions 2): solo botón principal (recomendado, lo que muestra la maqueta) o también barras de progreso y día actual.
3. **Mi seguimiento en "Atajos"** (spec, Open Questions 1). Recomendado: sí.
4. **Dependencia `@playwright/test`** con navegador Edge local (R-1, R-2). Bloquea la fase 1.
5. **Descargar una vez el woff2** de jsDelivr (`@fontsource-variable/instrument-sans@5.3.0`, ~50 KB, OFL) a `public/fonts/` (tarea 2.5).
6. **Navegación (2026-11-18)**: aprobar `docs/diseno/maqueta-navegacion.html` y confirmar D-N1 a D-N5 del spec (tema sin "Automático", listener de "Reiniciar", clave `ruta-ui-lateral`, ruta en el menú del avatar en móvil, hojas por grupo). Bloquea 3.N1. (Tras el re-plan del 2026-12-08 la navegación es la fase 4: esta decisión es la tarea 4.0 y bloquea 4.4.)
7. **Dirección v3 (2026-12-08)**: resuelta la elección de variantes y los 7 ajustes. Quedan v3-1 a v3-4 del spec (Open Questions), con opción recomendada que las tareas aplican por defecto.

## Dirección v3 (enmienda 2026-12-08)

Fuente: spec, sección "Dirección v3 (2026-12-08)" (AC-25 a AC-50) y `docs/diseno/direccion-v3.md`. Referencias visuales: `docs/diseno/variantes/variante-b-reloj.html` (Hoy), `variante-a-sesion.html` (columna lateral de Hoy en escritorio), `variante-c-cuaderno.html` (Vocabulario). Capas: ADR 0005 §1. Sustituye, en lo que choque, a las fases 4 a 8 anteriores de `tasks.md` (ninguna se había empezado); el nuevo orden de fases está en `tasks.md`.

### Hechos del código (leídos el 2026-12-08)

| Hecho | Dónde | Consecuencia |
|---|---|---|
| `el()` ya descarta hijos `null`/`undefined`; el "null" visible viene de `hc.append(…, cond ? el(…) : null)`, que es el `append()` nativo | `src/scripts/dom.ts:28-30`, `src/scripts/views/panel.ts:126-133` | AC-44 se arregla en la llamada (no pasar `null` al `append` nativo), no en `el()`. Se buscan con `grep` los demás `.append(` con ramas a `null` en `src/scripts/views/` y se arreglan en la misma tarea. |
| La leyenda del calendario está escrita a mano con nombres de color | `src/scripts/views/plan.ts:383-388` | AC-49: texto por forma ("borde: donde estás"), sin cambiar `weekProgress()`. |
| Los bloques del día traen sus minutos como texto (`DayBlock.min`, p. ej. "0–8") y el estado de cada paso está en `stepsOf(n)` / `setStep(n, i, done)` | `src/data/types.ts:258-266`, `src/scripts/progress.ts:185-199` | El reloj se calcula de datos que ya existen: un módulo puro convierte bloques + pasos hechos en tramos. Cero cambios en `src/data` y en el formato guardado. |
| Las cajas de Leitner ya se cuentan en la vista (`srs[deck:i].b`, 1 a 5) y `dueCards(id)` da lo de hoy | `src/scripts/views/vocab.ts:213`, `src/scripts/progress.ts:85-125` | La tabla de mazos no necesita lógica nueva de repaso; solo agrupar, resumir y filtrar. |
| Las familias de mazo son `DeckCat` (10 valores) con su etiqueta en `DECK_CATS` | `src/data/types.ts:55-70` | La agrupación "Base / Para sonar natural / Por tipo de palabra" se decide en la interfaz con un mapa sobre `DeckCat`; `src/data` no se toca (principio 7). |
| Mi seguimiento aún no existe en la app (no hay `#seguimiento` ni su vista) | `src/components/views/` | AC-38: lo que sale de Hoy se queda al final de Hoy hasta que exista (Open Questions v3-1). |
| `cuenta-y-perfil` tiene sin confirmar cambios en `global.css`, `index.astro`, `nav.ts`, `main.ts` | `git status` del 2026-12-08 | Ninguna tarea de implementación de esta enmienda empieza antes de que CYP esté confirmado (tarea 0.7). |

### Fichas: cambio exacto (de `direccion-v3.md` §3, §4 y §6)

| Ficha | Antes (spec) | v3 |
|---|---|---|
| `--r-lg` | 14px | **12px** (contenedor) |
| `--r-md` | 12px | **8px** (control y fila) |
| `--r-sm` | 8px | **6px** (chip, segmento, foco, insignia) |
| `--r-xs` | 6px | se quita (sus usos pasan a `--r-sm`) |
| ítems de menú e insignias | 10px sueltos | `--r-md` (ítem) y `--r-sm` (insignia) |
| `--r-pill` | — | **999px** (solo barras de progreso y avatar) |
| `--t-display` | 32/38 (26/32 < 960 px) | igual: `600 32px/38px`, 26/32 por debajo de 960 px, ancho 87,5 % |
| `--t-stat` | 32/36 (28/32 ≤ 420 px) | **`600 28px/32px`** en todos los anchos, ancho 87,5 %, `tabular-nums` |
| `--t-h2` | 20/28, 600 | `600 20px/28px`, **ancho 87,5 %** |
| `--t-h3` / `--t-body` / `--t-small` / `--t-micro` | 17/24 · 15/24 · 13/20 · 12/16 | igual: `600 17px/24px`, `400 15px/24px` (16 px en campos), `400 13px/20px`, `500 12px/16px` |
| `--d-fast` / `--d-base` / `--d-slow` | 120 / 160 / 200 ms | igual |
| `--d-exit` | — | **140ms** (`ease`), toda salida |
| `--ease-out` / `--ease-drawer` | `cubic-bezier(.23,1,.32,1)` / `cubic-bezier(.32,.72,0,1)` | igual |
| `--warn` / `--warn-soft` | chip de pendientes | mismos valores; solo nodos con `data-aviso` |
| Márgenes de vista | 40/48 escritorio, 16 móvil | 40 escritorio, 16 móvil; 24–32 entre bloques; 20 dentro de tarjeta |

Colores: ningún valor nuevo. La marca del 70 % es `--ink-3` sobre `--bg-muted`. Las 6 parejas nuevas de contraste ya están en la tabla del spec (41 filas) y entran en `tests/fichas.test.mts`.

### Hoy: estructura y capas

```
<section id="v-hoy">                         index.astro (marcado, sin lógica)
  encabezado: miga, "Semana S de 24, día D", h1 = Day.t, entradilla, Día D−1 / D+1 (secundarios)
  .dos (consulta de contenedor ≥ 1000 px → 1,7 : 1)
    región principal  ← plan.ts
      ol "Los 45 minutos de hoy" (tramos de reloj.ts)
      section "Ahora"  (única acción principal + casilla "hecho" en etiqueta de fila)
      section "Después" · section "Hecho hoy" ("Repetir" discreto)
      pie: "Dar el día por terminado" (secundario)
    región de contexto ← panel.ts
      "Qué toca después" (card) · "Dominio por destreza" (card, marca 70 %) · "Fuera de la app" (sin borde)
  región "Tu progreso completo" (hasta que exista Mi seguimiento; v3-1)
      ← panel.ts: tiles, reto, línea diaria, "Lo que llevas hecho", radar, insignias
      ← plan.ts: calendario de las 24 semanas (leyenda corregida)
```

| Pieza | Capa (ADR 0005) | Archivo | Regla |
|---|---|---|---|
| Tramos del reloj: `tramos(bloques, hechos) → {nombre, desde, hasta, minutos, estado: "hecho"\|"ahora"\|"pendiente"}[]`, `pasoActual()`, lectura de "0–8" (guion o raya) | Módulo puro | `src/scripts/reloj.ts` | Sin DOM, `window`, `state` ni red. Si un `min` no se puede leer, el tramo usa ancho igual y el texto del bloque tal cual (no se inventan minutos). `tests/reloj.test.mts`. |
| Mazos: `grupoDe(cat?) → "Base"\|"Para sonar natural"\|"Por tipo de palabra"`, `estadoMazo({total, paraHoy, empezado}) → "12 para hoy"\|"Al día"\|"Sin empezar"`, `filtrar(resúmenes, "todos"\|"hoy"\|"sin-empezar")`, `resumenCabecera()` ("11 mazos, 594 palabras") | Módulo puro | `src/scripts/mazos.ts` | Recibe números ya calculados; no lee `S`. `tests/mazos.test.mts`. Mapa: Base = `comunes` y sin familia (v3-4); Para sonar natural = `colocaciones`, `phrasal`, `formacion`, `falsos`; Por tipo de palabra = `verbos`, `adjetivos`, `preposiciones`, `compuestas`, `conectores`. |
| Hoy, región principal | Controlador de vista | `src/scripts/views/plan.ts` | Usa `reloj.ts` y `progress.ts` (`stepsOf`, `setStep`, `openDay`, `setOpenDay`); no importa `panel.ts`. Mismo destino de cada botón de paso que hoy. |
| Hoy, contexto y "Tu progreso completo" | Controlador de vista | `src/scripts/views/panel.ts` | Mismos cálculos (`mastery`, "Qué toca ahora", `earned`…); solo cambia dónde y cómo se pinta. Arreglo de AC-44. |
| Vocabulario | Controlador de vista | `src/scripts/views/vocab.ts`, `src/scripts/views/mine.ts` (solo marcado) | Cuenta cajas y pendientes con el código actual (`dueCards`, `srs`), y agrupa/filtra con `mazos.ts`. La sesión de repaso no cambia. |
| Marcado | Páginas / componentes | `src/pages/index.astro`, `src/components/views/{Panel,Plan,Vocab,Mine}.astro` | Solo estructura y puntos de montaje. |
| Estado | Store | `src/scripts/state.ts` | Sin cambios (AC-22). El filtro de Vocabulario no se guarda. |
| HTTP | Servicios | `src/scripts/api.ts` | Hoy y Vocabulario no llaman a la red; "Fuera de la app" son enlaces estáticos (`target="_blank" rel="noopener"`). |
| Estilo | Fichas | `src/styles/global.css` | Archivo único: ninguna tarea que lo edite es `[P]`. |

Primer pantallazo (AC-30): en móvil la tarjeta "Ahora" va justo después del reloj y los botones de día van en una sola línea bajo la entradilla. El texto de `src/data` no se recorta. Medido en la variante B: 583 px a 390×844, con margen frente a los 784 px; el test usa el título de día más largo de los datos.

### Vocabulario: estructura

```
<section id="v-vocab">
  encabezado: "N mazos, M palabras", h1 "Vocabulario", entradilla, [Repasar las N de hoy] (principal; sin él si N = 0)
  tablist: Tarjetas (chip "N para hoy") · Mis palabras (chip)
  panel Tarjetas: group "Mostrar" (Todos · Con tarjetas hoy · Sin empezar, aria-pressed)
                  table.mz (thead solo lector) / tbody: th[scope=colgroup] por grupo, filas por mazo
                  < 700 px de contenedor: cada tr como fila de tarjeta; cajas en una línea de texto (v3-3)
  panel Mis palabras: table Palabra (lang=en) · Significado · Estado
```

La tabla conserva su semántica en móvil: el cambio a filas se hace sin `display` sobre `table/tr/td` que rompa los roles; si el navegador los pierde, se añaden `role="table"/"row"/"cell"` explícitos (se comprueba con `getByRole` en el test).

### Plan de tests (criterio → test)

| AC | Test |
|---|---|
| 25, 26, 31 | `tests/fichas.test.mts`: valores de `--r-*`, `--t-stat`, `--d-exit`; ningún `border-radius` con valor fuera de fichas; ninguna `transition: all`. `componentes.spec` (movimiento): salida de diálogo, hoja, panel y menú = 140 ms; con reducción, 0. |
| 27 | `componentes.spec`: ningún nodo visible con fondo `--warn-soft` o texto `--warn` sin `data-aviso`. |
| 28 | `vistas-hoy.spec`: cada barra de dominio tiene marca al 70 % (`left` = 70 % del ancho) y texto de estado; contraste de la marca ≥ 3. |
| 29 | `fichas.test` (sin clases de iniciales en `src/`) + `vistas-*.spec`: ningún nodo de fila con texto `^[A-Z]{2}$`. |
| 30 | `movil.spec` a 390×844 y 360×800: caja del botón principal por encima de la barra inferior sin desplazar, en cada vista con principal y en la landing, progreso vacío y real. |
| 32–38 | `tests/reloj.test.mts` (tramos, paso actual, minutos ilegibles, todos hechos, ninguno hecho) + `tests/ui/vistas-hoy.spec.ts` (estructura, `aria-current="step"`, una sola principal, destino del botón igual al de la caracterización 1.7, casilla en etiqueta ≥ 44, orden móvil, dos columnas ≥ 1000 px con ≤ 2 contenedores con borde por columna, región "Tu progreso completo"). |
| 39–43 | `tests/mazos.test.mts` (grupos, estados, filtros, cabecera) + `tests/ui/vistas-vocab.spec.ts` (principal con N real o ausente, filtros con foco, tabla con `colgroup`, mazo de la semana, acciones por estado, filas < 700 px, Mis palabras). |
| 44 | `tests/ui/sin-null.spec.ts`: las vistas del shell, con progreso vacío y real, sin nodos de texto `null`/`undefined`/`NaN` (fuera de contenido `lang="en"`). |
| 45 | `vistas-vocab.spec`: cada `class` de los nodos de `#v-vocab` tiene regla en las hojas cargadas (`document.styleSheets`); ningún `.chip` más ancho que su contenido + relleno; nombre a la izquierda de la acción. |
| 46 | `vistas-hoy.spec`: exactamente un nodo visible con fondo `--fill` en día sin empezar, a medias y terminado (0 en terminado). |
| 47 | `tests/ui/primera-visita.spec.ts`: sin ruta elegida, `h1` visibles y accesibles = 1. |
| 48 | `movil.spec` sobre Hoy con `dianas44`. |
| 49 | `vistas-hoy.spec`: la leyenda no contiene "Verde"/"Amarillo"; el día actual del calendario tiene `aria-current` y borde 2 px. |
| 50 | `vistas-hoy.spec` y `vistas-vocab.spec` comparan con lo calculado de `src/data` (título, bloques, minutos, mazos, palabras); revisión de maquetas y capturas en los `[C]` de diseño. |

### Riesgos

- **Hoy cambia mucho de forma**: la caracterización 1.7 solo cambia selectores, anotados; los destinos de botones y las cifras se comparan igual.
- **Bloques que no son 4**: hay días con más o menos bloques; el reloj reparte por minutos, no por número fijo de tramos (test con 3 y 5 bloques).
- **Tabla responsive**: perder roles de tabla al cambiar `display` es un fallo conocido de algunos navegadores; el test lo vigila.
- **Archivos compartidos con CYP**: si CYP no se confirma, todo el bloque queda parado (0.7); no se trabaja encima de un árbol sin confirmar.
