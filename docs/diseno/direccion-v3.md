# Dirección visual v3

- Fecha: 2026-12-08. Sustituye como referencia de detalle a las secciones de fichas de `specs/rediseno-limpio/spec.md` **solo donde se dice abajo**. Todo lo demás del spec sigue igual.
- Viene de: `critica-2026-12.md`. Las variantes que la aplican están en `variantes/`.
- Estado: **propuesta**, pendiente del visto bueno de la dueña. Lo marcado como "cambio" necesita su OK antes de pasar al spec.

## 1. Qué es y para quién

Una herramienta de estudio diario para un adulto hispanohablante que prepara B1 Preliminary, B2 First o IELTS en 45 minutos al día. Su trabajo es decir **qué toca ahora** y dejar hacerlo sin ruido. La idea visual es la de un cuaderno de estudio ordenado: blanco para trabajar, gris para lo que no es contenido, petróleo para "aquí estás" y una sola mancha terracota en lo que hay que pulsar.

Lo memorable se concentra en un solo sitio: **el plan del día** (los 45 minutos y el paso actual). Todo lo demás va callado.

## 2. Qué se mantiene y qué cambia

| Tema | Aprobado | v3 | Motivo |
|---|---|---|---|
| Paleta y papeles | Tabla del spec | **Igual**, sin colores nuevos | Funciona y está medida. |
| Terracota | Solo relleno de la acción principal, texto negro | **Igual**, y además una sola vez por pantalla, contando también lo que hay bajo el pliegue | Crítica J3 y S5. Es el acento que más delata el aspecto generado por IA, así que su rareza es lo que lo salva. |
| Familia | Instrument Sans, ancho 75–100 | **Igual** | — |
| Sombras | Solo el diálogo | **Igual**. Tampoco `box-shadow` inset para simular bordes | — |
| Navegación | 5 grupos, barra superior y barra inferior | **Igual** | — |
| Radios | 14 / 12 / 10 / 8 / 6 | **Cambio:** 12 / 8 / 6 y píldora | Crítica K4: saltos de 2 px que no se distinguen. |
| Escala tipográfica | 7 pasos | **Igual**, salvo la cifra de tile, que pasa de 32 a 28 | En Hoy las cifras dejan de ser el protagonista (crítica J1). |
| `--warn` | Etiqueta de pendientes | **Cambio de uso:** solo para avisos reales | Crítica K3. Lo pendiente de hoy va en `chip.ac`. |
| Barras de dominio | Rojo bajo el 70 % | **Cambio:** marca fija al 70 % y estado en texto | Crítica A3 (1.4.1). |
| Iniciales en filas | "UE", "VO", "PV"… | **Cambio:** se quitan; donde haga falta, icono de línea | Crítica A4 y S4. |
| Móvil | Sin regla de pliegue | **Nuevo:** la acción principal cabe en el primer pantallazo | Crítica M2. |

Parejas de contraste nuevas, medidas con la fórmula WCAG 2.x (claro / oscuro). Se añaden a la tabla del spec antes de usarlas:

| Texto o trazo | Fondo | Uso | Mín. | Claro | Oscuro |
|---|---|---|---|---|---|
| `--ink-3` | `--accent-soft` | Metadatos en fila o paso actual | 4,5 | 4,79 | 4,62 |
| `--ink-2` | `--accent-soft` | Descripción en fila actual | 4,5 | 6,77 | 5,59 |
| `--accent` | `--accent-soft` | Borde de la fila actual | 3 | 9,02 | 5,11 |
| `--nav-active-ink` | `--accent-soft` | Texto del día actual en tabla | 4,5 | 9,02 | 7,63 |
| `--border-control` | `--bg-muted` | Segmento o caja pendiente | 3 | 3,42 | 5,25 |
| `--ink-3` | `--bg-muted` | Marca del 70 % | 3 | 5,11 | 8,38 |

## 3. Tipografía

Familia única: `"Instrument Sans", "Helvetica Neue", Arial, sans-serif`, alojada en `public/fonts/` (plan R-3). Titulares y cifras a `font-stretch: 87.5%`. Toda cifra lleva `font-variant-numeric: tabular-nums`. Ningún texto en mayúsculas sostenidas.

