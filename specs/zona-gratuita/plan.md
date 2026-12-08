# Zona gratuita — Plan técnico

Fuente funcional: `specs/zona-gratuita/spec.md` (AC-1 a AC-31). Constitución: principios 6–10; principio 8 tal como lo enmendó `landing-y-acceso` (la parte pública funciona sin cuenta y no guarda nada). Se apoya en lo ya construido por `landing-y-acceso` fases 1–3 (`specs/landing-y-acceso/progress.md`).

Hechos del código que condicionan el plan (leídos el 2026-11-11):

| Hecho | Dónde | Consecuencia |
|---|---|---|
| La landing es una página, `src/pages/bienvenida.astro` → `/bienvenida/`, con entrada `src/scripts/landing/main.ts` | `bienvenida.astro`, `landing/main.ts` | Las páginas nuevas cuelgan de `/bienvenida/` (el respaldo sin red de `sw.js` ya trata todo lo de debajo como parte pública). |
| `muestra-datos.ts` importa de forma estática `diagnostic.ts`, `decks.ts`, `listening.ts` y `uoe.ts` de cada ruta; esos cuatro archivos ya están en el esqueleto | `landing/muestra-datos.ts`, progress de landing 3.17 | Mazos, Use of English y escucha extra no cuestan bytes: ya se descargan. |
| Lo que falta (`grammar.ts`, `reading.ts`, `writing.ts`, `speaking.ts`) pesa por ruta ≈ 8,5 + 2,3 + 7,6/4,7 + 2,5 KB gzip | medido con `gzip -c` | Unos 21 KB por ruta, 40 KB las dos: si entra en el esqueleto, la parte pública pasa de 48 a ~90 KB. Carga perezosa. |
| La app importa esos mismos archivos desde `src/data/<ruta>/index.ts` | `b1b2/index.ts`, `a2b1/index.ts` | Si la zona los importa con `import()`, Rollup los saca a trozos compartidos: la app y la zona descargan el mismo archivo, no dos copias. |
| `clasificar()` manda al esqueleto todo JS que no case con `/(a2b1\|b1b2\|reading\d?)\.<hash>.js` | `scripts/precache-lib.mts` | Un trozo `grammar.<hash>.js` iría al esqueleto (se instalaría siempre). Hay que clasificarlo como opcional. |
| `sw.js` guarda en caché cualquier archivo del mismo origen que se pide con red | `public/sw.js`, manejador `fetch` | Una actividad abierta una vez con red vuelve a abrir sin red (AC-27) sin código nuevo en el service worker. |
| `paginaSinRed()` devuelve `./bienvenida/index.html` para todo lo que cuelga de `/bienvenida/` | `public/sw.js:41` | Sin red, `/bienvenida/probar/` abriría el inicio. Hay que mapear cada página. |
| La primera unidad, mazo y tareas de cada ruta salen de `WEEKS[0]` (`a1`/`core1` en A2→B1, `g1`/`b1` en B1→B2); lectura, writing y speaking de la semana 1 son `READTEXT`, `WRITING[0]` y `SPEAK[0]` | `src/data/<ruta>/weeks.ts` | La selección gratuita se escribe con ids y se comprueba contra `WEEKS[0]` en un test, sin importar `weeks.ts` (21 KB) en el navegador. |
| `quiz.ts` (prueba rápida de la app) importa `state`, `track` y `progress` | `src/scripts/views/quiz.ts` | La zona no puede reutilizarlo (landing aislada). Se escribe una versión pura y pequeña (segunda aparición del patrón: aún no se extrae, principio 5). |
| Intervalos Leitner: `BOX_DAYS = [0, 0, 1, 3, 7, 21]` | `src/scripts/progress.ts:85` | La guía los dice; un test compara el texto con el código fuente. |
| `EXAMS` es contenido estático para Astro | `src/data/exams.ts` | La guía lo pinta en el build, sin JS. |

## Technical Approach

