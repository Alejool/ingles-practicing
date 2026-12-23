# Refuerzo, seguimiento y recordatorios — Plan técnico

Alcance: el spec completo (AC-1 a AC-27). Sin servidor, sin IA, sin dependencias nuevas, sin migraciones. Todo el texto es fijo y funciona sin conexión.

## Technical Approach

Cuatro módulos puros con tests en `node:test` y cuatro piezas de pintado verificadas con Playwright:

| Pieza | Módulo puro (tests) | Pintado / pegamento |
|---|---|---|
| Refuerzo por respuesta y cierre de tanda | `src/scripts/refuerzo.ts` | `src/scripts/views/correccion.ts` (bloque de corrección) · `src/scripts/views/cierre.ts` (cierre de tanda) |
| Motivación, racha e hitos | `src/scripts/motivacion.ts` | `src/scripts/views/animo.ts` (línea de Hoy + aviso de hito) |
| Resumen semanal | `src/scripts/semana.ts` | `panel.ts` (tarjeta `#semanaCard`) |
| Recordatorios | `src/scripts/recordatorio.ts` | `src/scripts/avisos.ts` (temporizador + notificación) · tarjeta en `settings.ts` · `notificationclick` en `public/sw.js` |

Más `pasoMasCorto()` en `src/scripts/dia.ts` (puro), que comparten la motivación, el recordatorio y el cierre ("el paso más corto que toca hoy").

Reglas comunes:
- Los módulos puros no importan nada con DOM ni `import.meta.env`; los imports de valor llevan `.ts` (como `merge.ts`). `progress.ts` no se importa en Node: lo que haya que probar se extrae a un módulo puro.
- Ninguna vista nueva escribe en `S` al pintarse (lo vigila `tests/ui/datos.spec.ts`).
- No se añade ninguna animación, así que el movimiento reducido (AC-22) se cumple por construcción. Un test lo comprueba igualmente.
- Clases existentes antes que nuevas: `.explain` + `.tag`, `.card.ses-fin`, `.res-num`, `.row.ahora-acc`, `.metricrow`, `.meter`, `.aviso`, `.btn`/`.sec`/`.q`. Las variantes nuevas son modificadores: `.explain[data-res]`, `.aviso.ok`. Colores solo con fichas.

## Cómo funciona hoy (lo que este plan reutiliza)

- **Día estudiado.** `touchDay()` (`src/scripts/state.ts:181-188`) apunta la fecha **UTC** (`toISOString().slice(0,10)`) en `S.streak.days` (tope 400) y en `S.streak.last`. La llaman `bump()` en cada respuesta corregida (`src/scripts/progress.ts:15-28`), el diagnóstico (`diagnostic.ts:156`), el simulacro (`mock.ts:136`), errores, speaking, tutor y la IA (`ai.ts:293`). **Marcar un paso del plan no la llama** (`progress.ts:194`, `plan.ts:288-296`).
- **Racha.** `streakLen()` (`state.ts:191-205`) cuenta días UTC seguidos y tolera que hoy aún no esté. `streakBest()` y `streakStrip()` están en `progress.ts:314-352`. Las insignias `s-3`/`s-7`/`s-30` (`progress.ts:245-292`) se marcan vistas sobrescribiendo `S.seen = earned()` (`progress.ts:302-305`).
- **Contadores del día.** `P().counters[fechaUTC][métrica]` (`progress.ts:144-170`) es un mapa libre de números. Se guardan 60 días y `mergeTrack` se queda con el máximo de cada métrica (`merge.ts`, "Contadores del día"). Hoy no guarda aciertos por destreza y día: `stats` es acumulado.
- **Fusión.** `mergeState` (`merge.ts:124-145`) une `streak.days`, se queda con el `last` mayor y **no fusiona `seen`**. `sync.ts:59-62` sube todo `S` menos `ai` y `theme`.
- **Carga.** `migrate()` (`state.ts:97-110`) copia campo a campo: **un campo de raíz nuevo se pierde si no se copia**. `streak` se copia entero (`:101`).
- **Anuncios.** `anunciar()` (`src/scripts/dom.ts:56`) escribe en `#anuncio` (`role="status"`, `src/layouts/Base.astro:75-76`). `toast()` también anuncia.
- **Service worker.** Solo se registra en producción (`main.ts:194-196`; la suite de interfaz usa el build de preview, así que ahí sí existe). No tiene `notificationclick`. `activate` borra toda caché distinta de la del esqueleto (`public/sw.js:57-62`).
- **Puntos de corrección actuales.** No hay un bloque común: hay cinco copias del `.explain` con estilos en línea `border-left-color:var(--ok);background:var(--ok-soft)`.