| Token | Valor (`font` abreviado) | Uso |
|---|---|---|
| `--t-display` | `600 32px/38px` (26/32 en < 960 px), ancho 87,5 % | `h1` de vista |
| `--t-stat` | `600 28px/32px`, ancho 87,5 % | Cifra de tile o franja |
| `--t-h2` | `600 20px/28px`, ancho 87,5 % | Título de bloque y de diálogo |
| `--t-h3` | `600 17px/24px` | Título de sección o de grupo |
| `--t-body` | `400 15px/24px` (16 px en campos) | Texto |
| `--t-small` | `400 13px/20px` | Ayudas, metadatos, miga |
| `--t-micro` | `500 12px/16px` | Chips, contadores, barra inferior |

Reglas:
- La línea de lectura no pasa de 62–72ch (entradillas y párrafos).
- En móvil, el texto en inglés (el término de una tarjeta) puede ir más grande, a 36/40 y ancho 87,5 %, como único elemento tipográfico "de exhibición" de la app.
- Nada de etiquetas encima de cada título. La miga solo va en el encabezado de vista.

## 4. Espaciado, rejilla y radios

```css
--s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:20px; --s6:24px; --s8:32px; --s10:40px; --s12:48px;
--r-lg:12px;   /* contenedor: tarjeta, cola, diálogo */
--r-md:8px;    /* control y fila: botón, campo, fila-tarjeta, paso */
--r-sm:6px;    /* chip, segmento de barra, foco */
--r-pill:999px;/* solo barras de progreso y avatar */
```

- Márgenes de vista: 40 px en escritorio y 16 px en móvil. Entre bloques, 24–32 px. Dentro de una tarjeta, 20 px.
- Rejilla por consulta de contenedor sobre `<main>`: una columna por debajo de 1000 px y dos (aprox. 1,5 : 1 o 1,7 : 1) desde 1000 px.
- El contenido va alineado a la izquierda, nunca centrado. La única excepción es la tarjeta de muestra de vocabulario.
- Anidado: el radio interior es el exterior menos el relleno (fila de 8 dentro de tarjeta de 12).

## 5. Estados de los componentes

| Componente | Reposo | Hover (solo `hover:hover` y `pointer:fine`) | Foco | Pulsado | Desactivado | Cargando | Vacío | Error |
|---|---|---|---|---|---|---|---|---|
| Botón principal | `--fill`, texto `--on-fill`, 600 | `--fill-hover` | anillo 2 px `--focus`, separación 2 px | `scale(.97)` | `--bg-muted` con `--ink-3`, sin opacidad | spinner 16 px + verbo en gerundio ("Guardando"), `aria-busy` | — | — |
| Secundario | `--bg` con borde `--border-control` | fondo `--bg-muted` | ídem | ídem | ídem | ídem | — | — |
| Discreto | texto `--accent` | fondo `--bg-muted` | ídem | ídem | `--ink-3` | — | — | — |
| Fila-tarjeta o mazo | borde `--border` | borde `--border-control` | anillo | — | — | — | — | — |
| Fila o paso actual | borde 2 px `--accent` y, en filas, fondo `--accent-soft`, con `aria-current` | — | anillo | — | — | — | — | — |
| Campo | borde `--border-control`, 16 px | borde `--ink-2` | anillo | — | `--bg-muted` | — | placeholder `--ink-3` | borde `--bad`, mensaje con icono debajo, `aria-invalid` y `aria-describedby` |
| Sección con datos | — | — | — | — | — | esqueleto `--bg-muted` sin brillo animado, `aria-busy` | frase que explica y un botón que lleva a la acción ("Aún no has hecho un simulacro. Hacer el primero") | banner `--bad-soft`: qué pasó, qué hacer y "Reintentar" |

La marca de forma es obligatoria: hecho = círculo `--ok-soft` con ✓ de línea; actual = número sobre petróleo relleno; pendiente = número sobre borde `--border-control`. El color nunca va solo.

## 6. Movimiento

| Token | Valor | Uso |
|---|---|---|
| `--d-fast` | 120 ms | color, borde y fondo en hover (`ease`) |
| `--d-base` | 160 ms | pulsado (`transform`, `--ease-out`) |
| `--d-slow` | 200 ms | entrada de diálogo, hoja inferior y panel del Tutor (`--ease-out` / `--ease-drawer`) |
| `--d-exit` | 140 ms | **nuevo:** la salida siempre es más rápida que la entrada |
| `--ease-out` | `cubic-bezier(.23,1,.32,1)` | entradas y pulsado |
| `--ease-drawer` | `cubic-bezier(.32,.72,0,1)` | hoja inferior y panel |

