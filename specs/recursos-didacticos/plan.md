# Plan: Recursos didácticos (herramientas externas y "buscar palabra")

> Fase 3 de SDD. Fuente: `spec.md` (AC-1 a AC-26, decisiones D-1 a D-6 del 2026-12-08). Capas según `docs/adr/0005-capas-y-limites-del-rediseno.md`.

## Supuestos

- **S-1** La tercera ruta (`b2c1`) todavía no está en `TrackId` (`src/data/types.ts`, `src/scripts/state.ts`) ni en `TRACK_META`. El catálogo declara sus rutas con un tipo propio que ya incluye `"b2c1"`, así que las herramientas y el destino por defecto de B2→C1 quedan escritos y empiezan a mostrarse solos cuando `ruta-b2-c1` añada la ruta. Esta feature no toca `TrackId`.
- **S-2** Las plantillas de búsqueda del anexo A que están "por verificar" se confirman a mano en la tarea 0.1. Si un sitio no admite la búsqueda directa, se queda en el catálogo como enlace normal, sin plantilla, y sale del selector de "Buscar palabra" (no se fuerza).
- **S-3** El aspecto visual sigue la dirección del rediseño en curso (`docs/diseno/direccion-v3.md`, cuando exista, y las fichas de `specs/rediseno-limpio/` fase 2). La lógica y los datos no dependen de ello. Las tareas de vista sí.

## Enfoque

Se amplía la vista Recursos que ya existe. No hay vista nueva, ni ruta de navegación nueva, ni endpoint, ni dependencia.

```
src/data/herramientas.ts            datos: catálogo de 8 herramientas + destino por defecto por ruta   (nuevo)
src/scripts/buscar-palabra.ts       lógica pura: limpiar, construir URL, destino inicial, agrupar       (nuevo)
src/scripts/destino-recordado.ts    leer/guardar el último destino en una clave local propia            (nuevo)
src/scripts/views/resources.ts      vista: pinta buscador, aviso sin conexión, herramientas y RES       (se amplía)
src/styles/global.css               reglas de la sección (solo fichas), al final del archivo            (se amplía)
tests/herramientas.test.mts         validación del catálogo (AC-6, AC-7, D-1, D-5)                     (nuevo)
tests/buscar-palabra.test.mts       lógica pura (AC-13, AC-14, AC-16, AC-24, AC-25)                     (nuevo)
tests/ui/recursos.spec.ts           Playwright: vista, enlaces, buscador, sin conexión, accesibilidad    (nuevo)
```

No se tocan: `src/data/{a2b1,b1b2,b2c1}/resources.ts` ni sus `index.ts` (regla 7), `src/data/types.ts`, `state.ts`, `api.ts`, `public/sw.js`, `Resources.astro` (el punto de montaje `#resOut` basta).

### Por qué un catálogo compartido y no uno por ruta

Las ocho herramientas son las mismas en las tres rutas; lo que cambia es en qué rutas aparecen y la consigna. Un archivo único con un campo `rutas` evita repetir ocho entradas en tres archivos y no obliga a editar los `index.ts` de cada ruta. Lo importa la vista, así que viaja en el bundle principal, que ya se precachea: la lista está disponible sin conexión (AC-18) sin tocar el service worker. Peso estimado: menos de 6 KB sin comprimir.

## Modelo de datos

`src/data/herramientas.ts` (tipos en el mismo archivo; ningún otro módulo los necesita todavía):

```ts
export type RutaHerramienta = "a2b1" | "b1b2" | "b2c1";          // S-1
export type GrupoHerramienta = "canciones" | "diccionarios" | "pronunciacion" | "escucha";

export interface Herramienta {
  id: string;                    // "cambridge", "oxford", "wordreference", "youglish", "forvo", "lyricstraining", "bbc", "ted"
  nombre: string;                // "Cambridge Dictionary"
  url: string;                   // portada (https)
  grupo: GrupoHerramienta;
  rutas: RutaHerramienta[];      // no vacío
  que: string;                   // una línea: qué se hace allí
  consigna: Partial<Record<RutaHerramienta, string>>;   // una por cada ruta de `rutas` (D-6)
  coste: "gratis" | "gratis-con-limite";                 // "de pago" no se admite (AC-6)
  limite?: string;               // obligatorio si coste = "gratis-con-limite"
  cuenta: "sin-cuenta" | "opcional" | "obligatoria";
  anuncios: boolean;
  busqueda?: { plantilla: string };   // p. ej. "https://youglish.com/pronounce/{w}/english"; un único {w}
}

export const GRUPOS: { id: GrupoHerramienta; titulo: string }[];   // orden de pintado (AC-2)
export const HERRAMIENTAS: Herramienta[];
export const DESTINO_POR_DEFECTO: Record<RutaHerramienta, string>; // a2b1/b1b2: "cambridge", b2c1: "oxford" (D-5)
```