1. **Tres páginas públicas** bajo `/bienvenida/`: inicio (existe), zona gratuita (`probar/`) y guía (`como-funciona/`). Cabecera común con navegación. La guía es HTML estático generado en el build (casi sin JS); la zona es una página con un catálogo y un "lector de actividad" que carga cada actividad al abrirla.
2. **Selección gratuita declarada** en un único módulo puro (`zona/gratis.ts`): por ruta, ids de unidad, mazos, bloque de Use of English, lectura, writing y speaking. Un test la contrasta con `WEEKS[0]` y con los datos reales.
3. **Carga perezosa por ruta y tipo**: `zona/cargar.ts` hace `import()` del archivo de datos que haga falta (`grammar.ts`, `reading.ts`, `writing.ts`, `speaking.ts` de esa ruta) solo al abrir la actividad. Mazos, Use of English, escucha y diagnóstico vienen de los archivos que la landing ya trae.
4. **Precache**: las dos páginas nuevas al esqueleto; los trozos de datos que solo se alcanzan por `import()` desde la zona pasan a "opcional" (se guardan al usarse). Presupuesto con freno en el build.
5. **Sin estado**: todo en memoria, como la muestra. La única escritura sigue siendo el resultado del diagnóstico en `sessionStorage` (ya existe).
6. **Reutilizar la muestra**: `comun.ts` (tarjeta, respuestas, acciones finales), y las actividades de diagnóstico, tarjetas, escucha y Use of English del inicio se generalizan para aceptar más contenido sin cambiar lo que hace el inicio.

## Decisiones

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| Z-1 | Tres páginas (`/bienvenida/`, `/bienvenida/probar/`, `/bienvenida/como-funciona/`) | Todo en la página de inicio | El inicio tiene que explicar en una pantalla con una acción (AC-2 de landing); diez actividades y una guía larga lo romperían. Páginas propias = enlaces compartibles, menos JS en cada una y la guía sin JS. |
| Z-2 | Debajo de `/bienvenida/` | `/probar/` y `/guia/` en la raíz | La raíz es la app (K-1 de landing) y su guardián manda fuera a quien no tiene sesión; bajo `/bienvenida/` el respaldo sin red y la regla de redirección ya existen. |
| Z-3 | Actividad = hash en la zona (`#gramatica`, `#tarjetas-fa`, `#uoe-cloze`…) | Una página por actividad | Una sola entrada JS y un solo HTML en el esqueleto; Atrás y enlaces funcionan con `hashchange`. |
| Z-4 | Lo gratuito = semana 1 de cada ruta + tres mazos + primer bloque de UoE (tabla del spec) | Todo el contenido gratis; solo la muestra de hoy | Es una muestra completa de cada destreza sin regalar la ruta; los extras gratis no cuestan bytes. Decidido 2026-11-11 (OQ-1). |
| Z-5 | Selección por ids en `gratis.ts`, comprobada contra `WEEKS[0]` en un test | Importar `weeks.ts` en la zona | 21 KB menos por ruta; el test avisa si cambia la semana 1. |
| Z-6 | Carga perezosa por ruta y tipo con `import()` | Todo estático en el bundle de la zona | Presupuesto (AC-28). Con red, cada actividad tarda un trozo de ≤ 12 KB gzip. |
| Z-7 | Los trozos de datos que solo se alcanzan por `import()` desde la parte pública son "opcionales": se guardan al usarse, no al instalar | Meterlos en el esqueleto | +40 KB a cada instalación de la PWA, también para quien nunca abre la zona. Decidido 2026-11-11 (OQ-4). |
| Z-8 | Nombres de trozo explícitos para los datos (`datos-<ruta>-<archivo>.<hash>.js`) con `build.rollupOptions.output.chunkFileNames` y clasificación por **cierre estático**: un trozo de datos va al esqueleto solo si lo importa de forma estática el JS que cargan las páginas | Clasificar por nombre de módulo (`grammar.*.js`) | Las vistas de la app también pueden llamarse `grammar`, `writing`…; el nombre explícito evita falsos positivos, y el cierre estático deja en el esqueleto los cuatro archivos que necesita el inicio sin red. |
| Z-9 | Prueba rápida propia y pura (`zona/prueba.ts`) | Reutilizar `views/quiz.ts` | `quiz.ts` importa estado. Segunda aparición del patrón: no se abstrae aún (principio 5). |
| Z-10 | Writing: autocorrección con contador de palabras, lista `chk`, rúbrica y modelo a la vista bajo demanda; texto en memoria con "Copiar mi texto" | `sessionStorage` para el borrador | Coherente con AC-4 de landing. Decidido 2026-11-11 (OQ-2). |
| Z-11 | Speaking: cronómetro manual, sin micrófono | Grabación con `MediaRecorder` | Pedir permisos en una página pública sin cuenta asusta y no aporta sin corrección. Non-goal. |
| Z-12 | "¿Qué ruta es para mí?" = función pura sobre la puntuación del diagnóstico (`puntuar()` de `diag-muestra.ts`) y el orden de `TRACK_META` | Un cuestionario aparte | Ya hay diagnóstico por ruta y bandas por destreza; no hace falta contenido nuevo (principio 7). |
| Z-13 | La guía es HTML estático (Astro) que lee `EXAMS`, `TRACK_META` y el número de semanas del build; los intervalos Leitner se escriben en la página y un test los compara con `BOX_DAYS` | Importar `progress.ts` en el build | `progress.ts` importa `state.ts`, que lee `localStorage` al importarse. |
| Z-14 | Redirección con sesión: inicio y zona redirigen a la app (misma regla que hoy); la guía se puede leer con sesión y su cabecera dice "Volver a la app" | Las tres redirigen | Decidido 2026-11-11 (OQ-3). Practicar sin guardar teniendo cuenta confunde; leer la guía no. |
| Z-15 | "Entrar" desde zona y guía = enlace a `/bienvenida/#entrar`; el inicio, al ver ese hash, llama al enfoque del formulario que da `montarEntrada()` | Duplicar el formulario | El formulario es de `cuenta-y-perfil`; un solo sitio de entrada. |

