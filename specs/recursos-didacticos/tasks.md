# Tareas: Recursos didácticos

> Fase 4 de SDD. Fuente: `spec.md` (AC-1 a AC-26, D-1 a D-6) y `plan.md`. Marcas: `[ ]` pendiente, `[~]` en curso, `[x]` hecha, `[C]` punto de control, `[AUT]` necesita al dueño.
> Rama: la de trabajo vigente (`redesign/ui`, según `.claude/CLAUDE.md`).

## Comandos de los puntos de control

Cada `[C]`: `npm test`, `npm run test:plan`, `npm run check`, `npm run build` y, desde la fase 4, `npm run test:ui`. Después: revisar las marcas de esta lista, contrastar con los AC del spec y anotar el resultado en `specs/recursos-didacticos/progress.md`. No se sigue con un comando en rojo.

## Dependencias externas

- **Fases 0 a 3** (verificación, datos y lógica pura) no dependen de nadie: pueden empezar ya.
- **Fases 4 y 5** (vista) empiezan **después** de `specs/rediseno-limpio/tasks.md` fase 2 (fichas nuevas en `global.css`, tareas 2.1 y 2.2) y de que exista `docs/diseno/direccion-v3.md`. La vista se construye con esas fichas y esa dirección, no con las actuales.
- Orden de archivos compartidos (`src/scripts/views/resources.ts`, `src/styles/global.css`): lo fija el coordinador en `specs/ORDEN.md`.

## Fase 0 — Verificación y línea base

