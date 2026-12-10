# Dirección visual v4: oscuro con acento

- Fecha: 2026-12-08. Sustituye a `direccion-v3.md` **solo en color, elevación, tipografía, radios y uso del acento**. La estructura de v3 sigue: Hoy en disposición B con el contexto lateral de A, Vocabulario en la variante C (cuaderno), navegación de `maqueta-navegacion.html`, reglas de accesibilidad, iconos, tono de textos y movimiento (salvo lo dicho en §7).
- Viene de: la dueña rechazó v3 por "muy gris y apagado", "muy plano / soso" y "letra y densidad". Eligió "Oscuro con acento".
- Maqueta: `variantes/v4-oscuro.html` (botón de tema arriba a la derecha; `?tema=claro` y `?vista=vocab` en la URL).
- Capturas: `capturas/v4-hoy-oscuro-desk.png`, `v4-hoy-claro-desk.png`, `v4-vocab-oscuro-desk.png` (1440×900) y `v4-hoy-oscuro-mob.png` (390×844).
- Estado: **propuesta**, pendiente del visto bueno de la dueña.

## 1. Idea

Una base oscura neutra y una sola lima viva que marca lo que importa ahora: el botón que hay que pulsar, el paso o la fila en la que estás y el progreso ya hecho. El resto de la interfaz se calla en grises cálidos casi neutros. Lo memorable sigue siendo el **paso actual** de Hoy: una tarjeta teñida de lima, con el título grande y el único botón lima de la pantalla.

El tema claro es un compañero, no otra marca: misma lógica, mismos nombres de ficha. La lima **solo rellena** (con texto negro encima); nunca es letra ni trazo sobre fondo claro. Donde en oscuro se usa la lima como texto, trazo o barra, en claro se usa un oliva profundo (`#4A5A00`) de la misma familia.

## 2. Paleta y equivalencia con `global.css`

Cada fila es un cambio de valor sobre una ficha que ya existe. Los alias de v3 (`--bg`, `--border`…) se resuelven a las fichas nuevas; no hace falta tocar ningún módulo.

### 2.1 Fichas base

| Ficha (global.css) | Papel en v4 | Oscuro (predeterminado) | Claro | Antes (v3 claro / oscuro) |
|---|---|---|---|---|
| `--paper` | Fondo de vista, capa 0 | `#121212` | `#EEEFEA` | `#EAECF0` / `#0B1318` |
| `--surface` | Tarjeta, capa 1 | `#1E1E1E` | `#FFFFFF` | `#FFFFFF` / `#233D4D` |
| `--surface-2` | Capa 2: hover de fila, tiles dentro de tarjeta, menús | `#282828` | `#F6F7F3` | `#F1F3F5` / `#2B4758` |
| `--surface-3` | Hundido: pista de barras, segmentos pendientes | `#0C0C0C` | `#E2E4DD` | `#DDE0E6` / `#142630` |
| `--ink` | Texto principal | `#F2F2F2` | `#141512` | `#000000` / `#F3F5F6` |
| `--ink-2` | Texto secundario | `#C9C9C6` | `#3E423A` | `#3B4F5C` / `#C9D2D8` |
| `--ink-3` | Metadatos, ayudas, marca del 70 % | `#A6A6A1` | `#5B6055` | `#55656F` / `#B4C0C7` |
| `--line` | Borde decorativo de tarjeta y separadores | `#333331` | `#D9DCD3` | `#D3D7DD` / `#35505F` |
| `--line-2` | Borde de control (campo, botón secundario, chip de filtro) | `#85857F` | `#7A8074` | `#74808A` / `#8499A5` |
| `--accent` | Lima en oscuro / oliva en claro: enlaces, foco, actual, barras | `#D4F25C` | `#4A5A00` | `#233D4D` / `#A9CDE2` |
| `--accent-soft` | Fondo de lo actual (paso, fila, ítem de menú) | `#2B3112` | `#EDF7C6` | `#DFE6EA` / `#2F5063` |
| `--accent-ink` | Texto sobre `--accent-soft` | `#E6F7A0` | `#2F3A00` | `#16303F` / `#EAF3F8` |
| `--fill` | Relleno de la acción principal | `#D4F25C` | `#D4F25C` | `#C2703F` (ambos) |
| `--fill-hover` | Hover de la acción principal | `#E1F785` | `#C8E846` | `#B3652F` |
| `--on-fill` | Texto sobre `--fill` | `#000000` | `#000000` | `#000000` |
| `--on-accent` | Texto sobre `--accent` relleno (número del paso actual) | `#000000` | `#FFFFFF` | `#FFFFFF` / `#0B1318` |
| `--focus` | Anillo de foco | `#D4F25C` | `#4A5A00` | `#233D4D` / `#A9CDE2` |
| `--ok` / `--ok-soft` | Hecho, correcto | `#86D7A4` / `#173324` | `#1D6B42` / `#DCEFE2` | `#1F6B45` / `#DCEBE2` … |
| `--bad` / `--bad-soft` | Error, destreza floja | `#FF9E8F` / `#3A1D19` | `#A3302A` / `#F8E1DD` | `#A3352E` / `#F5E0DD` … |
| `--warn` / `--warn-soft` | Solo avisos reales | `#F0C75E` / `#352B12` | `#6E5600` / `#F4ECC8` | `#6F5800` / `#F2ECCB` … |
| `--scrim` | Velo bajo diálogo | `rgba(0,0,0,.66)` | `rgba(20,21,18,.40)` | — |