## Arquitectura de información

### Páginas

```
/bienvenida/                 Inicio (existe). Gana: cabecera con navegación; enlace "Ver todo lo gratuito"
                             al final de "Prueba sin cuenta"; enlace "Cómo funciona" bajo la entradilla.
                             Acción principal: "Entrar con tu correo" (sin cambios; la gestiona cuenta-y-perfil).

/bienvenida/probar/          Zona gratuita.
  ├─ Cabecera de página: "Prueba gratis, sin cuenta" + entradilla (qué es gratis, que no se guarda nada).
  ├─ Ruta: selector de ruta + ayudante "¿Qué ruta es para mí?" (Z-12).
  ├─ Catálogo agrupado por destreza:
  │    Empieza aquí ......... Diagnóstico (10 preguntas) · Prueba rápida (10 preguntas, 5 min)
  │    Gramática ............ Unidad de la semana 1 (regla, trampa, N drills)
  │    Vocabulario .......... 3 mazos (nombre y nº de tarjetas de cada uno)
  │    Use of English ....... Transformaciones · Cloze · Formación de palabras
  │    Comprensión .......... Lectura · Escucha en tres pases
  │    Producción ........... Writing con autocorrección · Speaking parte 1
  ├─ Lector de actividad (#<actividad>): título, chip, cuerpo, acciones finales (AC-16).
  └─ Franja "Con cuenta tienes todo": resumen de 3 líneas + enlace a la tabla de la guía.
  Acción principal (relleno): ninguna en el catálogo; dentro de cada actividad la primaria es la de avanzar
  (p. ej. "Comprobar"), y "Entrar" es secundario. Cumple "máximo una".

/bienvenida/como-funciona/   Guía (estática).
  ├─ Índice local (enlaces de ancla).
  ├─ Cómo funciona: recorrido en 6 pasos (AC-18).
  ├─ El método: un día de 45 minutos (bloques reales, como el "día 37" del inicio), Leitner con BOX_DAYS,
  │  cuaderno de errores (AC-19).
  ├─ ¿Qué ruta es para mí?: TRACK_META.who + examen + enlace al diagnóstico en la zona (AC-23).
  ├─ Exámenes que prepara: tabla desde EXAMS y TRACK_META.exam (AC-20).
  ├─ Gratis o con cuenta: tabla (AC-22).
  ├─ Preguntas frecuentes: <details>/<summary> o h3 + párrafo (AC-21).
  └─ Acción principal (relleno): "Entrar" (enlace a /bienvenida/#entrar). Con sesión: "Volver a la app".
```