| Módulo | Dónde corrige | Cierre actual |
|---|---|---|
| Gramática | `grammar.ts:123-140` (clic → `bump` :132, bloque :136-140) | `resumen()` `grammar.ts:161-188`. "Volver a los fallos" no deja responder otra vez: los ya contestados quedan desactivados |
| Use of English | `campo()` `uoe.ts:120-152` (bloque :127-138, `bump` :146) | `resumen()` `uoe.ts:255-271`, sin repaso de fallados |
| Prueba rápida | `resolver()` `quiz.ts:282-310` (foco a "Siguiente") | `resultado()` `quiz.ts:365-404`, con lista de falladas y sin repaso |
| Vocabulario | `resolver()` `vocab.ts:321-347` (`.fb` con `role=status` creado al vuelo, foco a `.crece`) | `pintarResumen()` `vocab.ts:473-495` (`.card.ses-fin`, `#vocFin`, "Repetir las N falladas") |
| Mis palabras | `corregir()` `mine.ts:106-150` | Ninguno: al vaciarse la cola sale "Nada pendiente ahora" |
| Lectura | `reading.ts:478-503` (`bump` :493) | Ninguno: al terminar vuelve a `renderInput()` |
| Escucha | `listening.ts:166-191`. La explicación solo sale en el pase 3, a propósito | `terminar()` `listening.ts:202-211`, solo un `toast` |
| Dictado | `corregir()`/`pintarCorreccion()` `dictation.ts:181-215` | Ítem único, sin tanda |
| Diagnóstico | Sin corrección durante la prueba (`diagnostic.ts:100-145`); repaso al final `:212-229` | `resultado()` |
| Simulacro | Sin corrección durante la prueba; repaso `mock.ts:368-381` | `resultado()` |
| Pasos del plan | Drills en línea `plan.ts:83-99`; `respuesta()` `plan.ts:166-196` | La tarjeta del paso |

## Decisiones para el dueño

| # | Pregunta | Propuesta (se aplica si no se dice otra cosa) |
|---|---|---|
| D-1 | AC-1 incluye el diagnóstico, pero corregir durante la prueba sesgaría la colocación | El refuerzo va solo en el repaso final, igual que el simulacro (AC-6) |
| D-2 | Recordatorio con la app cerrada (sin push) | Mejor esfuerzo con Periodic Background Sync (solo Chromium con la app instalada; la frecuencia la decide el navegador, ≥ 12 h, no a la hora exacta). Sin esto, la notificación diaria solo sale con la app abierta en alguna pestaña a esa hora, y el mecanismo real en móvil es AC-19. **Recomendado: sí.** Sin visto bueno, la tarea 3.8 se descarta |
| D-3 | Marcar "Ya lo hice" en un paso del plan no cuenta hoy como día estudiado | `setStep(…, true)` llama a `touchDay()`. Cambia la racha (cuenta más días), no la puntuación. Sin esto, quien solo marca pasos recibe "aún no has estudiado hoy" |
| D-4 | AC-5 dice "sin mover el foco" | Se interpreta como "el foco no salta al bloque de corrección". Donde volver a pintar destruye el botón pulsado (gramática, lectura, escucha), el foco va a "Siguiente", como ya hacen vocabulario y prueba rápida. Así no cae en `<body>` |
| D-5 | Aviso de tarjetas vencidas | Misma hora que el diario y como mucho una notificación al día. Si no ha estudiado, sale la diaria (y menciona las vencidas si el aviso está activo). Si ya estudió y quedan vencidas, sale la de vencidas |
| D-6 | El día se calcula en UTC (hallazgo, no se cambia) | No se toca `touchDay` ni los contadores. Para "¿estudió hoy?" se usa la hora local de `streak.ts` (ver Data Model) |