### 2.2 Alias de v3 (no cambian de nombre, solo de destino)

| Alias | Oscuro y claro |
|---|---|
| `--bg` | `var(--surface)` |
| `--bg-muted` | `var(--surface-3)` |
| `--bg-hover` | `var(--surface-2)` |
| `--bg-active` | `var(--surface-2)` |
| `--nav-active-ink` | `var(--accent-ink)` |
| `--border` | `var(--line)` |
| `--border-control` | `var(--line-2)` |
| `--l-*` | Siguen apuntando a sus fichas (`--l-fill` → `--fill`, etc.) |

### 2.3 Tema predeterminado

Hoy el tema sigue al sistema (`prefers-color-scheme`). En v4 **el oscuro es el predeterminado**: el bloque oscuro pasa a `:root` y el claro se aplica con `:root[data-theme="light"]` y con `@media (prefers-color-scheme: light)` solo si la dueña quiere que el sistema siga mandando. Propuesta: oscuro siempre salvo elección explícita en Ajustes. Decisión pendiente de la dueña.

## 3. Elevación: menos plano

Cuatro capas. La diferencia entre capas es de luminosidad (más clara cuanto más arriba, en oscuro) más un borde fino y, solo en la capa 1 y en la 3, una sombra contenida. Nada de cristal, desenfoque ni degradados.

| Capa | Superficie | Borde | Sombra | Uso |
|---|---|---|---|---|
| Hundida | `--surface-3` | `--line-2` si es un control pendiente | — | Pistas de barra, segmentos pendientes del reloj |
| 0 | `--paper` | — | — | Fondo de vista, barra superior, menú lateral |
| 1 | `--surface` | 1 px `--line` | `--shadow` | Tarjetas, tabla de mazos, selector de ruta |
| 2 | `--surface-2` | — | — | Tiles de cifras dentro de una tarjeta, hover de filas, menús |
| 3 | `--surface` | 1 px `--line` | `--shadow-dialog` | Diálogo, panel del Tutor |

```css
/* oscuro */
--shadow: 0 1px 0 rgba(0,0,0,.5), 0 12px 28px -16px rgba(0,0,0,.9);
--shadow-dialog: 0 28px 56px -16px rgba(0,0,0,.85), 0 2px 8px rgba(0,0,0,.6);
/* claro */
--shadow: 0 1px 2px rgba(20,21,18,.06), 0 10px 24px -14px rgba(20,21,18,.22);
--shadow-dialog: 0 28px 56px -16px rgba(20,21,18,.30), 0 2px 8px rgba(20,21,18,.10);
```

Cambio respecto a v3: las tarjetas vuelven a llevar `--shadow` (v3 lo prohibía fuera del diálogo). Sigue prohibido el `box-shadow` inset para simular bordes; la fila actual usa `border-left: 3px solid var(--accent)`.

