# Progreso: Recursos didácticos

## Fase 0 — Verificación y línea base (2026-12-08)

### 0.1 Verificación de URLs (parte automática)

Hecha con descarga automática (WebFetch). Lo que bloquea a los bots queda **por verificar** a mano en un navegador por el dueño ([AUT]).

| Sitio | Qué se probó | Resultado | Estado |
|---|---|---|---|
| Cambridge Dictionary | `https://dictionary.cambridge.org/search/direct/?datasetsearch=english&q=take%20off` | HTTP 403 (bloquea bots) | Por verificar |
| Oxford Learner's | `https://www.oxfordlearnersdictionaries.com/search/english/?q=take%20off` | HTTP 403 | Por verificar |
| WordReference | `https://www.wordreference.com/es/translation.asp?tranword=take%20off` | HTTP 418 | Por verificar |
| Forvo | `https://forvo.com/word/caf%C3%A9/#en` | HTTP 403 | Por verificar |
| YouGlish | `https://youglish.com/pronounce/take%20off/english` | Abre "How to pronounce take off in English" | **Verificada** |
| LyricsTraining | `https://lyricstraining.com/`, `https://lyricstraining.com/en` | Las dos abren; `/en` lista canciones en inglés. La web no dice límite gratuito ni cuenta | Sección en inglés **verificada**; límite gratuito de la web por verificar |
| BBC Learning English | `https://www.bbc.co.uk/learningenglish/` | La herramienta no puede descargar bbc.co.uk | Por verificar |
| TED | `https://www.ted.com/` | Abre la portada | Portada **verificada** |
| TED-Ed | `https://ed.ted.com/` | Abre la portada | Portada **verificada** |

Para el dueño, en un navegador:
- Cambridge, Oxford, WordReference y Forvo: probar *take off*, *café*, *don't*, *look forward to* con las plantillas de `plan.md`.
- Si Cambridge necesita guiones en las expresiones (`take-off`) o su `search/direct` ya resuelve los espacios.
- Coste, cuenta y anuncios de cada sitio; límite gratuito real de LyricsTraining en la web; anuncios de YouGlish.

Las plantillas del plan **no cambian**: las no verificadas se quedan en el catálogo y siguen pasando por el constructor seguro (`urlDeBusqueda`), con su test. Anexo A del spec actualizado solo con lo confirmado (YouGlish, LyricsTraining `/en`, portadas de TED).

### 0.2 Línea base (antes de tocar nada)

| Comando | Resultado |
|---|---|
| `npm test` | verde: 254/254 |
| `npm run test:plan` | verde: "Plan correcto en todas las rutas" |
| `npm run check` | verde: 0 errores, 0 avisos (243 archivos) |
| `npm run build` | verde |
| `npm run test:ui` | verde: 280 pasan, 2 omitidos |

### 0.3 [C] Punto de control

Plantillas: YouGlish confirmada; Cambridge, Oxford, WordReference y Forvo por verificar (sin cambios en `plan.md`). Línea base toda en verde.

## Fase 1 — Catálogo (2026-12-08)

- 1.1 `tests/herramientas.test.mts` (6 tests) escrito y visto fallar (`ERR_MODULE_NOT_FOUND`).
- 1.2 `src/data/herramientas.ts` con `GRUPOS`, las 8 herramientas y `DESTINO_POR_DEFECTO`. Test en verde.
  - LyricsTraining enlaza a `https://lyricstraining.com/en` (sección en inglés verificada en 0.1).
  - YouGlish lleva `anuncios: true` mientras no se verifique: se avisa de más antes que de menos.
  - Consignas y la línea de `limite` de LyricsTraining en **borrador** hasta la revisión del dueño (5.3, D-6).

## Fase 2 — Lógica pura (2026-12-08)

- 2.1/2.2 `limpiarPalabra` y `MAX_PALABRA`: test visto fallar, luego verde.
- 2.3/2.4 `urlDeBusqueda`: test visto fallar, luego verde. Cubre las 5 plantillas con *take off*, `café`, `don't`, `&`, `?`, `#`, `/`, `%`, `../x`, `https://evil.example`, `<script>`, `a&b=c`; origen y prefijo de la plantilla intactos; vacío o sin plantilla → `null`; plantilla `http:` o con `{w}` en el host → `null`. Sin campo `espacios` (0.1 no confirmó que Cambridge pida guiones).
- 2.5/2.6 `destinosDeRuta`, `destinoInicial`, `herramientasPorGrupo` (con catálogo inyectable para probar grupos vacíos), `etiquetasAcceso`: test visto fallar, luego verde. `buscar-palabra.ts` no usa `window`, `document`, `localStorage` ni `fetch` (grep). No existe todavía el test de límites de ADR 0005.

### 2.7 [C] Punto de control

| Comando | Resultado |
|---|---|
| `npm test` | verde: 272/272 (254 + 18 nuevos) |
| `npm run test:plan` | verde |
| `npm run check` | verde: 0 errores, 0 avisos |
| `npm run build` | verde |

AC cubiertos por tests: AC-6, AC-7 (`herramientas.test.mts`); AC-13, AC-14, AC-16, AC-25 (`buscar-palabra.test.mts`; AC-25 también en el catálogo). AC-2, AC-3, AC-4, AC-24 cubiertos en su parte pura; falta la vista (fase 4).

## Fase 3 — Destino recordado (2026-12-08)

- 3.1 `src/scripts/destino-recordado.ts`: `leerDestino`/`guardarDestino`, clave `ruta-b1b2-diccionario`, `try/catch` como `pulse.ts`. Sin test propio (envoltura sin lógica; el ida y vuelta se prueba en la UI, 4.3).
- Borrado de datos: `resetState()` (`state.ts`) solo quita `ruta-b1b2-v1`, no limpia una lista de claves; `CLAVES_POR_CUENTA` (`cuenta-local.ts`) solo mueve progreso y versión de sincronización entre cuentas. La clave nueva es del aparato, como `ruta-b1b2-sin-pulso`, así que **no debe entrar** en ninguna de las dos. Tras un reinicio solo se recordará el diccionario elegido. Nada que cambiar.

### 3.2 [C] Punto de control

| Comando | Resultado |
|---|---|
| `npm test` | verde: 272/272 |
| `npm run test:plan` | verde |
| `npm run check` | verde: 0 errores, 0 avisos (248 archivos) |
| `npm run build` | verde |

Siguiente: fase 4 (vista), bloqueada hasta rediseno-limpio 2.2 y `docs/diseno/direccion-v3.md` (`specs/ORDEN.md`). Pendiente del dueño: resto de la 0.1 y la 5.3.

## 2026-12-08 — Revisión de código (orquestador)
- Hallazgo menor en `urlDeBusqueda`: una palabra solo de puntos (`..`) se normalizaba como segmento y se comía la ruta fija de la plantilla (mismo host, página equivocada). Test nuevo en rojo, arreglo comprobando que el href normalizado conserva el prefijo de la plantilla. `npm test` 273/273, `npm run check` 0 errores.
- Seguridad: host y esquema fijados por la plantilla, palabra codificada, sin DOM ni red. Sin hallazgos.