## Key Decisions

| Decisión | Elección | Motivo |
|---|---|---|
| Dónde guardar los hitos celebrados | Campo de raíz nuevo y opcional `S.hitos?: string[]`. `migrate` lo copia solo si es un array; `mergeState` hace la unión | `S.seen` se sobrescribe con `earned()` y no se fusiona: los hitos se perderían. AC-27 pide que viajen con la sincronización, y viajan solos porque `payload()` sube todo `S` |
| Cuándo se marca un hito | Al mostrarse se añade a `S.hitos` **en memoria, sin llamar a `save()`**. Lo guarda el siguiente `save()` (cualquier respuesta) o el botón "Cerrar" | "Una sola vez" sin escribir al solo navegar (`datos.spec` sigue en verde con el alumno ficticio, que tiene un hito pendiente). Límite aceptado: quien abre y cierra la app sin tocar nada lo vuelve a ver |
| Hitos de racha atrasados | Se muestra solo el más alto pendiente y se marcan también los inferiores | Un alumno con 50 días no recibe cuatro avisos seguidos |
| "¿Estudió hoy?" en hora local | Campo opcional `S.streak.ts?: number` (ms de la última actividad), escrito en `touchDay()`. Se fusiona con el máximo. `estudioHoy = ts ≥ medianoche local, o streak.days tiene la fecha UTC de hoy` | Recordatorio de las 19:00 en UTC−5 = medianoche UTC: con la fecha UTC, AC-17 fallaría cada noche |
| Aciertos por destreza en 7 días | Métricas nuevas en el mapa libre `counters[día]`: `n:<área>`, `ok:<área>` y `f:<punto>` (fallo en un punto: unidad, mazo, serie). `bump(area, ok, punto?)` con tercer parámetro opcional | Sin cambiar la forma: `counters` ya es `Record<string, number>`. Se añade en la fase 1 para que haya datos acumulados cuando salga el resumen (fase 6) |
| Fallo repetido (AC-4) | `fallos` del ítem = guardados (gramática y UoE/lectura/escucha con respuesta previa `false`; `w.fails` en Mis palabras) + contador en memoria por visita | Sin dato nuevo. Donde más se repite es justo en el repaso de falladas (AC-8), dentro de la misma visita |
| Frase de ánimo sin repetir seguida (AC-3) | La guarda en memoria `views/correccion.ts`; el módulo puro recibe la frase anterior | El módulo puro sigue puro |
| Frase del día sin repetir dos días seguidos (AC-26) | `fraseDelDia(lista, hoy)`: índice = días desde 1970 módulo el largo de la lista (≥ 2) | Determinista, sin guardar nada |
| Repaso solo de falladas (AC-8) | En cada vista, un `Set` en memoria `reintento` con las claves falladas de la tanda. Mientras una clave está en él, se pinta como no contestada. Al responder se **sobrescribe** el registro (no se borra) | Borrar claves de `P().gram` haría que `mergeTrack` (gana el lado con más claves) resucite el fallo viejo |
| Bloque de corrección común | `bloqueRefuerzo(r, ...extra)` → `.explain[data-res="ok"|"bad"|"warn"]` con etiqueta en texto e icono. Sustituye las cinco copias con estilos en línea. Vocabulario conserva su `.fb` recién rediseñado y solo añade la línea y el anuncio | Una sola pieza para AC-1, AC-2, AC-3 y AC-5; quita estilos duplicados; la fase 7 del rediseño la vestirá una sola vez |
| Anuncio | `anunciar(r.anuncio)` desde el manejador del clic, nunca al volver a pintar | Si se anunciara al pintar, se repetiría al revisitar ítems contestados. Un `role=status` creado al vuelo (vocab) no se anuncia de forma fiable |
| Cierre de tanda común | `cierreTanda(c)` en `views/cierre.ts`, construido sobre `.card.ses-fin` (se mueve el marcado de `vocab.ts:473-495`). Las vistas pasan sus botones extra | Una pieza en vez de siete; `#vocFin` y "Tanda terminada" se conservan para `vocabulario.spec` |
| Dónde se ve la motivación | Una línea `#hoyAnimo` bajo `#hoyMeta` en la cabecera de Hoy. El aviso de hito va debajo, en una fila `.aviso.ok` con "Cerrar". El regreso (AC-25) lleva un único `btn sec` | No empuja el botón principal fuera del primer pantallazo (lo comprueba `hoy.spec`) y no cubre nada (un `toast` fijo taparía botones en las pruebas) |
| Recordatorio dentro de la app (AC-19) | La línea de Hoy en los casos sin estudiar ya es el recordatorio (mismo texto que la notificación). Si la app abre en otra vista, `toast` una vez por carga | Sin clave nueva ni escritura |
| Ajustes del recordatorio | Clave nueva del aparato `localStorage["ruta-b1b2-recordatorio"]`. **No se sincroniza** | El permiso es de cada aparato: activarlo en el móvil no debe encender el portátil sin permiso |
| Programación | `setTimeout` hasta la próxima HH:MM local, reprogramado al cambiar los ajustes y en `visibilitychange`. Al saltar: `pullAndMerge()` si hay sesión y red, decide con `avisoQueToca()` y muestra con `reg.showNotification` (o `new Notification` en `try`) | Sin push. Con la app cerrada, solo D-2 |
| Clic en la notificación (AC-20) | `notificationclick` en `sw.js`: enfoca una ventana de la app y la lleva a `#hoy`, o abre `./#hoy` | Mismo origen; destino validado por la función pura `destinoAviso()` |
| Resumen semanal | Tarjeta `#semanaCard`, la primera de "Tu progreso completo" (`Panel.astro`, parte `completo`). Reutiliza `.metricrow` y `.meter` | Cuando `landing-y-acceso` fase 8 cree "Mi seguimiento", la región se mueve allí con el resto (nota v3-1 de `rediseno-limpio`); no se crea vista nueva |
| Dependencias nuevas | Ninguna. Un icono nuevo en el sprite: `i-bell` | — |