El paso actual es la excepción que lo hace memorable: fondo `--accent-soft`, borde 1 px `--accent`, relleno 32 px.

## 4. Dónde va el acento

| Uso | Oscuro | Claro |
|---|---|---|
| Acción principal (una por pantalla) | Relleno `--fill`, texto `--on-fill` | Relleno `--fill`, texto `--on-fill` y borde 1 px `--accent` |
| Paso, fila o ítem de menú actual | Fondo `--accent-soft`, texto `--accent-ink`, borde `--accent` | Igual con valores claros |
| Progreso hecho (reloj de 45 min, barras de dominio, pestaña elegida) | `--accent` (lima) | `--accent` (oliva) |
| Enlaces y botón discreto | `--accent` | `--accent` |
| Foco | Anillo 2 px `--focus`, separación 2 px | Igual |

Reglas:
- Una sola acción con `--fill` por pantalla, contando lo que hay bajo el pliegue (heredado de v3).
- La lima nunca pinta texto ni trazos sobre fondo claro (1,09–1,26:1). En claro, todo lo que en oscuro es lima en línea o letra pasa a `--accent` oliva.
- El botón principal lleva `border: 1px solid var(--accent)` en los dos temas: en oscuro desaparece (es la misma lima) y en claro le da un contorno de 7,63:1 sobre blanco, porque el relleno lima solo tiene 1,26:1 contra el fondo.
- Destreza floja: barra `--bad` y el texto "floja" al lado; el color nunca va solo.

## 5. Tipografía

Se mantiene **Instrument Sans** variable, local (`public/fonts`, OFL). No se añade otra familia: con anchura variable (75–100 %) da dos voces, condensada para titulares y cifras y normal para leer. Lo que cambia es el tamaño y el aire.

| Ficha | v4 (escritorio) | < 960 px | v3 | Uso |
|---|---|---|---|---|
| `--t-display` | `650 40px/46px`, ancho 85 %, tracking −0,01em | `650 30px/36px` | `600 32px/38px` | `h1` de vista |
| `--t-stat` | `600 34px/38px`, ancho 85 % | `600 30px/34px` | `600 28px/32px` | Cifra de tile |
| `--t-h2` | `600 22px/30px` | igual | `600 20px/28px` | Título de bloque y diálogo; el paso actual usa 34/40 (28/34 en móvil) |
| `--t-h3` | `600 19px/28px` | igual | `600 17px/24px` | Título de tarjeta o sección |
| `--t-body` | `400 17px/28px` (1,65) | igual | `400 15px/24px` | Texto y campos |
| `--t-small` | `400 15px/24px` | igual | `400 13px/20px` | Ayudas, metadatos, miga |
| `--t-micro` | `500 13px/20px` | igual | `500 12px/16px` | Chips, contadores, barra inferior |

Reglas:
- Nada de texto por debajo de 13 px. El cuerpo no baja de 17 px.
- Línea de lectura de 52 a 68ch.
- Cifras con `tabular-nums`. Sin mayúsculas sostenidas.
- **Ojo al implementar:** el abreviado `font` necesita familia. `font: var(--t-small)` sin familia es inválido y hereda el tamaño del padre (se vio en la maqueta). Escribir `font: var(--t-small) var(--f-body)` o meter la familia dentro de la ficha.

## 6. Espaciado, rejilla y radios

La escala de espaciado no cambia de valores (`--s1` 4 px … `--s12` 48 px); cambia el uso, todo un paso más holgado:

| Sitio | v3 | v4 |
|---|---|---|
| Margen de vista escritorio / móvil | 40 / 16 px | 48 / 20 px |
| Entre bloques | 24–32 px | 32 px |
| Relleno de tarjeta | 20 px | 24 px (32 en el paso actual) |
| Fila de lista o tabla | 12 px vertical | 16 px vertical en listas, 12 px en la tabla de mazos |
| Diana mínima | 44 px | 44 px; botón principal 48 px, grande 56 px |
| Menú lateral | 252 px | 280 px (que "Práctica y exámenes" quepa en una línea) |

Rejilla de Hoy: dos columnas desde 1100 px (1,6 : 1, lateral mínimo 320 px), una por debajo.