- [~] 0.1 **[AUT o a mano en un navegador]** (parte automática hecha 2026-12-08; Cambridge, Oxford, WordReference, Forvo, BBC y condiciones de acceso quedan para el dueño, ver `progress.md`) Verificar los datos "por verificar" del anexo A para los ocho sitios de D-1: que cada portada abre; las plantillas de búsqueda de Cambridge, Oxford, WordReference y Forvo (probar *take off*, *café*, *don't*, *look forward to*); si Cambridge necesita guiones para expresiones; si YouGlish sigue en `/pronounce/{w}/english`; coste, cuenta y anuncios de cada sitio; el límite gratuito real de LyricsTraining en la web; la URL de la sección en inglés de LyricsTraining. Anotar los hallazgos en `progress.md` y actualizar la tabla del anexo A del spec (quitar "por verificar" solo de lo confirmado). Un sitio sin búsqueda directa queda como enlace normal (plan S-2).
  - Archivos: `specs/recursos-didacticos/progress.md`, `specs/recursos-didacticos/spec.md`.
- [x] 0.2 Línea base: correr `npm test`, `npm run test:plan`, `npm run check`, `npm run build` y `npm run test:ui`; anotar en `progress.md` qué está en verde y qué ya estaba en rojo antes de empezar.
  - Archivos: `specs/recursos-didacticos/progress.md`.
- [x] 0.3 [C] Punto de control: plantillas confirmadas (o descartadas) y línea base anotada. Si la 0.1 cambia alguna plantilla del plan, se corrige la tabla de plantillas de `plan.md` antes de seguir.

## Fase 1 — Catálogo de herramientas (datos)

- [x] 1.1 Test (falla primero): `tests/herramientas.test.mts`. Comprueba: los 8 `id` de D-1, sin repetir; `url` y plantillas `https:` con host en la lista permitida del plan; `rutas` no vacío y dentro de `a2b1`/`b1b2`/`b2c1`; una `consigna` no vacía por cada ruta declarada; `coste` nunca de pago y `limite` presente si es `gratis-con-limite`; exactamente un `{w}` por plantilla; los cuatro grupos de `GRUPOS` con al menos una herramienta en cada ruta; `DESTINO_POR_DEFECTO` = cambridge/cambridge/oxford, cada uno con plantilla y en su ruta, y nunca `wordreference`. Verlo fallar (el módulo no existe). (AC-2, AC-3, AC-4, AC-6, AC-7, AC-25, D-1, D-5)
  - Archivos: `tests/herramientas.test.mts`.
- [x] 1.2 Implementar `src/data/herramientas.ts` con los tipos, `GRUPOS`, las 8 herramientas (plantillas confirmadas en 0.1) y `DESTINO_POR_DEFECTO`. Las consignas las redacta quien implementa, en el tono de los textos actuales de Recursos (D-6); quedan como borrador hasta la 5.3. Test 1.1 en verde.
  - Archivos: `src/data/herramientas.ts`.

## Fase 2 — Lógica pura

- [x] 2.1 Test (falla primero): en `tests/buscar-palabra.test.mts`, `limpiarPalabra`: extremos, espacios internos múltiples y tabuladores, solo espacios → `""`, corte a 60 puntos de código sin partir un emoji. (AC-13)
  - Archivos: `tests/buscar-palabra.test.mts`.
- [x] 2.2 Implementar `limpiarPalabra` y `MAX_PALABRA` en `src/scripts/buscar-palabra.ts`. 2.1 en verde.
  - Archivos: `src/scripts/buscar-palabra.ts`.
- [x] 2.3 Test (falla primero): `urlDeBusqueda` para cada plantilla del catálogo con *take off*, `café`, `don't`, `&`, `?`, `#`, `/`, `%`, `../x`, `https://evil.example`, `<script>`, `a&b=c`; el host y la ruta de la plantilla no cambian nunca; vacío → `null`; destino sin plantilla → `null`. (AC-14, AC-16)
  - Archivos: `tests/buscar-palabra.test.mts`.
- [x] 2.4 Implementar `urlDeBusqueda` (sustitución del `{w}` con `encodeURIComponent` y comprobación con `new URL`). Si la 0.1 pidió guiones para Cambridge, añadir aquí `busqueda.espacios` con su caso en 2.3. 2.3 en verde.
  - Archivos: `src/scripts/buscar-palabra.ts`, (si hace falta) `src/data/herramientas.ts`.
- [x] 2.5 Test (falla primero): `destinosDeRuta` (solo con plantilla y en la ruta), `destinoInicial` (guardado válido; guardado de otra ruta, desconocido, vacío o `null` → por defecto de D-5), `herramientasPorGrupo` (orden de `GRUPOS`, filtro por ruta, sin grupos vacíos usando un catálogo de prueba), `etiquetasAcceso` (los seis textos de AC-3). (AC-2, AC-3, AC-4, AC-24, AC-25)
  - Archivos: `tests/buscar-palabra.test.mts`.
- [x] 2.6 Implementar las cuatro funciones. 2.5 en verde. Comprobar que el módulo no usa `window`, `document`, `localStorage` ni `fetch` (y que el test de límites de ADR 0005, si existe, sigue verde).
  - Archivos: `src/scripts/buscar-palabra.ts`.
- [x] 2.7 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`; AC-6, AC-7, AC-13, AC-14, AC-16, AC-25 cubiertos por tests; anotar en `progress.md`.

## Fase 3 — Destino recordado

- [x] 3.1 Implementar `src/scripts/destino-recordado.ts` (`leerDestino`, `guardarDestino`, clave `ruta-b1b2-diccionario`, `try/catch` como `pulse.ts`). Es una envoltura de dos líneas sin lógica propia: la interpretación del valor ya está probada en `destinoInicial` (2.5) y el ida y vuelta se prueba en la UI (4.3). Comprobar si el reinicio o "borrar mis datos" limpia las claves locales de la app y, si lo hace con una lista, anotar en `progress.md` si esta clave debe entrar (sin cambiarlo en esta tarea si toca otra feature). (AC-21, D-4)
  - Archivos: `src/scripts/destino-recordado.ts`.
- [x] 3.2 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`; anotar en `progress.md`.

## Fase 4 — Vista (después de rediseño-limpio 2.2 y de `direccion-v3.md`)

- [ ] 4.1 Test (falla primero): `tests/ui/recursos.spec.ts` con `fixtures.ts`/`fake-api.ts` y **todas las URLs externas interceptadas** (`context.route`). Sección "Herramientas para practicar" con sus cuatro grupos en a2b1 y en b1b2; cada herramienta con nombre, `que`, consigna de la ruta, `limite` si lo tiene y las tres etiquetas; los grupos actuales de `RES` y "Regla de oro" siguen; cada enlace externo con `target="_blank"`, `rel="noopener noreferrer"`, icono `aria-hidden` y nombre accesible "X, se abre en una pestaña nueva"; un texto con etiquetas en los datos de prueba se ve literal. (AC-1 a AC-4, AC-8 a AC-11)
  - Archivos: `tests/ui/recursos.spec.ts`.
- [ ] 4.2 Implementar en `src/scripts/views/resources.ts` la sección de herramientas con `herramientasPorGrupo(T().id)` y `etiquetasAcceso`, solo con `el()` e hijos de texto. 4.1 en verde.
  - Archivos: `src/scripts/views/resources.ts`.
- [ ] 4.3 Test (falla primero): "Buscar palabra" — etiquetas visibles asociadas; con botón y con Enter se abre una página nueva con la URL esperada (Cambridge en a2b1, y con cada destino del selector); `a&b=c` y `https://evil.example` abren una búsqueda en el mismo host; vacío → mensaje "Escribe una palabra para buscarla" en la región viva y foco en el campo, sin página nueva; destino por defecto por ruta; WordReference en la lista pero no preseleccionado; tras elegir Oxford y recargar, sigue Oxford; con la clave a un valor basura, se usa el por defecto sin error en consola. (AC-12 a AC-15, AC-17, AC-24, AC-25)
  - Archivos: `tests/ui/recursos.spec.ts`.
- [ ] 4.4 Implementar el formulario arriba de la vista (plan, "Vista" punto 1) con `limpiarPalabra`, `urlDeBusqueda`, `destinosDeRuta`, `destinoInicial`, `leerDestino`/`guardarDestino`, `anunciar()` y `window.open(url, "_blank", "noopener,noreferrer")`. 4.3 en verde.
  - Archivos: `src/scripts/views/resources.ts`.
- [ ] 4.5 Test (falla primero): sin conexión (`context.setOffline(true)`) la vista se pinta entera con el aviso "Sin conexión: los enlaces se abrirán cuando vuelvas a tener internet."; "Buscar" no abre página, muestra y anuncia "Necesitas conexión para abrir el diccionario" y deja la palabra; al volver la conexión el aviso desaparece sin recargar; entrar y salir de la vista varias veces no duplica avisos ni oyentes. (AC-18 a AC-20)
  - Archivos: `tests/ui/recursos.spec.ts`.
- [ ] 4.6 Implementar el aviso (`role="status"`) y los oyentes `online`/`offline` registrados una sola vez a nivel de módulo. 4.5 en verde.
  - Archivos: `src/scripts/views/resources.ts`.
- [ ] 4.7 [C] Punto de control: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui`; AC-1 a AC-25 contrastados; anotar en `progress.md`.

## Fase 5 — Piel, revisión y cierre

- [ ] 5.1 Test (falla primero) + implementar: en `tests/ui/recursos.spec.ts`, orden de tabulación del formulario y de los enlaces (`recorridoTab`), foco visible y contraste de texto, etiquetas de acceso, indicador externo y aviso con `contrasteDeNodo` en los dos temas (`TEMAS`), sin scroll horizontal a 360 px. Después, las reglas de la sección al final de `global.css` siguiendo `docs/diseno/direccion-v3.md`, solo con fichas (el test de fichas de rediseño-limpio no debe encontrar hex ni `rgb(` nuevos). (AC-9, AC-17, principio 10)
  - Archivos: `tests/ui/recursos.spec.ts`, `src/styles/global.css`, (si la dirección lo pide) `src/scripts/views/resources.ts`.
- [ ] 5.2 Revisión del diff: `/code-review`, `/simplify` y `/security-review` (entrada del usuario que acaba en una URL externa, AC-11 y AC-14); `design:design-critique` y `design:accessibility-review` sobre la vista. Los hallazgos altos vuelven a la tarea que los causó; anotar resultado en `progress.md`.
  - Archivos: `specs/recursos-didacticos/progress.md`.
- [ ] 5.3 **[AUT]** El dueño revisa las consignas de uso de las ocho herramientas y los textos de la vista; aplicar sus cambios en `src/data/herramientas.ts` y anotar la aprobación en `progress.md`. (AC-26, D-6)
  - Archivos: `src/data/herramientas.ts`, `specs/recursos-didacticos/progress.md`.
- [ ] 5.4 [C] Punto de control final: `npm test`, `npm run test:plan`, `npm run check`, `npm run build`, `npm run test:ui` en verde; las 26 AC marcadas en el spec con su evidencia (test o revisión); ningún non-goal implementado; anotar en `progress.md`. Publicar en `master` sigue necesitando el OK del dueño.

## Resumen

| Fase | Tareas | Puntos de control | Puede empezar |
|---|---|---|---|
| 0 Verificación y línea base | 3 | 1 | ya |
| 1 Catálogo | 2 | — | tras 0.3 |
| 2 Lógica pura | 7 | 1 | tras 1.2 |
| 3 Destino recordado | 2 | 1 | tras 2.7 |
| 4 Vista | 7 | 1 | tras 3.2 + rediseño-limpio 2.2 + `direccion-v3.md` |
| 5 Piel, revisión y cierre | 4 | 1 | tras 4.7 |
| **Total** | **25** | **5** | |