## Data Model

### Persistido

| Qué | Dónde | Nuevo | Forma y valor por defecto |
|---|---|---|---|
| Hitos celebrados | `S.hitos` (raíz de `ruta-b1b2-v1`) | Campo opcional | `string[]` de `"racha-3" "racha-7" "racha-14" "racha-30" "racha-60" "racha-100" "semana" "mazo-al-dia"`. Ausente = `[]`. `migrate` no lo crea si no venía: un progreso viejo se guarda igual que antes hasta celebrar el primer hito. Se sincroniza |
| Última actividad | `S.streak.ts` | Campo opcional dentro de un objeto existente | `number` (ms). Ausente = desconocido (cae en la fecha UTC). Fusión: máximo. Se sincroniza |
| Aciertos por destreza y día | `P().counters[fechaUTC]` | Claves nuevas en un mapa libre existente | `"n:gram"`, `"ok:gram"`, … `"f:gram:<unidad>"`, `"f:vocab:<mazo>"`, `"f:uoe:<serie>"`, `"f:read"`, `"f:listen"`, `"f:mine"`, `"f:<área>"` (prueba rápida). La poda de 60 días y la fusión por máximo no cambian |
| Ajustes del recordatorio | `localStorage["ruta-b1b2-recordatorio"]` | Clave nueva del aparato | `{ "v": 1, "diario": false, "hora": "19:00", "vencidas": false, "avisado": "AAAA-MM-DD" }`. `avisado` es la fecha local del último aviso. Ausente o ilegible = todo apagado. Solo se escribe al tocar Ajustes, así que no aparece en `datos.spec` |
| Espejo para el SW (solo con D-2) | Cache Storage `"ruta-recordatorio"`, entrada `/__recordatorio` | Caché nueva | `{ diario, hora, vencidas, avisado, ts, vencidasN, titulo, cuerpo }`. `activate` la excluye del borrado. El SW no puede leer `localStorage` |