Textos visibles de los datos de acceso (AC-3): `gratis` → "Gratis", `gratis-con-limite` → "Gratis con límite", `sin-cuenta` → "Sin cuenta", `opcional` → "Cuenta opcional", `obligatoria` → "Pide cuenta", `anuncios` → "Con anuncios" / "Sin anuncios". El mapa vive en `buscar-palabra.ts` (función `etiquetasAcceso`) para que lo pruebe un test sin DOM.

Plantillas iniciales (se confirman en 0.1; `{w}` = palabra limpia y codificada):

| id | plantilla | estado |
|---|---|---|
| cambridge | `https://dictionary.cambridge.org/search/direct/?datasetsearch=english&q={w}` | por verificar |
| oxford | `https://www.oxfordlearnersdictionaries.com/search/english/?q={w}` | por verificar |
| wordreference | `https://www.wordreference.com/es/translation.asp?tranword={w}` | por verificar |
| youglish | `https://youglish.com/pronounce/{w}/english` | verificada (web del sitio) |
| forvo | `https://forvo.com/word/{w}/#en` | por verificar |
| lyricstraining, bbc, ted | sin plantilla: solo enlace | — |

### Clave local nueva (D-4, AC-21, AC-24)

- Clave: `ruta-b1b2-diccionario` (mismo prefijo que las demás claves de la app: `ruta-b1b2-biblioteca`, `ruta-b1b2-pulso`). Valor: el `id` de la herramienta, texto plano.
- Solo la tocan `leerDestino(): string | null` y `guardarDestino(id: string): void` en `destino-recordado.ts`, con `try/catch` como `pulse.ts` (modo privado o cuota llena: se ignora y se usa el valor por defecto). La vista no llama a `localStorage` (ADR 0005).
- No entra en el blob de progreso (`ruta-b1b2-v1`), no se sincroniza, no la ve `merge.ts`. No hace falta migración.
- "Borrar mis datos" / reinicio: si existe una función que limpia las claves locales de la app, se comprueba en la tarea 3.1 si debe incluir esta; si no la incluye, el efecto es solo que se recuerda un diccionario.

## Interfaces (lógica pura, `src/scripts/buscar-palabra.ts`)

Sin DOM, sin `window`, sin almacenamiento, sin red (ADR 0005 §1). Importa solo `src/data/herramientas.ts`.

```ts
export const MAX_PALABRA = 60;

/** Quita espacios de los extremos, colapsa los internos y corta a 60 puntos de código (no rompe pares sustitutos). */
export function limpiarPalabra(texto: string): string;

/** URL de búsqueda o null si la palabra queda vacía o el destino no tiene plantilla.
 *  Sustituye el único {w} por encodeURIComponent(limpia) y comprueba con `new URL` que el
 *  resultado es https y conserva el host de la plantilla; si no, null. */
export function urlDeBusqueda(destino: Herramienta, texto: string): string | null;

/** Destinos que admiten búsqueda para la ruta (los que tienen `busqueda` y la incluyen en `rutas`). */
export function destinosDeRuta(ruta: RutaHerramienta): Herramienta[];

/** Destino a preseleccionar: el guardado si sigue en destinosDeRuta(ruta); si no, DESTINO_POR_DEFECTO[ruta]. */
export function destinoInicial(ruta: RutaHerramienta, guardado: string | null): string;

/** Grupos con sus herramientas para la ruta, en el orden de GRUPOS, omitiendo los vacíos (AC-2, AC-4). */
export function herramientasPorGrupo(ruta: RutaHerramienta): { grupo: GrupoHerramienta; titulo: string; items: Herramienta[] }[];

/** "Gratis" | "Gratis con límite", "Sin cuenta" | …, "Con anuncios" | "Sin anuncios" (AC-3). */
export function etiquetasAcceso(h: Herramienta): [coste: string, cuenta: string, anuncios: string];
```

Si una sustitución necesita algo distinto de `encodeURIComponent` (p. ej. Cambridge con guiones en las expresiones), la 0.1 lo dirá y se añadirá un campo opcional `espacios?: "-"` a `busqueda`, con su caso de test. No se añade antes (constitución, principio 5).

## Vista (`src/scripts/views/resources.ts`)

`renderRes()` sigue siendo el punto de entrada que ya llama `main.ts`. Orden de pintado dentro de `#resOut`:

1. **Buscar palabra** (única acción principal de la vista): `<form>` con `<label for>` + `<input type="text" maxlength="60" autocomplete="off" spellcheck="false" lang="en">`, `<label for>` + `<select>` con `destinosDeRuta(ruta)` y preselección `destinoInicial(ruta, leerDestino())`, botón "Buscar", y un `<p>` de mensaje con `id` enlazado por `aria-describedby`.
   - `submit` (botón o Enter): `preventDefault`; si `limpiarPalabra` da vacío → mensaje "Escribe una palabra para buscarla", `anunciar()`, foco al campo (AC-15). Si `!navigator.onLine` → mensaje "Necesitas conexión para abrir el diccionario", `anunciar()`, no abre nada, la palabra se queda (AC-19). Si no → `window.open(url, "_blank", "noopener,noreferrer")` (AC-8, AC-12).
   - `change` del selector → `guardarDestino(id)` (D-4).
2. **Aviso sin conexión** (`role="status"`), visible solo si `!navigator.onLine` (AC-18).
3. **Herramientas para practicar**: por cada grupo de `herramientasPorGrupo(ruta)`, una tarjeta con su título y, por herramienta: enlace (`target="_blank"`, `rel="noopener noreferrer"`, icono SVG `aria-hidden="true"` y `<span class="sr-only">, se abre en una pestaña nueva</span>`), la línea `que`, la `consigna` de la ruta, `limite` si existe y las tres etiquetas de acceso (AC-3, AC-8 a AC-10).
4. Los grupos actuales de `T().resources` y la tarjeta "Regla de oro", sin cambios (AC-1).

Todo con `el()` e hijos de texto; nunca la opción `html` (AC-11).

**Ruta activa**: `T().id`. Al cambiar de ruta, `main.ts` ya vuelve a llamar a `renderRes()` cuando se visita la vista (AC-4); no hace falta oyente nuevo.

**Conexión**: los oyentes `online`/`offline` se registran **una sola vez** a nivel de módulo (no en cada `renderRes()`, que se llama en cada visita) y solo actualizan el aviso si `#resAviso` está en el DOM (AC-20).

**Tamaño**: si `resources.ts` pasa de ~200 líneas, el pintado de una herramienta se extrae a una función local del mismo archivo; no se crea otra vista (ADR 0005: una vista no importa otra).

**Estilo**: clases existentes (`card`, `eyebrow`, `tiny`, `btn`) mientras tanto; las reglas nuevas (`.herr-*`, indicador externo, etiquetas de acceso, aviso) van al final de `global.css`, solo con fichas (principio 10), siguiendo `docs/diseno/direccion-v3.md`. Se aprovecha para quitar los `style="…"` en línea de `renderRes()` solo si la dirección lo pide; si no, no se tocan.

## Decisiones clave

| # | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| P-1 | Catálogo único en `src/data/herramientas.ts` | Un archivo por ruta enganchado en cada `index.ts` | Las herramientas se repiten; no se editan datos de ruta (regla 7); viaja en el bundle principal (offline). |
| P-2 | Plantilla de texto con un único `{w}` + `encodeURIComponent` + comprobación de host con `new URL` | Construir con `URL`/`searchParams` por destino | YouGlish lleva la palabra en la ruta, no en la consulta; una plantilla cubre los dos casos con una sola función, y la comprobación de host cierra cualquier sorpresa de la plantilla. |
| P-3 | `window.open(url, "_blank", "noopener,noreferrer")` en el `submit` | Pintar un `<a>` y simular el clic | Es gesto del usuario (no lo bloquea el navegador) y fija `noopener`/`noreferrer` igual que el `rel` de los enlaces. |
| P-4 | Clave local propia fuera del blob de progreso | Campo opcional en `S` | El dueño lo pidió local y sin sincronizar (D-4); dentro de `S` viajaría al servidor y pasaría por `merge.ts`. |
| P-5 | Tipo de ruta propio con `b2c1` | Esperar a que `TrackId` incluya `b2c1` | No bloquea a `ruta-b2-c1` ni la toca (S-1). |
| P-6 | Lista de hosts permitidos en el test del catálogo | Lista en el código de producción | El único sitio donde puede entrar un host nuevo es el catálogo; el test obliga a que alguien lo apruebe a propósito. La función de URL ya fija el host de cada plantilla. |
| P-7 | Sin validación de enlaces en tiempo de ejecución ni en CI | Comprobación periódica de las URLs | Non-goal del spec; los sitios bloquean bots (403/418 el 2026-12-08), así que la comprobación sería ruidosa. Se revisan a mano (0.1). |

## Pruebas