### Navegación
- Cabecera común `src/components/landing/CabeceraPublica.astro` (prop `actual: "inicio" | "probar" | "guia"`): marca, `<nav aria-label="Parte pública">` con tres enlaces y "Entrar" (discreto en inicio, donde el formulario ya está a la vista; enlace a `#entrar` en las otras). A 320–375 px la navegación pasa a una fila con desbordamiento envuelto (sin menú hamburguesa: son tres enlaces). La maqueta lo fija antes (AC-30).
- Enlaces cruzados: la guía enlaza a cada actividad concreta de la zona (`probar/#gramatica`); cada actividad terminada ofrece "Volver al catálogo".

## Contenido: qué va dónde

`src/scripts/landing/zona/gratis.ts` (puro, solo tipos y constantes):

```ts
export const GRATIS: Record<TrackId, {
  unidad: string;            // a1 | g1
  mazos: string[];           // [core1|b1, "fa", "prep"]
  lectura: 0;                // índice en la lista de lecturas (READTEXT)
  writing: 0;                // índice en WRITING
  speaking: 0;               // índice en SPEAK
  uoe: "uoe.ts";             // primer bloque: TRANS, CLOZE, WFORM
}>;
```

| Actividad | Archivo de datos | Ya en el esqueleto | Trozo perezoso |
|---|---|---|---|
| Diagnóstico | `<ruta>/diagnostic.ts` | sí | — |
| Tarjetas (3 mazos) | `<ruta>/decks.ts` | sí | — |
| Escucha | `<ruta>/listening.ts` | sí | — |
| Use of English (3 tipos) | `<ruta>/uoe.ts` | sí | — |
| Prueba rápida | `decks.ts` + `uoe.ts` + `grammar.ts` | parcial | `grammar` |
| Gramática | `<ruta>/grammar.ts` (`GRAM`, solo `dr` propios; no `drills2.ts`) | no | ≈ 8,5 KB |
| Lectura | `<ruta>/reading.ts` (`READTEXT`) | no | ≈ 2,3 KB |
| Writing | `<ruta>/writing.ts` (`RUBRIC`, `WRITING`) | no | ≈ 4,7–7,6 KB |
| Speaking | `<ruta>/speaking.ts` (`SPEAK`) | no | ≈ 2,5 KB |
| Guía | `exams.ts`, `tracks.ts` | build (HTML) | — |

`zona/cargar.ts`:

```ts
type Tipo = "gramatica" | "lectura" | "writing" | "speaking";
export async function cargar(ruta: TrackId, tipo: Tipo): Promise<…>   // import() por ruta y tipo
```

Cada `import()` está escrito literal (`import("../../../data/a2b1/grammar.ts")`) en una tabla por ruta, para que Vite cree un trozo por archivo. Errores: rechazo de `import()` → estado "No se pudo cargar" con "Reintentar"; `navigator.onLine === false` → "Necesitas conexión para abrir esta actividad la primera vez" (AC-27, AC-31).

## Módulos nuevos

| Archivo | Qué es | Importa | Test |
|---|---|---|---|
| `src/scripts/landing/zona/gratis.ts` | Selección gratuita por ruta (Z-4, Z-5) | tipos | `tests/zona-gratis.test.mts` |
| `src/scripts/landing/zona/cargar.ts` | `import()` por ruta y tipo; devuelve la pieza gratuita ya seleccionada | `gratis.ts`, datos | `tests/zona-gratis.test.mts` (identidad de objetos) |
| `src/scripts/landing/zona/prueba.ts` | `armarPrueba(fuente, azar)` → 10 preguntas; `corregir`; `porArea` | tipos, `norm` de `dom.ts` | `tests/zona-prueba.test.mts` |
| `src/scripts/landing/zona/palabras.ts` | `contarPalabras(texto)`, `rango("90–110" \| "100")`, `estado(n, rango)` → `corto/dentro/largo` | nada | `tests/zona-palabras.test.mts` |
| `src/scripts/landing/zona/ruta-para-mi.ts` | `recomendar(ruta, puntuacion, rutas)` → `{ruta, motivo: "quedarse"\|"bajar"\|"subir"}` | tipos | `tests/zona-ruta.test.mts` |
| `src/scripts/landing/zona/main.ts` | Entrada de `/probar/`: catálogo, hash → actividad, selector de ruta, redirección con sesión | `dom.ts`, `comun.ts`, actividades, `cuenta-local.ts` (solo `leerMarcador`/`puedeEntrar`, como hoy) | navegador |
| `src/scripts/landing/zona/{gramatica,lectura,uoe-bloque,prueba-vista,writing,speaking}.ts` | Una actividad cada uno, firma `Montar` de `comun.ts`, ≤ 200 líneas | `comun.ts`, `dom.ts`, `cargar.ts` | navegador |
| `src/pages/bienvenida/probar.astro` | Zona | `Base.astro`, `CabeceraPublica.astro` | navegador |
| `src/pages/bienvenida/como-funciona.astro` | Guía estática | `Base.astro`, `CabeceraPublica.astro`, `exams.ts`, `tracks.ts` | navegador + `tests/zona-guia.test.mts` |
| `src/components/landing/CabeceraPublica.astro` | Cabecera con navegación | — | navegador |