Nada más. No cambia ninguna clave existente, ni el esquema de BD, ni el algoritmo de repaso, ni la puntuación, ni `src/data/`. Un progreso guardado antes de esta feature carga sin errores y se lee igual (AC-14), y `tests/fixtures/progreso-alumno-ficticio.json` lo vigila.

### En memoria (por visita)
- `views/correccion.ts`: `Map<idÍtem, fallos>` y la última frase de ánimo.
- Cada vista con cierre: los ítems de la tanda `{ etiqueta, ok }[]` y el `Set` de `reintento`.
- `views/animo.ts`: hitos ya mostrados en esta carga.

## Interface Contracts

```ts
// src/scripts/refuerzo.ts (puro)
export interface Respuesta {
  ok: boolean;
  correcta?: string;       // texto plano de la respuesta buena
  porQue?: string;         // HTML de confianza del ítem (src/data); vacío = sin razón
  fallos: number;          // fallos previos de este ítem (guardados + esta visita)
}
export interface Refuerzo {
  estado: "ok" | "fallo" | "repaso";
  res: "ok" | "bad" | "warn";            // valor de data-res
  etiqueta: string;                      // "Correcto" | "La respuesta" | "Punto a repasar"
  frase: string;                         // línea fija, sin culpa
  correcta?: string;
  porQue?: string;                       // tal cual, se pinta con html
  anuncio: string;                       // texto plano: etiqueta + correcta + porQue sin etiquetas
}
export const FRASES_OK: readonly string[];
export const FRASES_FALLO: readonly string[];
export const FRASES_REPASO: readonly string[];
export const PROHIBIDAS: readonly RegExp[];   // /\bmal\b/i, /fallaste/i, /otra vez/i, /error tuyo/i, /siempre/i …
export function refuerzo(r: Respuesta, frasePrevia: string | null, azar?: () => number): Refuerzo;
export function textoPlano(html: string): string;

export interface ItemTanda { etiqueta: string; ok: boolean }
export interface ResumenTanda {
  aciertos: number; total: number;
  dominados: string[];   // ≤ 3, únicos, acertados sin fallo en la tanda
  resistidos: string[];  // ≤ 3, únicos, con fallo (los más fallados primero)
  mensaje: string;       // "Sin fallos: 8 de 8." · "6 de 8. Repasa las 2 que se resistieron."
}
export function resumenTanda(items: ItemTanda[]): ResumenTanda;

// src/scripts/motivacion.ts (puro)
export type CasoRacha = "primera" | "viva" | "en-riesgo" | "rota" | "regreso";
export interface EstadoRacha { caso: CasoRacha; racha: number; anterior: number; diasSin: number; estudioHoy: boolean }
/** dias: S.streak.days (UTC). hoyUTC: "AAAA-MM-DD". diasSin = días enteros sin estudiar entre el último y hoy.
 *  viva: estudió hoy · en-riesgo: diasSin 0 (ayer sí) · rota: 1–2 · regreso: ≥ 3 · primera: sin días. */
export function estadoRacha(dias: readonly string[], hoyUTC: string, estudioHoy: boolean): EstadoRacha;
export function estudioHoyLocal(ts: number | undefined, dias: readonly string[], ahora: Date): boolean;
export interface PasoCorto { i: number; nombre: string; minutos: number }
export interface MensajeHoy { caso: CasoRacha; texto: string; accion: string | null }  // accion = rótulo del único botón
export function mensajeHoy(e: EstadoRacha, paso: PasoCorto | null, hoyUTC: string): MensajeHoy;
export const HITOS_RACHA: readonly [3, 7, 14, 30, 60, 100];
export interface HechosHitos { racha: number; semanaCompleta: number | null; mazoAlDia: string | null }
export interface Hito { id: string; texto: string; marcar: string[] }
export function hitoPendiente(h: HechosHitos, celebrados: readonly string[]): Hito | null;
export function textoRecordatorio(e: EstadoRacha, paso: PasoCorto | null, vencidas: number | null, hoyUTC: string): { titulo: string; cuerpo: string };
export function fraseDelDia<T>(lista: readonly T[], hoyUTC: string): T;

// src/scripts/semana.ts (puro)
export function metricasDeRespuesta(area: string, ok: boolean, punto?: string): string[];  // ["n:gram","ok:gram"] | ["n:gram","f:gram:g3"]
export interface ResumenSemana {
  vacio: boolean;                                   // 0 días activos en la ventana (AC-13)
  minutos: number; diasActivos: number;
  destrezas: Array<{ area: string; ok: number; n: number }>;   // solo n > 0
  debiles: Array<{ punto: string; fallos: number }>;          // ≤ 3, fallos ≥ 2, de más a menos
}
/** Ventana: hoy y los 6 días anteriores (UTC). `contadores`: los de cada ruta. */
export function resumenSemana(dias: readonly string[], contadores: ReadonlyArray<Record<string, Record<string, number>>>, hoyUTC: string): ResumenSemana;

// src/scripts/recordatorio.ts (puro)
export const CLAVE_RECORDATORIO = "ruta-b1b2-recordatorio";
export interface AjustesRecordatorio { v: 1; diario: boolean; hora: string; vencidas: boolean; avisado?: string }
export const POR_DEFECTO: AjustesRecordatorio;                 // { v:1, diario:false, hora:"19:00", vencidas:false }
export function leerAjustes(raw: string | null): AjustesRecordatorio;   // tolera null, JSON roto y hora inválida
export function fechaLocal(d: Date): string;
export function msHastaAviso(ahora: Date, hora: string): number;       // hasta la próxima HH:MM local (> 0)
export type Aviso = "diario" | "vencidas" | null;
export function avisoQueToca(a: AjustesRecordatorio, ahora: Date, estudioHoy: boolean, vencidas: number): Aviso;
export type Soporte = "ok" | "sin-pedir" | "denegado" | "sin-soporte" | "ios-sin-instalar";
export function soporteAvisos(h: { api: boolean; permiso: "default" | "granted" | "denied" | null; ios: boolean; instalada: boolean }): Soporte;
export function textoSoporte(s: Soporte): string | null;      // AC-18: qué pasa y qué hacer

// src/scripts/dia.ts (se amplía, puro)
export function pasoMasCorto(bloques: DayBlock[], hechos: boolean[]): { i: number; nombre: string; minutos: number } | null;

// src/scripts/progress.ts (se amplía, no puro)
export function bump(area: string, ok: boolean, punto?: string): void;     // + tally de metricasDeRespuesta
export function pasoCortoDeHoy(): PasoCorto | null;
export function hechosHitos(): HechosHitos;    // racha, primera semana del plan al 100 %, primer mazo con nuevas = 0 y repasar = 0

// src/scripts/views/plan.ts (se amplía)
export function abrirPaso(i: number): void;    // abre Hoy en el día que toca con el paso i como "ahora" y enfoca #t-ahora

// src/scripts/views/correccion.ts
export function refuerzoDe(id: string, r: Omit<Respuesta, "fallos">, fallosGuardados?: number): Refuerzo;  // suma memoria y apunta frase/fallo
export function bloqueRefuerzo(r: Refuerzo, ...extra: Child[]): HTMLElement;
export function anunciarRefuerzo(r: Refuerzo): void;

// src/scripts/views/cierre.ts
export interface CierreTanda {
  titulo: string; idTitulo?: string;            // vocab: "Tanda terminada", "vocFin"
  resumen: ResumenTanda;
  repasar: (() => void) | null;                 // solo con fallos (AC-8)
  extra?: HTMLElement[];                        // otra tanda, cuaderno…
  alCerrar: () => void;                         // AC-10
}
export function cierreTanda(c: CierreTanda): HTMLElement;  // sin fallos añade "Siguiente paso: <paso>" → abrirPaso (AC-9); enfoca el título y anuncia

// src/scripts/views/animo.ts
export function renderAnimo(): void;          // #hoyAnimo: mensajeHoy + hitoPendiente

// src/scripts/avisos.ts (navegador)
export function programarAvisos(): void;      // tras arrancar, al cambiar ajustes y en visibilitychange
export function avisoAlAbrir(vista: string): void;  // AC-19 fuera de Hoy: toast una vez por carga
```