- **`tests/herramientas.test.mts`** (`node:test`): 8 herramientas con los `id` de D-1; `id` únicos; `url` y plantillas `https:` con host en la lista permitida (`dictionary.cambridge.org`, `www.oxfordlearnersdictionaries.com`, `www.wordreference.com`, `youglish.com`, `forvo.com`, `lyricstraining.com`, `www.bbc.co.uk`, `www.ted.com`, `ed.ted.com`); `rutas` no vacío y válido; una `consigna` no vacía por ruta declarada; `coste` nunca de pago y `limite` presente si es con límite; exactamente un `{w}` por plantilla; los cuatro grupos tienen al menos una herramienta en cada ruta; `DESTINO_POR_DEFECTO` según D-5, con plantilla, en su ruta y nunca `wordreference` (AC-25). Este test cubre AC-7; `scripts/validar-plan.mts` no se toca.
- **`tests/buscar-palabra.test.mts`** (`node:test`): todos los casos de AC-13 y AC-16 (simple, expresión, `café`, `don't`, `&`, `?`, `#`, `/`, `%`, `../x`, `https://evil.example`, `<script>`, `a&b=c`, 61+ caracteres, emoji en el corte), host intacto en cada plantilla, vacío → `null`; `destinoInicial` con guardado válido, de otra ruta, desconocido, `null`; `herramientasPorGrupo` en orden y sin grupos vacíos; `etiquetasAcceso`.
- **`tests/ui/recursos.spec.ts`** (Playwright, con `fixtures.ts`/`fake-api.ts` como `perfil.spec.ts`): **todas las URLs externas interceptadas** con `context.route` (ninguna prueba sale a internet). Casos: secciones y grupos por ruta (a2b1 y b1b2); atributos `target`/`rel` y nombre accesible de cada enlace; un `que` con `<b>` se ve como texto; búsqueda con botón y con Enter abre una página nueva con la URL esperada; vacío → mensaje anunciado y foco en el campo; destino por defecto por ruta; recordado tras recargar; clave corrupta ignorada; `context.setOffline(true)` → aviso, sin página nueva, palabra conservada; vuelta a `online` → el aviso desaparece sin recargar; orden de tabulación (`recorridoTab`), foco visible y contraste (`contrasteDeNodo`) en los dos temas (`TEMAS`).
- El test de límites de ADR 0005 (si ya existe, tarea R6) debe seguir verde: `buscar-palabra.ts` no usa `window`, `document` ni `localStorage`; ningún módulo nuevo llama a `fetch`.

## Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Las plantillas de Cambridge, Oxford, WordReference o Forvo no son las supuestas o cambian después | La búsqueda cae en una página de error del sitio | Tarea 0.1 a mano; las plantillas son datos y se corrigen en una línea; si un sitio no admite búsqueda directa, queda como enlace sin plantilla (S-2). |
| LyricsTraining tiene muchos anuncios y un límite diario en su plan gratuito | Experiencia peor fuera de la app | Aceptado por el dueño (D-1); la tarjeta lo dice (AC-3, AC-6). |
| El rediseño (`direccion-v3.md`, fichas de rediseño-limpio fase 2) aún no existe o cambia | Bloquea las fases 4 y 5 o obliga a rehacer la piel | Fases 0 a 3 (datos y lógica) no dependen de él; la vista usa clases existentes y la piel va en una tarea aparte. |
| `navigator.onLine` da `true` con redes cautivas o sin salida real | Se abre la pestaña y el sitio no carga | Aceptado: la pestaña nueva muestra el error del navegador y la app sigue intacta. No se hacen sondas de red (sería `fetch` fuera de `api.ts`). |
| `window.open` con `noopener` devuelve `null` aunque abra, y un bloqueador puede impedirlo | No se puede detectar un bloqueo | Se llama dentro del `submit` (gesto del usuario); además los enlaces de la lista siguen siendo `<a>` normales. |
| `src/scripts/views/resources.ts` y `global.css` los tocan también otras listas | Conflictos | El coordinador lo anota en `specs/ORDEN.md`; esta feature solo añade reglas al final de `global.css`. |
| `b2c1` no está en `TrackId` | Las herramientas de C1 no se ven hasta que exista la ruta | Esperado (S-1); el test del catálogo ya las comprueba. |
| Contenido de terceros (vídeos, anuncios) fuera del control de la app | Reputación | Solo sitios conocidos y educativos (D-1); se indica que se sale de la app (AC-9). |

## Seguridad

Entrada de usuario → URL externa: la palabra solo entra en la URL codificada y en la posición del `{w}`; esquema, host y ruta los fija la plantilla, y `urlDeBusqueda` lo comprueba con `new URL`. Nada se pinta con `innerHTML`. Enlaces con `noopener noreferrer` (sin `window.opener`, sin `Referer` con la URL de la app). No se envían datos a la API propia ni a terceros salvo la palabra en la URL que el estudiante abre. Revisión con `/security-review` del diff antes de cerrar (tarea 5.2).

## Fuera de este plan

Integración en otras vistas (D-2), registro de actividad (D-3), sincronizar el destino (D-4), cambiar `TrackId`, arreglar las etiquetas `<i>` que hoy se ven literales en `RES` (observación del spec).