Radios (saltos que sí se ven):

```css
--r-lg:16px;   /* tarjeta, paso actual, diálogo */
--r-md:10px;   /* botón, campo, tile, ítem de menú */
--r-sm:6px;    /* chip, foco */
--r-pill:999px;/* barras, avatar, filtros */
```

Anidado: radio interior = exterior − relleno cuando el relleno es pequeño (tile de 10 dentro de tarjeta de 16).

## 7. Movimiento

Igual que v3 (`--d-fast` 120 ms, `--d-base` 160 ms, `--d-slow` 200 ms, `--d-exit` 140 ms, `--ease-out`, `--ease-drawer`, solo `transform` y `opacity`, nada en acciones de teclado, `prefers-reduced-motion` a 0). Añadidos:

- El hover del botón principal cambia el relleno a `--fill-hover` (`background-color`, 120 ms, `ease`). Pulsado: `scale(.97)`, 160 ms `--ease-out`.
- Hover de filas y tiles: solo cambio de fondo a `--surface-2`, sin desplazamiento ni sombra extra. Siempre detrás de `@media (hover:hover) and (pointer:fine)`.
- El único momento con intención sigue siendo el de v3: al marcar el último paso del día, el segmento del reloj se llena (200 ms). Sin brillo ni pulso en la lima.

## 8. Contraste (WCAG 2.x)

Calculado con la fórmula de luminancia relativa de WCAG 2.x (script de comprobación propio, con autocomprobación negro/blanco = 21:1). Todas las parejas pasan.

| Texto o trazo | Fondo | Uso | Mín. | Oscuro | Claro |
|---|---|---|---|---|---|
| `--ink` | `--paper` | Texto sobre fondo de vista | 4,5 | 16,73 | 15,86 |
| `--ink` | `--surface` | Texto en tarjeta | 4,5 | 14,89 | 18,33 |
| `--ink` | `--surface-2` | Texto en capa 2 / hover | 4,5 | 13,17 | 17,03 |
| `--ink-2` | `--paper` | Secundario en vista | 4,5 | 11,29 | 8,88 |
| `--ink-2` | `--surface` | Secundario en tarjeta | 4,5 | 10,05 | 10,27 |
| `--ink-2` | `--surface-2` | Secundario en capa 2, chip neutro | 4,5 | 8,88 | 9,54 |
| `--ink-3` | `--paper` | Metadatos en vista | 4,5 | 7,66 | 5,59 |
| `--ink-3` | `--surface` | Metadatos en tarjeta | 4,5 | 6,82 | 6,46 |
| `--ink-3` | `--surface-2` | Metadatos en tile | 4,5 | 6,03 | 6,01 |
| `--ink-3` | `--accent-soft` | Metadatos en fila actual | 4,5 | 5,54 | 5,76 |
| `--ink-2` | `--accent-soft` | Descripción en paso o fila actual | 4,5 | 8,16 | 9,15 |
| `--accent-ink` | `--accent-soft` | Texto de ítem o fila actual, chip "para hoy" | 4,5 | 11,72 | 10,85 |
| `--accent` | `--surface` | Enlace o botón discreto en tarjeta | 4,5 | 13,22 | 7,63 |
| `--accent` | `--paper` | Enlace, "ahora" del reloj | 4,5 | 14,86 | 6,60 |
| `--accent` | `--accent-soft` | Borde del paso o fila actual | 3 | 10,74 | 6,80 |
| `--on-fill` | `--fill` | Botón principal | 4,5 | 16,65 | 16,65 |
| `--on-fill` | `--fill-hover` | Botón principal en hover | 4,5 | 17,84 | 15,09 |
| `--on-accent` | `--accent` | Número sobre `--accent` relleno | 4,5 | 16,65 | 7,63 |
| `--line-2` | `--surface` | Borde de control en tarjeta | 3 | 4,49 | 4,06 |
| `--line-2` | `--paper` | Borde de control en vista | 3 | 5,05 | 3,52 |
| `--line-2` | `--surface-3` | Segmento pendiente del reloj | 3 | 5,27 | 3,17 |
| `--focus` | `--paper` | Anillo de foco en vista | 3 | 14,86 | 6,60 |
| `--focus` | `--surface` | Anillo de foco en tarjeta | 3 | 13,22 | 7,63 |
| `--accent` | `--surface-3` | Barra de progreso sobre su pista | 3 | 15,51 | 5,95 |
| `--ink-3` | `--surface-3` | Marca del 70 % sobre la pista | 3 | 8,00 | 5,04 |
| `--bad` | `--surface-3` | Barra floja sobre la pista | 3 | 9,82 | 5,43 |
| `--ok` | `--surface` | Texto o icono correcto | 4,5 | 9,74 | 6,49 |
| `--ok` | `--ok-soft` | Marca de hecho, chip correcto | 4,5 | 7,99 | 5,41 |
| `--bad` | `--surface` | Texto "floja", error | 4,5 | 8,37 | 6,97 |
| `--bad` | `--bad-soft` | Chip o banner de error | 4,5 | 7,69 | 5,58 |
| `--warn` | `--surface` | Texto de aviso | 4,5 | 10,35 | 7,01 |
| `--warn` | `--warn-soft` | Chip de aviso | 4,5 | 8,66 | 5,90 |
| `--accent` (claro) | `--surface` | Borde del botón principal en claro | 3 | — | 7,63 |