```js
// public/sw.js (se amplía)
function destinoAviso(data) { /* URL de mismo origen bajo el scope; por defecto "./#hoy" */ }
self.addEventListener("notificationclick", e => { /* cerrar, enfocar/navegar o openWindow(destinoAviso(...)) */ });
// Solo con D-2:
self.addEventListener("periodicsync", e => { /* tag "recordatorio": lee /__recordatorio y decide con avisoDe(), copia de avisoQueToca */ });
```

### Textos (muestra del tono; la lista completa vive en los módulos y la vigilan los tests)
- Acierto: "Eso es." · "Bien visto: esa es la forma." · "Correcto. Una menos."
- Fallo: "La buena es «have been»." + la razón del ítem. Sin razón: solo la respuesta.
- Repaso: "Este ya se te ha resistido antes: queda como punto a repasar."
- Viva: "6 días seguidos. Hoy ya cuenta."
- En riesgo: "Llevas 6 días seguidos. Vocabulario, 10 minutos, la mantiene."
- Rota: "La racha se cortó en 6 días. Un paso de 10 minutos la reinicia."
- Regreso: "Han pasado 5 días. Retoma con lo más corto de hoy: Vocabulario, 10 minutos." (un botón)
- Hito: "7 días seguidos." · "Semana 3 del plan completa." · "Mazo «Phrasal verbs» al día: todas vistas, ninguna vencida."
- Notificación: título "Tu sesión de hoy", cuerpo = texto del caso. Vencidas: "Tienes 24 tarjetas para repasar."