## Archivos existentes que cambian

| Archivo | Cambio | AC | Notas de coordinación |
|---|---|---|---|
| `src/pages/bienvenida.astro` | `<header>` → `CabeceraPublica`; enlace "Ver todo lo gratuito" tras `.l-rows`; enlace a la guía bajo la entradilla | 1, 3 | **No** toca el formulario (`#entrada`, `#enviado`, `#aviso*`, de `cuenta-y-perfil`), `#tuyo` ni "Con cuenta tienes todo". Mismo archivo que CYP fase 4: va después para no cruzar ediciones (ORDEN). |
| `src/scripts/landing/main.ts` | Si `location.hash === "#entrar"` → `irAlCorreo()` | 5 | Una línea, fuera de `montarEntrada`. CYP no toca este archivo (ORDEN), pero depende de que `montarEntrada()` siga devolviendo `irAlCorreo`. |
| `src/scripts/landing/comun.ts` | `Actividad` amplía su unión; `acciones()` acepta destino "volver" (`data-otra` en el inicio, `#` del catálogo en la zona) | 16 | Sin cambio visible en el inicio. |
| `src/scripts/landing/tarjetas.ts` | Acepta el mazo y el número de tarjetas por parámetro (el inicio sigue pasando 8 del primero) | 9 | |
| `src/scripts/landing/uoe.ts` | Acepta una lista de transformaciones (el inicio sigue con una) | 11 | Cloze y formación de palabras van en `zona/uoe-bloque.ts`. |
| `src/scripts/landing/diagnostico.ts` | El resultado añade la recomendación de ruta (`ruta-para-mi.ts`) | 23 | El guardado en `sessionStorage` no cambia. |
| `src/scripts/landing/muestra-datos.ts` | Exporta `FUENTES` (o una función) para que la zona use los mismos objetos | 6 | Sin cambios en `muestraDe`. |
| `scripts/precache-lib.mts`, `scripts/precache.mts` | Páginas nuevas en `PAGINAS`; clasificación por cierre estático (Z-8); presupuesto con freno | 27, 28 | |
| `astro.config.*` | `vite.build.rollupOptions.output.chunkFileNames`: trozos solo de `src/data/<ruta>/` → `datos-<ruta>-[name].[hash].js` | 28 | Afecta también a los trozos de la app: se comprueba que `esContenido` sigue clasificando bien los de rutas y lecturas. |
| `public/sw.js` | `paginaSinRed()` devuelve la página pública que corresponde (`probar/`, `como-funciona/`) y el inicio para el resto bajo `bienvenida/` | 27 | |
| `src/styles/global.css` | Reglas nuevas dentro del bloque `.landing`/`l-*` (navegación, catálogo, lector, cronómetro, tabla) | 29, 30 | Solo añade. Sin fichas nuevas salvo que la maqueta las pida. |
| `tests/landing-aislada.test.mts` | Recorre también subcarpetas de `src/scripts/landing/` | 26 | |
| `docs/diseno/maqueta-zona-gratuita.html` (nuevo) + `docs/diseno/capturas/*` | Inicio con cabecera, páginas `#probar` y `#como-funciona`, cabecera con navegación, estados de actividad | 30 | Aprobación del dueño antes de maquetar. |