Parejas informativas que **no** sirven para texto ni controles (por eso la regla de §4):

| Pareja | Oscuro | Claro | Nota |
|---|---|---|---|
| `--fill` sobre `--paper` | 14,86 | 1,09 | En claro la lima no se usa como texto ni trazo |
| `--fill` sobre `--surface` | 13,22 | 1,26 | En claro el botón lleva borde `--accent` |
| `--line` sobre `--paper` / `--surface` | 1,48 / 1,32 | 1,20 / 1,39 | Decorativo: la tarjeta no es un control |
| `--surface` sobre `--paper` | 1,12 | 1,16 | La capa se lee por borde y sombra, no solo por el salto de fondo |

`tests/fichas.test.mts` compara las fichas con la tabla del spec: al pasar estos valores al spec, esa tabla tiene que crecer con las filas de arriba.

## 9. Lo que no cambia

- Estructura de Hoy (B con lateral de A: Tu ruta con cifras, Dominio con marca al 70 %, Fuera de la app) y Vocabulario (C: tabla agrupada por propósito, filtros, pestañas Tarjetas y Mis palabras).
- Estados de componentes de v3 §5, ahora con las fichas nuevas.
- Iconos de línea, sin emojis ni iniciales; textos reales de `src/data`; tono de v3 §9.
- Comprobación antes de entregar de v3 §10, cambiando "terracota" por "lima" y "sin sombras" por "sombras solo según §3".

## 10. Pendiente de decidir o comprobar

- Que el oscuro sea el predeterminado incluso si el sistema está en claro (§2.3).
- La tabla del spec (`specs/rediseno-limpio/spec.md`) y `tests/fichas.test.mts` deben actualizarse con §8 antes de tocar `global.css`.
- La maqueta se comprobó con Edge a 1440×900 y 390×844: fuente cargada y 0 px de scroll horizontal. No se pasó axe ni Lighthouse sobre ella.

## 11. Paleta A/B (decisión del dueño 2026-12-09)

Sobre la maqueta de acceso aprobada, el dueño elige dos variantes y cambia solo los valores de color; la lógica de v4 (capas, un acento, relleno solo en la acción principal) sigue.

- **A · Oscuro suave** (predeterminado siempre, `:root`): fondo `#18181B`, tarjeta `#212125`, campo `#18181B`, tinta `#F4F4F2` / `#C4C4C0` / `#9A9A95`, línea `#323236`. La lima `#D4F25C` es acento, enlace, foco y relleno, con texto `#111111`.
- **B · Claro cálido** (solo si se elige en Ajustes, `[data-theme="light"]`): fondo `#F3F0E8`, tarjeta y campo `#FFFFFF`, tinta `#1A1A17` / `#4A4A44` / `#6B6B63`, línea `#E2DED3`. Acento, enlace, foco y botón principal en tinta `#1A1A17` con texto `#F3F0E8`. La lima solo queda en la ilustración (`--art-1`).