## Mapa de criterios → archivos

| AC | Archivos |
|---|---|
| AC-1–AC-5 | `refuerzo.ts`, `views/correccion.ts`, `global.css` (`.explain[data-res]`, `.refuerzo-frase`) y los puntos de la tabla de arriba: `grammar.ts`, `uoe.ts`, `quiz.ts`, `vocab.ts`, `mine.ts`, `reading.ts`, `listening.ts`, `dictation.ts`, `plan.ts` |
| AC-6 (+ D-1) | `mock.ts:368-381`, `diagnostic.ts:212-229` (frase en el repaso; nada durante la prueba) |
| AC-7–AC-10 | `refuerzo.ts` (`resumenTanda`), `views/cierre.ts`, `vocab.ts`, `grammar.ts`, `uoe.ts`, `quiz.ts`, `reading.ts`, `listening.ts`, `mine.ts`, `plan.ts` (`abrirPaso`) |
| AC-11–AC-13 | `semana.ts`, `progress.ts` (`bump` + métricas), `Panel.astro`, `panel.ts` |
| AC-14, AC-27 | `state.ts` (`hitos?`, `streak.ts?`, `migrate`), `merge.ts`; los vigilan `tests/estado-aditivo.test.mts`, `tests/merge.test.mts` y `tests/ui/datos.spec.ts` |
| AC-15, AC-16, AC-18 | `recordatorio.ts`, `settings.ts` (`recordatorioCard`), `Iconos.astro` (`i-bell`) |
| AC-17, AC-19 | `recordatorio.ts`, `motivacion.ts`, `avisos.ts`, `views/animo.ts`, `main.ts` |
| AC-20 | `public/sw.js` |
| AC-23–AC-26 | `motivacion.ts`, `dia.ts`, `progress.ts`, `views/animo.ts`, `index.astro` (`#hoyAnimo`), `plan.ts` (`abrirPaso`), `main.ts` |
| AC-21, AC-22 | Todo lo anterior; `tests/ui/refuerzo-transversal.spec.ts` |

## Orden de fases (y por qué)

0 línea base → 1 datos y módulos puros → **2 motivación en Hoy → 3 recordatorios** → 4 refuerzo por respuesta → 5 cierre de tanda → 6 resumen semanal → 7 transversal y revisiones.