## Data Model
Ninguno nuevo. No se escribe nada en `localStorage`, IndexedDB, cookies ni servidor. `sessionStorage["ruta-muestra-diag"]` sigue igual (formato `{v:1, track, respuestas, hecho}` de `relevo-diag.ts`). Estado de cada actividad: variables del módulo, se pierden al recargar.

## API Contracts
Ninguno. La zona y la guía no hacen peticiones a `/api/`. El inicio sigue haciendo las suyas (`GET /api/auth/session`, `POST /api/auth/request`), que son de `cuenta-y-perfil`.

## Contratos de los módulos puros

- `recomendar(ruta: TrackId, p: Puntuacion, rutas: TrackMeta[]): { ruta: TrackId; motivo: "quedarse" | "bajar" | "subir" }`
  - `p.pct < 50` y existe una ruta anterior en `rutas` → `bajar`.
  - `p.pct > 75` y ninguna banda `debajo` y existe una ruta siguiente → `subir`.
  - En otro caso → `quedarse`. Los umbrales son los de las bandas de `puntuar()` (50/75), no números nuevos.
- `armarPrueba(f: FuenteGratis, azar: () => number, n = 10): Pregunta[]` — reparto 4 gramática (drills de la unidad), 3 vocabulario (significado de una tarjeta de los mazos gratuitos con tres distractores del mismo mazo), 3 Use of English (transformaciones o formación de palabras, respuesta escrita). Sin repetidas. `azar` inyectable para tests deterministas.
- `contarPalabras(t)`: secuencias separadas por espacios con al menos una letra; `rango("90–110") = {min: 90, max: 110}`, `rango("100") = {min: 90, max: 110}` (±10 %; tolerancia orientativa que la pantalla dice tal cual, no una regla del examen), acepta guion y raya.

## Estrategia de carga y presupuesto

| Grupo | Qué | Cuándo se descarga | Presupuesto |
|---|---|---|---|
| Esqueleto público | Tres HTML, CSS común, JS de inicio y zona sin datos nuevos, los cuatro archivos de datos de la muestra por ruta | Al instalar la PWA | ≤ 80 KB gzip en total (hoy ≈ 48 KB). Las dos páginas y el JS de la zona: ≤ 25 KB gzip. |
| Trozos perezosos | `datos-<ruta>-{grammar,reading,writing,speaking}` | Al abrir la actividad; el service worker los guarda | ≤ 12 KB gzip cada uno |
| App | Igual que hoy; sus trozos de ruta adelgazan lo que salga a trozos compartidos | Igual que hoy (opcional / `WARM`) | Sin cambio neto |

Freno: `scripts/precache.mts` calcula el gzip de cada archivo del esqueleto público y de cada trozo `datos-*`; si supera el presupuesto, el build termina con error y dice qué archivo y cuánto. La lógica (`presupuesto(lista, tamaños, limites)`) es pura y se prueba en `tests/precache.test.mts`.

## Accesibilidad (AC-29)
- Foco: al abrir actividad, al `h2` de la tarjeta (`tabindex="-1"`); al volver al catálogo, al botón de la actividad de la que se viene.
- Anuncios: `anunciar()` de `dom.ts` para correcto/incorrecto, resultado, fin del cronómetro y cambio de ruta. Sin `aria-live` en el cuerpo entero (lección de landing 3.18).
- Contador de palabras: `aria-live="polite"` en un elemento aparte, actualizado como mucho una vez por segundo.
- Cronómetro: lo arranca la persona (WCAG 2.2.1 no aplica a un temporizador opcional); cifra en texto, sin animación con movimiento reducido.
- Tablas de la guía con `<th scope>`; FAQ con `<details>` nativo.
- Inglés con `lang="en"`; campos de respuesta con `autocapitalize="off"`, `spellcheck="false"`, 16 px.
- 320 y 375 px sin scroll horizontal; dianas de 44 px.

## Plan de tests (criterio → test)

