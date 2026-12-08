# Zona gratuita — Tareas

Fuente: `specs/zona-gratuita/spec.md` y `plan.md`. Progreso de cada sesión en `specs/zona-gratuita/progress.md` (lo crea la tarea 0.1).

Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[P]` paralelizable con las otras `[P]` de su fase (archivos disjuntos) · `[C]` punto de control · **[DEC]** espera una decisión del dueño (OQ del spec) · **[DEP]** espera a otra feature.

Reglas:
- Test primero: cada "Test" se escribe, se ejecuta y se ve fallar antes de su "Implementar".
- Unitarios con `node:test` en `tests/*.test.mts` (`npm test`). Navegador con Playwright en `tests/ui/*.spec.ts` (`npm run test:ui`, escritorio, 375 y 320 px).
- Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; marcas revisadas; AC de la fase comprobados; resultado y medidas en `progress.md`.
- Nunca se toca `src/scripts/landing/entrada.ts`, el marcado de entrada de `bienvenida.astro` (`#entrada`, `#enviado`, `#aviso*`) ni `tests/ui/landing-entrada.spec.ts`: son de `cuenta-y-perfil`.
- Los tests de `landing-y-acceso` (`landing-*.spec.ts`, `muestra-datos.test.mts`, `landing-aislada.test.mts`, `precache.test.mts`, `sw.test.mts`) siguen en verde en cada punto de control.
- Antes de maquetar: skills `frontend-design` y `emil-design-eng`; la maqueta aprobada manda.

## Fase 0 — Requisitos previos

- [x] 0.1 Línea base: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`. Medir el esqueleto público (gzip de `bienvenida/index.html`, su JS y los trozos de datos de la muestra) y anotar en `progress.md`.
- [x] 0.2 **[DEP]** Leer el estado de `cuenta-y-perfil` (spec, plan, progreso): qué archivos de la landing toca, si `montarEntrada()` mantiene `irAlCorreo` o equivalente, y el texto final de "cómo se entra" y "perfil". Anotar en `progress.md` y ajustar las fases 3 y 5 si cambia algo.
- [x] 0.3 **[DEC]** Respuestas del dueño a OQ-1 a OQ-4: el 2026-11-11 eligió los cuatro valores por defecto (semana 1; borrador en memoria + "Copiar mi texto"; guía legible con sesión; contenido al abrirlo).
- [x] 0.4 Maqueta en un archivo aparte, `docs/diseno/maqueta-zona-gratuita.html` (la de `maqueta-rediseno.html` ya está aprobada): la cabecera con navegación, `#probar` (catálogo, lector con estados cargando/error/sin conexión/en curso/terminada, writing con contador, speaking con cronómetro) y `#como-funciona` (recorrido, método, tablas, FAQ), claro y oscuro, escritorio y 375 px; capturas en `docs/diseno/capturas/`. Con `frontend-design` + `emil-design-eng`, sobre las fichas `--l-*`.
- [x] 0.5 **[DEC]** Aprobación de la maqueta por el dueño (OQ-5). Anotar en `.agentflow/DECISIONS.md`.
- [x] 0.6 [C] Punto de control: línea base, dependencias y decisiones anotadas.

## Fase 1 — Lógica pura (sin interfaz)

- [x] 1.1 [P] Test (falla primero): `tests/zona-gratis.test.mts` — para cada ruta de `TRACK_META` con selección: la unidad y el primer mazo de `GRATIS` son `WEEKS[0].unit` y `WEEKS[0].deck`; los mazos `fa` y `prep` existen en `decks.ts`; `lectura`, `writing` y `speaking` apuntan a elementos que existen y `WRITING[0].chk` no está vacío; una ruta de `TRACK_META` sin selección queda fuera de `rutasConZona()`. (AC-7, AC-17)
- [x] 1.2 Implementar `src/scripts/landing/zona/gratis.ts` (`GRATIS`, `rutasConZona()`).
- [x] 1.3 Test (falla primero): en el mismo archivo, `cargar(ruta, tipo)` devuelve **los mismos objetos** (`===`) que los arrays de `src/data/<ruta>/` (unidad de `GRAM`, `READTEXT`, `WRITING[0]` + `RUBRIC`, `SPEAK[0]`); ruta desconocida o `"constructor"` → error explícito. (AC-6)
- [x] 1.4 Implementar `src/scripts/landing/zona/cargar.ts` con `import()` literales por ruta y tipo; `muestra-datos.ts` expone sus fuentes para mazos y Use of English sin cambiar `muestraDe`. `tests/muestra-datos.test.mts` sigue verde.
- [x] 1.5 [P] Test (falla primero): `tests/zona-prueba.test.mts` — `armarPrueba` da 10 preguntas (4 gramática, 3 vocabulario, 3 Use of English), sin repetidas, todas del contenido gratuito, deterministas con `azar` fijo; distractores del mismo mazo y distintos de la correcta; `corregir` acepta todas las variantes de `a` con `norm`; `porArea` cuenta bien. (AC-12)
- [x] 1.6 Implementar `src/scripts/landing/zona/prueba.ts`.
- [x] 1.7 [P] Test (falla primero): `tests/zona-palabras.test.mts` — `contarPalabras` (vacío, espacios dobles, saltos, signos sueltos, contracciones); `rango` de cada `WRITING[0].words` de cada ruta ("35–45", "100", con guion o raya); `estado` corto/dentro/largo en los bordes. (AC-13)
- [x] 1.8 Implementar `src/scripts/landing/zona/palabras.ts`.
- [x] 1.9 [P] Test (falla primero): `tests/zona-ruta.test.mts` — `recomendar`: pct < 50 con ruta anterior → `bajar`; pct > 75 sin bandas `debajo` con ruta siguiente → `subir`; primera ruta con pct bajo y última con pct alto → `quedarse`; umbrales iguales a las bandas de `puntuar()`. (AC-23)
- [x] 1.10 Implementar `src/scripts/landing/zona/ruta-para-mi.ts`.
- [x] 1.11 Test: ampliar `tests/landing-aislada.test.mts` para recorrer subcarpetas de `src/scripts/landing/`; añadir un archivo de control temporal dentro del test (en memoria) que importe `state` y verlo detectado. (AC-26)
- [x] 1.12 [C] Punto de control. AC-6, 7, 12, 13 (lógica), 17, 23 (lógica), 26.

## Fase 2 — Build, precache y presupuesto

- [ ] 2.1 Test (falla primero): `tests/precache.test.mts` — `PAGINAS` incluye `./bienvenida/probar/`, `./bienvenida/probar/index.html`, `./bienvenida/como-funciona/`, `./bienvenida/como-funciona/index.html`; `clasificar(rutas, cierreEstatico)`: un `datos-*` dentro del cierre estático de las páginas va al esqueleto, uno fuera va a opcional; los trozos de ruta y lecturas siguen en opcional; el resto de JS sigue en el esqueleto (casos con la lista real del build de 0.1). (AC-27, AC-28)
- [ ] 2.2 Implementar: `chunkFileNames` en `astro.config.*` (trozos solo de `src/data/<ruta>/` → `datos-<ruta>-[name].[hash].js`); `precache-lib.mts` con el cierre estático (imports estáticos leídos de los JS que cargan las páginas del build); `precache.mts` lo usa. Comprobar que la app sin red con cuenta sigue pasando su suite offline.
- [ ] 2.3 Test (falla primero): `tests/precache.test.mts` — `presupuesto(archivos, tamaños, limites)` falla con el nombre y el tamaño cuando el esqueleto público pasa de 80 KB gzip o un `datos-*` perezoso de 12 KB gzip. (AC-28)
- [ ] 2.4 Implementar el freno en `scripts/precache.mts` (el build termina con error).
- [ ] 2.5 Test (falla primero): `tests/sw.test.mts` — `paginaSinRed`: `<base>bienvenida/probar/` y `…/probar/#x` → `./bienvenida/probar/index.html`; `…/como-funciona/` → la suya; otro camino bajo `bienvenida/` → inicio; `/bienvenidas` → app. (AC-27)
- [ ] 2.6 Implementar en `public/sw.js`.
- [ ] 2.7 [C] Punto de control. Medir y anotar esqueleto y trozos.

## Fase 3 — Cabecera y guía (estática)

Requiere 0.5 (maqueta aprobada).

- [ ] 3.1 Test (falla primero): `tests/ui/zona-navegacion.spec.ts` — en las tres páginas: cabecera con `nav` etiquetada, tres enlaces y "Entrar"; `aria-current="page"` en la actual; recorrido con teclado; 320/375 px sin scroll horizontal; la guía con sesión no redirige y muestra "Volver a la app"; la zona con sesión redirige a la app (Z-14, según 0.3). (AC-1, AC-2)
- [ ] 3.2 Implementar `src/components/landing/CabeceraPublica.astro` y estilos en el bloque `l-*` de `global.css`. (En `bienvenida.astro` se monta en la fase 5.)
- [ ] 3.3 Test (falla primero): `tests/zona-guia.test.mts` — el HTML construido de `como-funciona` dice los intervalos de `BOX_DAYS` (leídos del fuente de `src/scripts/progress.ts`), los nombres de `EXAMS`, el `exam` y el `who` de cada ruta de `TRACK_META`, 24 semanas y 120 sesiones. (AC-19, AC-20)
- [ ] 3.4 Test (falla primero): `tests/ui/zona-guia.spec.ts` — recorrido en seis pasos; método con un día real; tabla "Gratis o con cuenta" con `th scope` y las filas de progreso, perfil, tutor con IA y agente, y "no hay planes de pago"; FAQ con las siete preguntas de AC-21 operables con teclado; una sola acción con relleno; contraste; cero peticiones a `/api/`; almacenamiento igual antes y después. (AC-18, AC-21, AC-22, AC-24, AC-25)
- [ ] 3.5 Implementar `src/pages/bienvenida/como-funciona.astro` (texto real; FAQ de entrada con el texto de 0.2).
- [ ] 3.6 [C] Punto de control + `design:design-critique` y `design:accessibility-review` sobre la guía contra la maqueta. AC-1, 2, 18–22.

## Fase 4 — Zona gratuita

Requiere 0.5 y la fase 1.

- [ ] 4.1 Test (falla primero): `tests/ui/zona-sin-estado.spec.ts` — abrir `/bienvenida/probar/`, foto de `localStorage`, `sessionStorage`, IndexedDB y cookies; jugar todas las actividades; foto igual salvo `ruta-muestra-diag`; cero peticiones a `/api/` y a hosts de IA; recargar → todo de cero. (AC-24, AC-25)
- [ ] 4.2 Test (falla primero): `tests/ui/zona-actividades.spec.ts` (catálogo) — página con su título, selector de ruta con las rutas de `rutasConZona()`, catálogo agrupado; cada actividad abre en `#<actividad>`, foco a su título, Atrás vuelve al catálogo con el foco en el botón de origen; carga con estado "cargando" y error con "Reintentar" (simulando fallo del `import()`). (AC-4, AC-17, AC-31)
- [ ] 4.3 Implementar `src/pages/bienvenida/probar.astro` y `src/scripts/landing/zona/main.ts` (catálogo, enrutado por hash, ruta, estados de carga, redirección con sesión). `comun.ts`: unión `Actividad` ampliada y `acciones()` con destino "volver".
- [ ] 4.4 Test (falla primero): gramática — regla, trampa, drills uno a uno con corrección, explicación y "aciertos de N"; acciones finales con lo que se gana. (AC-8, AC-16)
- [ ] 4.5 Implementar `zona/gramatica.ts`.
- [ ] 4.6 Test (falla primero): tarjetas — elegir entre los tres mazos con su número de tarjetas; mazo entero; resumen final. En el inicio, siguen siendo 8 del primer mazo (`landing-muestra.spec.ts` verde). (AC-9)
- [ ] 4.7 Implementar: `tarjetas.ts` parametrizado; la zona pasa mazo y longitud.
- [ ] 4.8 Test (falla primero): lectura — texto con `lang="en"`, preguntas corregidas con explicación. (AC-10)
- [ ] 4.9 Implementar `zona/lectura.ts`.
- [ ] 4.10 Test (falla primero): Use of English — transformaciones (todas las del bloque), cloze con huecos etiquetados, formación de palabras; variantes aceptadas y normalización como la app (casos con mayúsculas, espacios y apóstrofos). (AC-11)
- [ ] 4.11 Implementar `uoe.ts` parametrizado y `zona/uoe-bloque.ts` (cloze y formación de palabras).
- [ ] 4.12 Test (falla primero): prueba rápida — 10 preguntas, corrección al instante, resultado por área, "Otra prueba" cambia la combinación. (AC-12)
- [ ] 4.13 Implementar `zona/prueba-vista.ts` sobre `prueba.ts`.
- [ ] 4.14 Test (falla primero): writing — tarea, tiempo, palabras, plan y frases; campo etiquetado; contador que anuncia corto/dentro/largo sin repetir en cada tecla; lista `chk` con casillas; rúbrica; modelo tras pulsar "Ver el modelo"; aviso de que no se guarda ni se corrige con IA; "Copiar mi texto" (según 0.3). (AC-13)
- [ ] 4.15 Implementar `zona/writing.ts`.
- [ ] 4.16 Test (falla primero): speaking — qué se evalúa, consejos, lenguaje, preguntas; cronómetro con la duración de `SPEAK[0].time`: iniciar, pausar, reiniciar, anuncio al acabar (reloj simulado en Playwright); sin petición de micrófono; con movimiento reducido no hay animación. (AC-14)
- [ ] 4.17 Implementar `zona/speaking.ts`.
- [ ] 4.18 Test (falla primero): diagnóstico y escucha se abren desde la zona igual que en el inicio; al terminar el diagnóstico (en el inicio y en la zona) se ve la recomendación de ruta con su motivo y un botón para cambiar a esa ruta; sin diagnóstico, el ayudante muestra el `who` de cada ruta. (AC-15, AC-23)
- [ ] 4.19 Implementar: `diagnostico.ts` añade la recomendación; ayudante en `zona/main.ts`.
- [ ] 4.20 Test (falla primero): `tests/ui/zona-offline.spec.ts` — con service worker: cargar la zona y abrir gramática con red; sin red, recargar: la página y gramática abren; writing (no abierta) dice que necesita conexión la primera vez y "Reintentar" funciona al volver la red; la guía abre sin red. (AC-27)
- [ ] 4.21 Implementar lo que falte (mensaje sin conexión en `zona/main.ts`).
- [ ] 4.22 Accesibilidad de toda la zona en `zona-actividades.spec.ts`: contraste de las parejas usadas, bordes de control ≥ 3:1, dianas de 44 px, 320/375 px sin scroll, claro/oscuro, foco visible. (AC-29, AC-30)
- [ ] 4.23 [C] Punto de control. Medir esqueleto y trozos contra AC-28 y anotar. `design:design-critique` y `design:accessibility-review` contra la maqueta; `break-ui` con el contenido más largo de cada ruta (cloze, rúbrica, modelo de writing) a 320 px. AC-4, 6–17, 23–31.

## Fase 5 — Inicio: navegación y enlaces

**[DEP]** Después de CYP fase 4 (`cuenta-y-perfil` reescribe el formulario dentro de `bienvenida.astro`; ver `specs/ORDEN.md`). `landing/main.ts` no lo toca CYP, pero se usa el `irAlCorreo` que devuelva su `montarEntrada()`.

- [ ] 5.1 Test (falla primero): en `tests/ui/zona-navegacion.spec.ts` — el inicio tiene la cabecera común; enlace "Ver todo lo gratuito" tras las cuatro muestras y enlace a la guía bajo la entradilla; `/bienvenida/#entrar` (y "Entrar" desde la zona y la guía) deja el foco en el campo de entrada; el inicio sigue con una sola acción con relleno. (AC-1, AC-3, AC-5)
- [ ] 5.2 Implementar: en `bienvenida.astro`, `<header>` → `CabeceraPublica` y los dos enlaces (sin tocar `#entrada`, `#enviado`, `#aviso*`, `#tuyo` ni "Con cuenta tienes todo"); en `landing/main.ts`, `#entrar` → función de enfoque que dé `montarEntrada()`.
- [ ] 5.3 [C] Punto de control: suites completas, incluidas `landing-*.spec.ts` y `landing-entrada.spec.ts` sin cambios. AC-1, 3, 5.

## Cierre

- [ ] 6.1 `/code-review` y `/simplify` sobre el diff completo; cada hallazgo vuelve a su tarea con test primero.
- [ ] 6.2 Revisión de seguridad ligera: la zona no envía nada; comprobar que el texto del writing no sale de la página (ni a `/api/`, ni a `console`, ni a la URL).
- [ ] 6.3 Spec: marcar AC cumplidos; actualizar `specs/ORDEN.md` si cambió el orden; anotar en `progress.md` medidas finales y pendientes.
- [ ] 6.4 [C] Punto de control final.

## Resumen de dependencias externas

| Tarea | Espera a | Motivo |
|---|---|---|
| 0.2, fase 5 | `cuenta-y-perfil` fase 4 | Posee el formulario de entrada (`entrada.ts` y su marcado en `bienvenida.astro`); su texto de entrada y de perfil alimenta la FAQ y la tabla. |
| 0.3 | Dueño (OQ-1 a OQ-4) | Corte gratuito, borrador, guía con sesión, precache. Hay defaults. |
| 0.5, fases 3 y 4 | Dueño (OQ-5) | Maqueta aprobada antes de maquetar (AC-30). |
| 2.2 | `ruta-b2-c1` fase 3 si está abierta | Mismos `precache*.mts`. |
| Rutas de archivos | `backend-separado` 6.2 | Si ya movió `src/` a `frontend/src/`. |