Reglas (`emil-design-eng`):
- Solo se animan `transform` y `opacity`. Nunca `transition: all`, ancho ni alto. Las barras de progreso cambian sin animación de ancho.
- No se anima lo que se hace con teclado ni lo que se repite decenas de veces al día (cambiar de vista, pasar de tarjeta con teclado, marcar paso).
- El diálogo entra desde `scale(.97)` con opacidad, centrado. El menú del avatar sale desde su botón (`transform-origin` en el disparador). Nada aparece desde `scale(0)`.
- Un único momento con intención: al marcar el último paso del día, el círculo del paso se llena (200 ms). Sin confeti ni animación al cargar.
- `prefers-reduced-motion: reduce`: duración 0 para todo movimiento. Se mantienen los cambios de color. El spinner pasa a un indicador estático con texto.

## 7. Iconos e ilustración

- Un solo set de línea: caja de 24, trazo 1,6 px, puntas y uniones redondeadas, `currentColor`. Tamaños de 18 px (normal) y 16 px (pequeño). Sprite de `<symbol>` en `Base.astro` (plan R-9).
- Siempre con `aria-hidden="true"` cuando hay texto al lado. Un botón solo de icono lleva `aria-label` con el nombre visible del rótulo.
- Sin emojis, ni en datos ni en insignias. Sin iniciales de dos letras como avatar de fila. Sin ilustraciones, mascotas ni blobs (non-goal del spec).
- Gráficos de datos (barras de dominio, cajas de Leitner, reparto de la cola, semanas de la ruta): solo en `--accent`, con `--bad` cuando algo está por debajo del umbral. Cada gráfico lleva `role="img"` y un `aria-label` con los números.
- Enlaces que salen de la app: icono de "abrir fuera" al final, `target="_blank" rel="noopener"` y "(abre otra pestaña)" para el lector de pantalla.

## 8. Composición de las dos vistas clave

**Hoy** (fusión de Panel y Plan): el encabezado lleva el día y el título de la lección. El protagonista es el **paso actual**, con la única acción principal. En contexto van como mucho dos contenedores más por columna. Se van a Mi seguimiento: insignias, los 120 días, "Lo que llevas hecho" y el radar completo. Las variantes A, B y C son tres formas de cumplir esto.

**Vocabulario**: la acción principal es "Repasar las N de hoy". Los mazos se agrupan por propósito (Base / Para sonar natural / Por tipo de palabra) o se filtran por estado, no por once familias. El estado de cada mazo se dice en texto ("12 para hoy", "Al día", "Sin empezar").

**Recursos externos** (hueco visual; la función la especifica otra feature): bloque "Fuera de la app" con 2 o 3 enlaces ligados a la unidad del día (diccionario, letras de canciones para completar, audio con transcripción). Va como contexto, nunca como acción principal. Nombres reales tomados de `src/data/b1b2/resources.ts`.

## 9. Tono de los textos

- Tú, en presente, frases cortas y en minúscula de frase. El botón dice exactamente lo que pasa ("Hacer los seis ítems", "Repasar las 24 de hoy"), y la confirmación repite el verbo ("Ítems hechos").
- Sin flechas añadidas ("→"), sin signos de exclamación, sin "Bienvenido a…", "Potencia tu…" ni "siguiente nivel".
- Para separar datos, comas o "de", no puntos medios: "Día 37 de 120, semana 8".
- Los errores dicen qué pasó y qué hacer, sin disculparse: "No se pudo guardar. Tus pasos siguen en este dispositivo. Reintentar".
- Un estado vacío invita a actuar: "Aún no has hecho un simulacro. Es tu línea de partida".
- El contenido en inglés lleva `lang="en"`.

## 10. Comprobación antes de entregar una vista

- [ ] Una sola acción principal terracota, a la vista en el primer pantallazo de 390×844 por encima de la barra inferior.
- [ ] Sin hex fuera de las fichas, sin sombras, sin mayúsculas sostenidas, sin emojis ni iniciales.
- [ ] Dianas ≥ 44 px en táctil; 0 px de scroll horizontal a 320, 375 y 390 px.
- [ ] Estados de §5 completos; foco visible; `aria-current` en lo actual; un `h1`.
- [ ] Contraste de toda pareja nueva medido y añadido a la tabla.
- [ ] Contenido real de `src/data`, nunca inventado.