| AC | Test |
|---|---|
| 6, 7, 17 | `tests/zona-gratis.test.mts`: ids existen; coinciden con `WEEKS[0]`; `cargar()` devuelve los mismos objetos que `src/data`; cada ruta de `TRACK_META` tiene selección o queda fuera explícitamente |
| 12 | `tests/zona-prueba.test.mts`: 10 preguntas, reparto, sin repetidas, solo contenido gratuito, determinista con semilla, corrección con `norm` |
| 13 | `tests/zona-palabras.test.mts`: conteo, rangos de todas las tareas `WRITING[0]`, estados |
| 23 | `tests/zona-ruta.test.mts`: bajar/subir/quedarse, extremos, ruta única |
| 19, 20 | `tests/zona-guia.test.mts`: lee `BOX_DAYS` del fuente de `progress.ts` y el HTML construido (o el `.astro`) y compara; nombres de `EXAMS` presentes |
| 26 | `tests/landing-aislada.test.mts` ampliado |
| 27, 28 | `tests/precache.test.mts` (páginas, cierre estático, presupuesto), `tests/sw.test.mts` (`paginaSinRed`) |
| 1–5 | `tests/ui/zona-navegacion.spec.ts` |
| 8–16, 31 | `tests/ui/zona-actividades.spec.ts` |
| 18–22 | `tests/ui/zona-guia.spec.ts` |
| 24, 25 | `tests/ui/zona-sin-estado.spec.ts` (foto del almacenamiento, cero peticiones a `/api/` y a hosts de IA) |
| 27 | `tests/ui/zona-offline.spec.ts` |
| 29, 30 | Utilidades de `tests/ui/util/` (contraste, layout, foco) en los tres tamaños; `design:design-critique` y `design:accessibility-review` |

## Conflictos con otras features

| Archivo | Quién más lo toca | Regla |
|---|---|---|
| `src/scripts/landing/entrada.ts`, marcado de entrada en `bienvenida.astro`, `tests/ui/landing-entrada.spec.ts` | `cuenta-y-perfil` | **No se tocan.** |
| `src/pages/bienvenida.astro` (cabecera y dos enlaces) | `cuenta-y-perfil` fase 4 (formulario en el mismo archivo) | Fase 5 de esta lista, después de CYP fase 4. `landing/main.ts` no lo toca CYP; la línea de `#entrar` solo depende de `irAlCorreo`. |
| `src/styles/global.css` | `rediseno-limpio`, `cuenta-y-perfil` | Solo añade reglas al final del bloque de la landing. |
| `scripts/precache*.mts`, `public/sw.js` | `ruta-b2-c1` fase 3 | Si C1 3.x está abierta, va primero; la clasificación nueva se prueba con sus casos. |
| `src/scripts/landing/diagnostico.ts`, `comun.ts`, `tarjetas.ts`, `uoe.ts`, `muestra-datos.ts` | `landing-y-acceso` (cerrada en esos archivos) | Los tests de `landing-muestra.spec.ts` y `muestra-datos.test.mts` siguen en verde. |
| `astro.config.*` | `backend-separado` fase 6 (mueve a `frontend/`) | Si BES 6.2 ya ocurrió, rutas en `frontend/`. |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| El cambio de nombres de trozos mueve archivos de la app entre esqueleto y opcional y rompe el estudio sin red con cuenta | Test de clasificación con la lista real del build antes y después; `landing-offline.spec` y la suite offline de la app en el punto de control. |
| El presupuesto se supera por el JS de las actividades | Freno en el build; actividades ≤ 200 líneas; sin dependencias nuevas. |
| `cuenta-y-perfil` cambia `montarEntrada()` y `irAlCorreo` desaparece | Dependencia explícita; la fase 5 se escribe contra la API que deje esa feature. |
| La semana 1 cambia de unidad o mazo | El test de `gratis.ts` contra `WEEKS[0]` falla y obliga a decidir. |
| Contenido en inglés largo a 320 px (tablas de rúbrica, cloze) | `break-ui` con el contenido más largo de cada ruta; tablas que pasan a lista en estrecho. |

## Decisiones del dueño (2026-11-11)
El dueño eligió los valores propuestos en las cinco preguntas: Z-4 (semana 1 gratis), Z-10 (borrador en memoria + "Copiar mi texto"), Z-14 (guía legible con sesión; inicio y zona redirigen), Z-7 (contenido nuevo solo al abrirlo). OQ-5: quiere aprobar la maqueta antes de maquetar; la maqueta es `docs/diseno/maqueta-zona-gratuita.html` (archivo aparte de `maqueta-rediseno.html`, que ya está aprobada y no se toca). La tarea 0.4 de `tasks.md` la produce y la 0.5 recoge su aprobación.
