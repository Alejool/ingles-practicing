# Refuerzo, seguimiento y recordatorios — Tareas

Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[P]` se puede hacer en paralelo con las otras `[P]` de su fase (archivos disjuntos) · `[C]` punto de control · **[DEC]** espera una decisión del dueño (plan, "Decisiones para el dueño").

Reglas:
- Cada pieza de lógica es un par "Test (falla primero)" → "Implementar". Los tests de módulos puros van en `tests/*.test.mts`: importan solo módulos puros (sin DOM, sin `import.meta.env`, imports de valor con `.ts`). Las vistas se prueban en `tests/ui/*.spec.ts`: la tarea de test en rojo va antes de las de implementar que la ponen en verde.
- Ninguna tarea cambia `src/data/`, el algoritmo de repaso, la puntuación ni claves o forma existentes del progreso.
- En cada `[C]`: `npm test`, `npm run test:plan`, `npm run check`, `npm run build` y los specs de `test:ui` indicados (más `datos.spec.ts` y `caracterizacion.spec.ts`); `git diff --stat src/data` vacío; marcas de tareas revisadas; criterios de la fase comprobados; resultado anotado en `specs/refuerzo-seguimiento-recordatorios/progress.md`.

## Fase 0 — Línea base y coordinación

- [ ] 0.1 Línea base: rama `redesign/ui`, árbol limpio, `914f5b5` y `f672340` en el historial. Ejecutar `npm test`, `npm run test:plan`, `npm run check`, `npm run build` y `npm run test:ui`; anotar números y fallos sueltos conocidos.
  - Archivos: `specs/refuerzo-seguimiento-recordatorios/progress.md` (nuevo).
- [ ] 0.2 Coordinación: anotar en `specs/ORDEN.md` la fila de REF (archivos compartidos y orden frente a `rediseno-limpio` 5.5/5.6/5.11 y 7.1–7.13, según el plan) y el estado real de esas tareas.
  - Archivos: `specs/ORDEN.md`, `progress.md`.
- [x] 0.3 **[DEC]** Respuestas del dueño a D-1 a D-6; anotarlas en `progress.md`. Sin respuesta se aplica la propuesta del plan, salvo D-2 (la tarea 3.8 espera su visto bueno).
- [ ] 0.4 Test + implementar: opción `progreso` en `tests/ui/fixtures.ts`, una función que transforma el progreso del alumno ficticio antes de sembrarlo (rachas, contadores, hitos), y una prueba de humo en `tests/ui/util.spec.ts`. No cambia los tests existentes.
  - Archivos: `tests/ui/fixtures.ts`, `tests/ui/util.spec.ts`.
- [ ] 0.5 [C] Punto de control: comandos de la línea base; anotar.

## Fase 1 — Datos y módulos puros

- [ ] 1.1 Test: campos aditivos (falla primero). `replaceState(progreso del alumno ficticio)`: `JSON.stringify(S)` sin clave `hitos` y `streak` idéntico; con `hitos: ["racha-3"]` se conserva; un `hitos` que no es array se descarta; `streak.ts` se conserva. `mergeState`: unión ordenada y sin repetir de `hitos` (uno o los dos lados); sin `hitos` en ningún lado no aparece la clave; `streak.ts` = máximo. (AC-14, AC-27)
  - Archivos: `tests/estado-aditivo.test.mts` (nuevo), `tests/merge.test.mts`.
- [ ] 1.2 Implementar: `AppState.hitos?: string[]`; `streak: { days; last; ts?: number }`; `migrate` copia `hitos` solo si es array; `touchDay()` escribe `streak.ts = Date.now()` y guarda también cuando el día ya estaba; `mergeState` une `hitos` y se queda con el `ts` mayor.
  - Archivos: `src/scripts/state.ts`, `src/scripts/merge.ts`.
- [ ] 1.3 Test: métricas por respuesta (falla primero). `metricasDeRespuesta("gram", true)` → `["n:gram","ok:gram"]`; `("gram", false, "gram:g3")` → `["n:gram","f:gram:g3"]`; sin punto, el fallo usa `f:<área>`; área vacía → `[]`. (AC-11)
  - Archivos: `tests/semana.test.mts` (nuevo).
- [ ] 1.4 Implementar: `metricasDeRespuesta` en `src/scripts/semana.ts`; `bump(area, ok, punto?)` suma cada métrica con `tally` (las llamadas actuales siguen igual). Empiezan a acumularse datos para la fase 6.
  - Archivos: `src/scripts/semana.ts`, `src/scripts/progress.ts`.
- [ ] 1.5 Test: `pasoMasCorto` (falla primero). Con los bloques reales de un día de `buildDays`: el pendiente de menos minutos; empate → el primero; todos hechos → `null`; bloque sin minutos legibles al final. (AC-23, AC-25)
  - Archivos: `tests/dia.test.mts`.
- [ ] 1.6 Implementar: `pasoMasCorto` en `src/scripts/dia.ts` (usa `tramos`).
  - Archivos: `src/scripts/dia.ts`.
- [ ] 1.7 [P] Test: motivación (falla primero). `estadoRacha` en tabla: sin días → primera; hoy estudiado → viva con la racha; ayer sí y hoy no → en-riesgo; 1–2 días enteros sin estudiar → rota con `anterior`; ≥ 3 → regreso con `diasSin`. `estudioHoyLocal`: `ts` de las 10:00 locales con la fecha UTC ya en el día siguiente (UTC−5, 20:00) → true; `ts` de ayer → false; sin `ts` → mira la fecha UTC. `mensajeHoy`: cada caso da un texto con un número o una acción; el regreso tiene exactamente una acción (el paso más corto); rota habla de reiniciar con los minutos del paso. `fraseDelDia`: en 60 días seguidos nunca la misma dos días seguidos. `hitoPendiente`: racha 7 sin celebrar → `racha-7` marcando `racha-3` y `racha-7`; racha 50 → solo `racha-30`; semana y mazo con su nombre; todo celebrado → null. `textoRecordatorio` con y sin vencidas. Ningún texto casa con `PROHIBIDAS`. (AC-19, AC-23 a AC-26)
  - Archivos: `tests/motivacion.test.mts` (nuevo).
- [ ] 1.8 [P] Implementar: `src/scripts/motivacion.ts`.
  - Archivos: `src/scripts/motivacion.ts`.
- [ ] 1.9 [P] Test: refuerzo (falla primero). Fallo con razón → `correcta` y `porQue`, etiqueta "La respuesta"; fallo sin razón → solo `correcta` y una frase sin "porque"; acierto con razón → la muestra; `fallos ≥ 1` → `repaso`, "Punto a repasar", `res` warn; en 200 sorteos la frase nunca es igual a la previa; todas las listas pasan `PROHIBIDAS`; `anuncio` sin etiquetas ni entidades e incluye etiqueta y respuesta. `resumenTanda`: cuentas; ≤ 3 dominados y ≤ 3 resistidos, únicos; fallado y luego acertado en el repaso cuenta como resistido; lista vacía → total 0; sin fallos el mensaje lo dice. (AC-2 a AC-4, AC-7, AC-9)
  - Archivos: `tests/refuerzo.test.mts` (nuevo).
- [ ] 1.10 [P] Implementar: `src/scripts/refuerzo.ts`.
  - Archivos: `src/scripts/refuerzo.ts`.
- [ ] 1.11 [P] Test: resumen semanal (falla primero). Ventana de hoy y los 6 días anteriores; minutos sumados de las dos rutas; días activos de `streak.days`; destrezas de `ok:`/`n:` (solo con `n > 0`); débiles: como mucho 3, con ≥ 2 fallos, de más a menos; 0 días activos → `vacio`; días fuera de la ventana no cuentan; progreso sin métricas nuevas → `destrezas: []`, nunca ceros. (AC-11, AC-13)
  - Archivos: `tests/semana.test.mts`.
- [ ] 1.12 [P] Implementar: `resumenSemana` en `src/scripts/semana.ts`.
  - Archivos: `src/scripts/semana.ts`.
- [ ] 1.13 [P] Test: regla del recordatorio (falla primero). `leerAjustes(null | "{" | hora "25:00")` → por defecto; `msHastaAviso` antes y después de la hora (mañana) y siempre > 0; `avisoQueToca`: apagado → null; antes de la hora → null; pasada la hora sin estudiar → diario; estudiado con vencidas activo y `vencidas > 0` → vencidas; estudiado sin vencidas → null; `avisado` = hoy → null; solo vencidas activo y sin estudiar → vencidas. `soporteAvisos` + `textoSoporte` para los cinco casos (el denegado dice dónde reactivarlo y el de iPhone dice que hay que instalar la app). (AC-15 a AC-18)
  - Archivos: `tests/recordatorio.test.mts` (nuevo).
- [ ] 1.14 [P] Implementar: `src/scripts/recordatorio.ts`.
  - Archivos: `src/scripts/recordatorio.ts`.
- [ ] 1.15 [C] Punto de control: comandos completos y `test:ui` entero (las métricas nuevas no deben cambiar nada visible; `datos.spec` en verde); anotar.

## Fase 2 — Motivación en Hoy

- [ ] 2.1 Test (falla primero): `tests/ui/motivacion.spec.ts` con la opción `progreso`. (a) ayer sí y hoy no → línea de racha en riesgo con el número; (b) último día hace 2 días → racha rota con "reinicia" y los minutos; (c) hace 5 días → mensaje de regreso con **un** botón que abre el paso más corto (`#t-ahora` con su nombre, foco en él); (d) hoy estudiado → racha viva; (e) progreso vacío → primera; (f) racha 7 sin hitos → un aviso "7 días seguidos" con "Cerrar"; se anuncia en `#anuncio`; al cerrar desaparece; al recargar no vuelve; `hitos` guardado contiene `racha-3` y `racha-7`; (g) semana del plan completa y mazo al día → su aviso, uno cada vez; (h) el botón principal de Hoy sigue en el primer pantallazo a 390×844 y 360×800 con aviso; (i) progreso anterior a la feature (el ficticio) sin errores en consola; (j) con D-3: "Ya lo hice" en un paso deja hoy como día estudiado. (AC-14, AC-19, AC-23 a AC-27)
  - Archivos: `tests/ui/motivacion.spec.ts`.
- [ ] 2.2 Implementar: `#hoyAnimo` bajo `#hoyMeta` en la cabecera de Hoy; estilos `.hoy-animo` (una línea con el icono `flame`) y el modificador `.aviso.ok` (fichas `--ok`/`--ok-soft`).
  - Archivos: `src/pages/index.astro`, `src/styles/global.css`.
- [ ] 2.3 Implementar: `pasoCortoDeHoy()` y `hechosHitos()` en `progress.ts`; `abrirPaso(i)` en `plan.ts` (usa `elegido`, `setOpenDay`, `render` y `enfocarAhora`; no guarda nada al pintar).
  - Archivos: `src/scripts/progress.ts`, `src/scripts/views/plan.ts`.
- [ ] 2.4 Implementar: `src/scripts/views/animo.ts` → `renderAnimo()`: `mensajeHoy` con `estadoRacha(S.streak.days, hoy UTC, estudioHoyLocal(...))` y el botón único → `abrirPaso`; aviso de `hitoPendiente`: lo marca en `S.hitos` en memoria sin `save()`, "Cerrar" guarda, se anuncia la primera vez en la carga. En `main.ts`: `PINTA.hoy` y el oyente de estadísticas llaman a `renderAnimo`.
  - Archivos: `src/scripts/views/animo.ts`, `src/scripts/main.ts`.
- [ ] 2.5 **[DEC D-3]** Implementar: `setStep(n, i, true)` llama a `touchDay()`. Sin visto bueno, se descarta y 2.1(j) se quita.
  - Archivos: `src/scripts/progress.ts`.
- [ ] 2.6 [C] Punto de control: comandos + `motivacion.spec`, `hoy.spec`, `datos.spec`, `caracterizacion.spec`, `navegacion.spec`; capturas de Hoy en sus cinco casos (390 y 1440, claro y oscuro); anotar.

## Fase 3 — Recordatorios

- [ ] 3.1 Test (falla primero): `tests/sw.test.mts`: `destinoAviso()` da `<scope>#hoy` por defecto, acepta una URL del mismo origen bajo el scope y descarta una de otro origen; el SW registra `notificationclick`. (AC-20)
  - Archivos: `tests/sw.test.mts`.
- [ ] 3.2 Implementar: `destinoAviso` y `notificationclick` en `public/sw.js` (cierra la notificación; enfoca una ventana de la app y la navega a `#hoy`, o `clients.openWindow`). Comprobar que `npm run build` conserva el manejador en `dist/sw.js`.
  - Archivos: `public/sw.js`.
- [ ] 3.3 Test (falla primero): `tests/ui/util/avisos.ts`, un `addInitScript` que sustituye `Notification` (permiso configurable, cuenta `requestPermission`) y `ServiceWorkerRegistration.prototype.showNotification` (apunta llamadas), más `tests/ui/recordatorios.spec.ts`: (a) por defecto los dos interruptores apagados y 0 peticiones de permiso al abrir la app y Ajustes (AC-15); (b) activar el diario pide permiso una vez; concedido → clave guardada con la hora (AC-15, AC-16); (c) denegado → texto de qué hacer y el interruptor vuelve a apagado (AC-18); (d) sin API → texto explicativo y mención del recordatorio dentro de la app (AC-18); (e) cambiar la hora y el aviso de vencidas por separado (AC-16); (f) con `page.clock` a las 18:59 locales sin estudiar, pasadas las 19:00 → una notificación con el paso de hoy; estudiado hoy → ninguna; estudiado con vencidas → la de vencidas; una sola por día (AC-17, D-5); (g) abrir en `#gram` sin estudiar → `toast` con el texto del recordatorio, una vez (AC-19); (h) teclado: interruptores y hora alcanzables con Tab y con su rótulo.
  - Archivos: `tests/ui/util/avisos.ts`, `tests/ui/recordatorios.spec.ts`.
- [ ] 3.4 Implementar: `src/scripts/avisos.ts`: `programarAvisos()` (`setTimeout` con `msHastaAviso`; reprograma en `visibilitychange` y al cambiar ajustes; al saltar: `pullAndMerge()` si hay sesión y red, `avisoQueToca`, `swReg.showNotification` o `new Notification` en `try`, escribe `avisado`) y `avisoAlAbrir(vista)`. `main.ts` los llama tras `arrancar()`.
  - Archivos: `src/scripts/avisos.ts`, `src/scripts/main.ts`.
- [ ] 3.5 Implementar: `recordatorioCard()` en Ajustes: `fieldset` + `legend` "Recordatorios", casilla "Recordatorio diario", `input type="time"` con `label`, casilla "Avisar si hay tarjetas vencidas" y `p role="status"` con `textoSoporte`. El permiso solo se pide al activar. Icono `i-bell` en el sprite.
  - Archivos: `src/scripts/views/settings.ts`, `src/components/Iconos.astro`.
- [ ] 3.6 Comprobar que la copia de seguridad (`backupCard`) exporta solo `S` y no la clave del recordatorio; si no, anotarlo como hallazgo (no se cambia).
  - Archivos: `progress.md`.
- [ ] 3.7 Test (falla primero, solo con D-2): `tests/sw.test.mts`: `avisoDe()` del SW da lo mismo que `avisoQueToca` en la tabla de 1.13; `activate` no borra la caché `ruta-recordatorio`.
  - Archivos: `tests/sw.test.mts`.
- [ ] 3.8 **[DEC D-2]** Implementar: espejo `/__recordatorio` en Cache Storage (al guardar ajustes y al ocultar la página); registro de `periodicSync` con la etiqueta `recordatorio` si existe y hay permiso; `periodicsync` en `sw.js` con `avisoDe()`; `activate` excluye la caché. Sin visto bueno: 3.7 y 3.8 descartadas.
  - Archivos: `src/scripts/avisos.ts`, `public/sw.js`.
- [ ] 3.9 [C] Punto de control: comandos + `recordatorios.spec`, `datos.spec`, `caracterizacion.spec`; prueba manual en Edge con la app instalada (permiso real, notificación real, clic → Hoy); anotar lo no verificable (iPhone, Android).

## Fase 4 — Refuerzo por respuesta

- [ ] 4.1 Test (falla primero): `tests/ui/refuerzo.spec.ts`. Para cada módulo, una respuesta fallada y otra acertada. Tras el fallo: `.explain[data-res="bad"]` con la etiqueta en texto, la respuesta buena, la razón del ítem y la frase; `#anuncio` recibe un texto con la respuesta buena; el foco no está en el bloque y no cae en `body` (D-4); ningún bloque de corrección con `style` en línea; ninguna frase casa con las prohibidas. Repetir el mismo fallo en el repaso → "Punto a repasar". Casos: gramática, UoE (transformación y open cloze), prueba rápida (opción y escrita), vocabulario, Mis palabras, lectura, escucha (pases 1–2 sin razón, pase 3 con razón), dictado, Hoy (drills en línea y `respuesta()`). Simulacro y diagnóstico: nada durante la prueba; la frase en el repaso final. (AC-1 a AC-6)
  - Archivos: `tests/ui/refuerzo.spec.ts`.
- [ ] 4.2 Implementar: `src/scripts/views/correccion.ts` (`refuerzoDe`, `bloqueRefuerzo`, `anunciarRefuerzo`) y estilos `.explain[data-res="ok"|"bad"|"warn"]` y `.refuerzo-frase` con fichas (sustituyen los estilos en línea).
  - Archivos: `src/scripts/views/correccion.ts`, `src/styles/global.css`.
- [ ] 4.3 [P] Implementar: gramática (`grammar.ts:123-140`). Bloque común; `fallos` de `rec[i] === false` previo; anuncio en el clic; foco a "Siguiente" tras volver a pintar; `bump("gram", ok, "gram:" + u.id)`.
  - Archivos: `src/scripts/views/grammar.ts`.
- [ ] 4.4 [P] Implementar: Use of English (`campo()` `uoe.ts:120-152`). Bloque común con la respuesta aceptada; `fallos` del registro previo; `bump("uoe", ok, "uoe:" + serie)`.
  - Archivos: `src/scripts/views/uoe.ts`.
- [ ] 4.5 [P] Implementar: prueba rápida (`resolver()` `quiz.ts:282-310`). Bloque común; se mantiene el foco en "Siguiente"; `bump(área, ok, punto)`.
  - Archivos: `src/scripts/views/quiz.ts`.
- [ ] 4.6 [P] Implementar: vocabulario (`resolver()` `vocab.ts:321-347`). Conserva su `.fb`, quita el `role=status` creado al vuelo, añade `.refuerzo-frase` y `anunciarRefuerzo`; `gradeCard` pasa `"vocab:" + mazo` como punto.
  - Archivos: `src/scripts/views/vocab.ts`, `src/scripts/progress.ts`.
- [ ] 4.7 [P] Implementar: Mis palabras (`corregir()` `mine.ts:106-150`). Bloque común con `extra` (significado, ejemplo, caja); "No era esa" pasa a la etiqueta común; `fallos = w.fails`.
  - Archivos: `src/scripts/views/mine.ts`.
- [ ] 4.8 [P] Implementar: lectura (`reading.ts:478-503`) y escucha (`listening.ts:166-191`, la razón solo en el pase 3). Foco a "Siguiente" o a la siguiente pregunta.
  - Archivos: `src/scripts/views/reading.ts`, `src/scripts/views/listening.ts`.
- [ ] 4.9 [P] Implementar: dictado (`pintarCorreccion()` `dictation.ts:191-215`). Frase según `pct ≥ 80` y anuncio con aciertos de palabras; la tira de colores no cambia.
  - Archivos: `src/scripts/views/dictation.ts`.
- [ ] 4.10 [P] Implementar: pasos del plan (`plan.ts:83-99` y `respuesta()` `plan.ts:166-196`) con el bloque común.
  - Archivos: `src/scripts/views/plan.ts`.
- [ ] 4.11 [P] Implementar (D-1, AC-6): frase de refuerzo en los repasos finales de simulacro (`mock.ts:368-381`) y diagnóstico (`diagnostic.ts:212-229`), con el bloque común dentro de cada `details`. Nada durante la prueba.
  - Archivos: `src/scripts/views/mock.ts`, `src/scripts/views/diagnostic.ts`.
- [ ] 4.12 [C] Punto de control: comandos + `refuerzo.spec`, `caracterizacion.spec` (textos cambiados a propósito, anotados), `datos.spec`, `componentes.spec`; `grep` sin `border-left-color:var(--ok)` en `src/scripts/views`; anotar.

## Fase 5 — Cierre de tanda y de lectura

- [ ] 5.1 Test (falla primero): `tests/ui/cierre.spec.ts`. Para vocabulario, gramática (unidad), UoE (serie), prueba rápida, lectura (preguntas), escucha (preguntas) y Mis palabras (cola): el cierre dice "N de M", hasta 3 dominados y hasta 3 que se resistieron, con texto. Con fallos, "Repasar las K falladas" inicia una tanda solo con esas ("1 / K") que se pueden volver a responder. Sin fallos, lo dice y ofrece "Siguiente paso: <paso de hoy>" → Hoy con ese paso enfocado. "Cerrar" o "Volver" lo quita. El lateral y la barra siguen funcionando con el cierre visible (no es modal). El título recibe el foco y se anuncia; `#vocFin` sigue siendo "Tanda terminada". (AC-7 a AC-10)
  - Archivos: `tests/ui/cierre.spec.ts`.
- [ ] 5.2 Implementar: `src/scripts/views/cierre.ts` → `cierreTanda()`, que mueve el marcado de `.ses-fin` de `vocab.ts:473-495`. Vocabulario lo usa con sus botones extra (otra tanda, Mis palabras, nota de pistas). Sin CSS duplicado.
  - Archivos: `src/scripts/views/cierre.ts`, `src/scripts/views/vocab.ts`.
- [ ] 5.3 [P] Implementar: gramática. `resumen()` → `cierreTanda`; repaso con un `Set` `reintento` en memoria (los registros se sobrescriben, no se borran).
  - Archivos: `src/scripts/views/grammar.ts`.
- [ ] 5.4 [P] Implementar: UoE. `resumen()` → `cierreTanda`; repaso de los ítems con `ok: false` de la serie mediante `reintento`.
  - Archivos: `src/scripts/views/uoe.ts`.
- [ ] 5.5 [P] Implementar: prueba rápida. `resultado()` → `cierreTanda` (tiempo y mejor marca como `extra`); repaso = prueba nueva solo con las falladas (sin cambiar `registrar()`).
  - Archivos: `src/scripts/views/quiz.ts`.
- [ ] 5.6 [P] Implementar: lectura y escucha. Al terminar las preguntas, `cierreTanda` en vez de `renderInput()` o del `toast` de `terminar()`; repaso con `reintento`; `marcarLeido`, `tally` y el pase 3 de la escucha no cambian.
  - Archivos: `src/scripts/views/reading.ts`, `src/scripts/views/listening.ts`.
- [ ] 5.7 [P] Implementar: Mis palabras. Con ≥ 1 respondida en la visita y la cola vacía, `cierreTanda` antes de "Nada pendiente ahora"; el repaso pregunta las falladas.
  - Archivos: `src/scripts/views/mine.ts`.
- [ ] 5.8 [C] Punto de control: comandos + `cierre.spec`, `vocabulario.spec`, `caracterizacion.spec`, `datos.spec`; anotar.

## Fase 6 — Resumen semanal

- [ ] 6.1 Test (falla primero): `tests/ui/semana.spec.ts`. Con el ficticio más contadores sembrados en los últimos 7 días: minutos, días activos, aciertos por destreza en % con texto, hasta 3 puntos débiles con su nombre (título de unidad, nombre de mazo o serie), y "Hoy toca: <paso>", que lleva al paso con foco en `#t-ahora`. Con progreso vacío: estado vacío que explica qué saldrá, sin "0". Con el ficticio sin métricas nuevas: la sección de destrezas dice que aparecerá, sin 0 %. Sin errores en consola. (AC-11 a AC-14)
  - Archivos: `tests/ui/semana.spec.ts`.
- [ ] 6.2 Implementar: `#semanaCard` como primera tarjeta de "Tu progreso completo"; `semana()` en `panel.ts` con `resumenSemana` (contadores de las dos rutas) y nombres resueltos con `T()`; `.metricrow` y `.meter` sin CSS nuevo; el enlace usa `abrirPaso`.
  - Archivos: `src/components/views/Panel.astro`, `src/scripts/views/panel.ts`.
- [ ] 6.3 [C] Punto de control: comandos + `semana.spec`, `hoy.spec`, `datos.spec`, `caracterizacion.spec`; anotar.

## Fase 7 — Transversal y revisiones

- [ ] 7.1 Test (falla primero): `tests/ui/refuerzo-transversal.spec.ts`. Sin red (`context.setOffline(true)`) y con cuenta local: motivación, Ajustes de recordatorios, refuerzo, cierre y resumen funcionan (AC-21). Claro y oscuro (y sepia si cuesta poco): contraste con `contrasteDeNodo` en la línea de Hoy, `.aviso.ok`, `.explain[data-res]` y el cierre. 320 px: `sinScrollHorizontal` y `dianas44` en Hoy con aviso, la tarjeta de Ajustes, el cierre y el resumen. Teclado: `recorridoTab` llega a "Cerrar" del aviso, a los controles de Ajustes y a los botones del cierre con foco visible. Movimiento reducido: ningún elemento nuevo con animación o transición. (AC-21, AC-22)
  - Archivos: `tests/ui/refuerzo-transversal.spec.ts`.
- [ ] 7.2 Corregir lo que falle en 7.1. Cada arreglo vuelve a la tarea que lo introdujo y se anota.
- [ ] 7.3 Test + implementar: añadir las parejas nuevas (texto sobre `--ok-soft` y `--warn-soft` en los bloques nuevos) a la tabla de contraste de `tests/fichas.test.mts`. (AC-22)
  - Archivos: `tests/fichas.test.mts`.
- [ ] 7.4 Revisiones sobre el diff completo: `/code-review`, `design:accessibility-review` y `break-ui` (nombre de paso largo, 999 tarjetas vencidas, racha de 365, hora 00:00 y 23:59, permiso concedido y luego retirado, progreso de hace un año). Los hallazgos altos o críticos vuelven a su tarea de origen y se revisan otra vez.
- [ ] 7.5 Marcar AC-1 a AC-27 en `spec.md` y anotar en `progress.md` cómo se comprobó cada uno (test o prueba manual) y lo no verificado (lector de pantalla real, iPhone, Android).
  - Archivos: `specs/refuerzo-seguimiento-recordatorios/spec.md`, `progress.md`.
- [ ] 7.6 [C] Verificación final: `npm run build`, `npm test`, `npm run test:plan`, `npm run check` y `npm run test:ui` completos en verde; `git diff --stat src/data` vacío; `datos.spec` y `caracterizacion.spec` en verde; `master` intacto. Anotar números frente a la línea base de 0.1.

## Resumen

| Fase | Tareas | `[C]` |
|---|---|---|
| 0 Línea base y coordinación | 0.1–0.4 | 0.5 |
| 1 Datos y módulos puros | 1.1–1.14 | 1.15 |
| 2 Motivación en Hoy | 2.1–2.5 | 2.6 |
| 3 Recordatorios | 3.1–3.8 | 3.9 |
| 4 Refuerzo por respuesta | 4.1–4.11 | 4.12 |
| 5 Cierre de tanda | 5.1–5.7 | 5.8 |
| 6 Resumen semanal | 6.1–6.2 | 6.3 |
| 7 Transversal y revisiones | 7.1–7.5 | 7.6 |

## Dependencias externas

| Tarea | Depende de | Fuente |
|---|---|---|
| Fase 2 (`index.astro`, `plan.ts`) | `rediseno-limpio` 5.5, 5.6 y 5.11 cerradas o sin empezar | `ORDEN.md` (0.2) |
| Fases 4–5 (vistas) | Antes de `rediseno-limpio` 7.1–7.12 en esos archivos | `ORDEN.md` (0.2) |
| 3.5 (Ajustes) | Antes de `rediseno-limpio` 7.13 | `ORDEN.md` |
| 3.7–3.8 | D-2 | 0.3 |
| 2.5 | D-3 | 0.3 |
| 4.11 | D-1 | 0.3 |