- La motivación y los recordatorios van primero: son lo que pidió el dueño ("alertas que motiven", traer al alumno de vuelta) y tocan pocos archivos (`index.astro`, `plan.ts`, `main.ts`, `settings.ts`, `sw.js` y módulos nuevos). No chocan con las vistas que la fase 7 del rediseño tiene pendientes.
- El refuerzo por respuesta toca diez vistas. Va después, sobre el componente común probado, y en un bloque seguido para soltar esos archivos de una vez.
- Las métricas por día se añaden en la fase 1, aunque el resumen salga en la 6, para que haya semanas de datos cuando se publique.

## Coordinación con `rediseno-limpio`

- El dueño fijó esta feature primero. Antes de empezar (tarea 0.2) se anota en `specs/ORDEN.md`: REF va antes de las tareas 7.1–7.12 del rediseño en `grammar.ts`, `uoe.ts`, `quiz.ts`, `reading.ts`, `listening.ts`, `dictation.ts`, `mock.ts`, `diagnostic.ts`, `mine.ts` y `settings.ts` (7.13). La fase 7 del rediseño viste después `bloqueRefuerzo` y `cierreTanda` una sola vez.
- `index.astro`, `plan.ts` y `global.css` los comparten las tareas 5.5, 5.6 y 5.11 del rediseño (Hoy). Si alguna está en curso, se cierra antes de la fase 2 de REF; si no ha empezado, espera a que REF cierre la fase 2.
- Vocabulario (fase 6 del rediseño, ya confirmada): `.ses-fin` se convierte en el componente común sin cambiar su aspecto. `#vocFin` y "Tanda terminada" se conservan.
- "Mi seguimiento" no se crea aquí. El resumen semanal vive en "Tu progreso completo" y se mueve con esa región.
- Regla de `ORDEN.md`: un archivo lo edita una sola lista cada vez.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Día en UTC: los mensajes de "hoy" y el recordatorio fallarían de noche en América | `streak.ts` en hora local para "¿estudió hoy?", con test de la frontera (20:00 en UTC−5). La racha visible no cambia (D-6) |
| El alumno ficticio tiene un hito pendiente: un aviso en Hoy puede mover lo que miden `hoy.spec` y `datos.spec` | El hito se marca en memoria; el aviso es una fila compacta en la cabecera. `hoy.spec` (principal en el primer pantallazo) y `datos.spec` se ejecutan en el punto de control de la fase 2 |
| Notificaciones poco fiables sin push (iPhone solo con la app instalada, temporizadores frenados en segundo plano, Periodic Sync solo en Chromium instalado) | AC-19 (recordatorio dentro de la app) es el mecanismo garantizado. Ajustes explica los límites (AC-18). D-2 para la app cerrada |
| Choque de archivos con la fase 7 del rediseño | Orden en `ORDEN.md`; componente común para que su piel se aplique una vez |
| Textos que cambian rompen `caracterizacion.spec` (resultado de la prueba rápida, resumen de gramática y de UoE) | Se actualiza solo lo que cambia a propósito, anotado en `progress.md`. Los destinos de los botones no cambian |
| La fusión por máximo de los contadores cuenta de menos si se estudia el mismo día en dos aparatos | Aceptado: es lo que ya pasa con los minutos. Se anota |
| Aciertos de la semana sin datos anteriores a la publicación | Estado vacío por sección ("aparecerá cuando respondas ejercicios esta semana"), nunca 0 % |
| El SW se reescribe en cada build (`scripts/precache.mts`) | Solo reescribe las tres constantes. Un test comprueba que el build conserva `notificationclick` |

## Fuera de alcance (explícito)
- Push desde servidor, VAPID, tablas, migraciones, correo o SMS.
- IA en refuerzo o motivación.
- Cambiar el contenido de `src/data/`, el algoritmo de repaso, la puntuación o el plan de 24 semanas.
- Corregir el día en UTC (D-6).
- Crear la vista "Mi seguimiento".
- Cierre del dictado (ítem único) y de los pasos en línea del plan (la tarjeta del paso ya es su cierre).
- Refuerzo en Writing y Speaking (sin respuesta correcta; los corrige la IA).
- Rankings o funciones sociales.
- Hallazgos de accesibilidad ajenos a AC-5.
- Animaciones nuevas.