Derivadas (medidas con la fórmula WCAG 2.x, tabla completa en el spec, 77 parejas, 0 fallos):

| Ficha | A (oscuro) | B (claro) | Por qué |
|---|---|---|---|
| `--surface-2` | `#2A2A2F` | `#F9F7F2` | Un paso por encima de la tarjeta (A) o casi blanco (B) |
| `--surface-3` | `#111113` | `#EFEBE2` | Hundido; en B no puede ser más oscuro sin bajar `--ink-3` de 4,5:1 |
| `--line-2` | `#77777E` | `#858176` | El de la maqueta (`#5A5A60` / `#A9A59A`) da 2,3:1 y 2,5:1; el borde de control pide 3:1 sobre todas las capas |
| `--accent-soft` / `--accent-ink` | `#2C3313` / `#E6F7A0` | `#F0EDE4` / `#1A1A17` | Fondo de lo actual; en B neutro cálido (sin lima) |
| `--fill-hover` | `#E1F785` | `#36362F` | Hover un paso más claro (A) o más suave (B) |
| `--on-fill` / `--on-accent` | `#111111` | `#F3F0E8` | Texto sobre relleno |
| `--ok`, `--bad`, `--warn` y suaves | sin cambio | sin cambio | Siguen pasando sobre las capas nuevas |
| `--art-bg` / `--art-1` / `--art-2` / `--art-ink` | `#212125` / `#D4F25C` / `#2C2C31` / `#111111` | `#E7E2D5` / `#D4F25C` / `#FFFFFF` / `#1A1A17` | Ilustración decorativa de `/bienvenida/` (`aria-hidden`) |
| `theme-color`, manifiesto | `#18181B` | `#F3F0E8` (lo pinta `nav.ts` con `--paper`) | Barra del navegador |

Sombras, velo, tipografía, radios y movimiento no cambian.

## 12. Paleta v5 «grafito + lila» / «crema + lila» y marca Hito (decisión del dueño 2026-12-09)

Sustituye la lima de §11 y la marca provisional «Sendero». La app se llama **Hito** (cada sesión es un hito; una guía, no una academia). El acento es lila en todo: botones, enlaces, foco, ítem actual, barras, filtros e ilustración. No queda lima.

| Ficha | A «grafito + lila» (oscuro, predeterminado) | B «crema + lila» (claro) | Por qué |
|---|---|---|---|
| `--fill` / `--accent` / `--focus` | #B9A4FF | #6A4FD8 | En claro, `#B9A4FF` da 2,0:1 sobre crema; `#6A4FD8` da 5,64:1 con blanco encima y sobre blanco |
| `--on-fill` / `--on-accent` | #16112B | #FFFFFF | 8,3:1 (A) y 5,6:1 (B) |
| `--fill-hover` | #CCBCFF | #5A40C4 | Un paso más claro (A) u oscuro (B) |
| `--accent-soft` | #2A2540 | #EEE9FC | Fondo de lo actual; aguanta `--ink-3` encima |
| `--accent-ink` | #DCD2FF | #4A33A6 | Texto sobre acento suave |
| `--marca` / `--marca-tinta` | #B9A4FF / #16112B | igual | Logo: cuadrado lila y bandera, igual en los dos temas |
| `--art-1` / `--art-bg` / `--art-ink` | #B9A4FF / #212125 / #16112B | #B9A4FF / #E9E4F7 / #1A1A17 | Ilustración: lila y neutros, un tinte lila claro de fondo en B |

Los neutros de A y B no cambian (§11). Las 77 parejas de la tabla de contraste de `specs/rediseno-limpio/spec.md` pasan su mínimo en los dos temas (`tests/fichas.test.mts`).

Logo (viewBox 52×52): `rect` redondeado `rx=14` lila y una bandera de hito (asta y banderín) en `#16112B`. Componente `src/components/Logo.astro`; favicon `public/icons/hito.svg`; iconos de la PWA `public/icons/hito-*.png`, generados desde el SVG con un script fuera del repo. Los iconos anteriores (`icon-*`, `favicon.svg`, `sendero*`) se quedan en disco sin uso.
