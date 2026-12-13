# Rediseño limpio

> **Cambio 2026-12-09 (noche) — más iconos, decisión del dueño 2026-12-09 («más iconos en la app: botones, secciones y demás»):** un solo sprite de iconos de línea (el del lateral, 24 px, trazo `currentColor`) para la app y las páginas públicas, y un ayudante `icono()` para no repetir marcado. Llevan icono las cabeceras y antetítulos de cada vista, las pestañas, las fichas de cifras, las acciones principales y secundarias donde ayudan a escanear, los avisos y los estados vacíos. El texto de cada botón se queda. Detalle en **Iconos (2026-12-09)** (AC-64 a AC-68).

> **Cambio 2026-12-09 (tarde) — botón de tema y cuatro temas, decisión del dueño 2026-12-09:** el tema deja de ser un interruptor claro/oscuro escondido en Ajustes. Hay un **botón de tema visible** (icono, 44 px, nombre "Tema") que abre un **menú de cuatro opciones**: **Oscuro** (el actual, predeterminado si no se elige nada), **Claro** (el actual), **Automático** (sigue `prefers-color-scheme` en vivo, también si cambia con la app abierta) y **Lectura cálida** (nueva: papel sepia, tinta marrón oscura, acento lila oscuro). El acento es lila en los cuatro. El botón está en la app (cabecera del lateral, junto al logo; el lateral queda encima del contenido en móvil, así que también se alcanza allí) y en `/bienvenida/` (barra superior, junto a Entrar / Crear cuenta) y `/entrar/` (arriba a la derecha). Ajustes → Tema muestra las mismas cuatro opciones, sincronizadas con el botón. Sustituye a AC-N10 y a D-N1 (el interruptor único y "Automático desaparece") y enmienda AC-51 solo en que "Automático" vuelve a ser elegible a mano. Detalle en **Tema (2026-12-09)** (AC-57 a AC-63); tablas de color y contraste con la columna **Sepia** medida (77 parejas, 0 fallos en los tres papeles).

> **Cambio 2026-12-08 — dirección v3 (decisión del dueño, `.agentflow/DECISIONS.md` "Rediseño v3: variante y ajustes"):** tras la crítica `docs/diseno/critica-2026-12.md` (26 hallazgos) y la dirección `docs/diseno/direccion-v3.md`, el dueño elige para **Hoy** la variante B ("Reloj de 45 minutos": una sola tarjeta "Ahora" con la acción principal, que en móvil queda lo más arriba posible) con el **contexto lateral de la variante A** en escritorio, y para **Vocabulario** la variante C (tabla de mazos con las cajas de Leitner 1 a 5 y filtros por estado; filas en móvil). Acepta los 7 ajustes de `direccion-v3.md` §2: radios 12 / 8 / 6 y píldora; cifra de tile a 28 px; `--warn` solo para avisos reales; barra de dominio con marca fija al 70 % y estado en texto; sin iniciales en filas; acción principal visible en el primer pantallazo del móvil; `--d-exit` 140 ms. Los fallos reales de la crítica pasan a criterios explícitos. Referencias visuales: `docs/diseno/variantes/variante-b-reloj.html` (Hoy), `variante-a-sesion.html` (columna lateral de Hoy en escritorio) y `variante-c-cuaderno.html` (Vocabulario). Detalle en la sección **Dirección v3 (2026-12-08)** (AC-25 a AC-50); las tablas de fichas de abajo quedan enmendadas donde lo indican. Los non-goals no cambian.

> **Cambio 2026-12-09 — marca «Hito» y paleta v5 lila (decisión del dueño 2026-12-09; sustituye a «Sendero» y a la lima):** la app se llama **Hito**; el lateral lleva arriba el logo (cuadrado lila `#B9A4FF` con una bandera `#16112B`, fichas `--marca` / `--marca-tinta`, iguales en los dos temas) y el nombre; la pantalla de carga dice Hito. **El acento pasa a lila en todo y la lima desaparece** (botones, enlaces, foco, ítem actual, barras, filtros, ilustración). Paleta v5: **A «grafito + lila»** (oscuro, predeterminado: neutros de A sin cambios, `--fill` / `--accent` / `--focus` `#B9A4FF` con texto `#16112B`) y **B «crema + lila»** (claro: neutros de B sin cambios, `--fill` / `--accent` / `--focus` `#6A4FD8`, texto sobre relleno blanco, acento suave lila pálido `#EEE9FC`). Tablas de color y contraste enmendadas y medidas (77 parejas, 0 fallos). Detalle en `docs/diseno/direccion-v4.md` §12 y `specs/landing-y-acceso/` AC-33.

> **Cambio 2026-12-09 — paleta A/B, decisión del dueño 2026-12-09:** cambian solo los valores de color de v4. El oscuro (predeterminado siempre, salvo que se elija claro) pasa a la variante **«A · Oscuro suave»** (fondo `#18181B`, tarjeta `#212125`, lima `#D4F25C` como acento, enlace, foco y relleno con texto `#111111`). El claro (solo si se elige en Ajustes, `[data-theme="light"]`) pasa a la variante **«B · Claro cálido»** (fondo `#F3F0E8`, tarjeta blanca, acento, enlace, foco y botón principal en tinta `#1A1A17` con texto `#F3F0E8`); en claro la lima solo queda como color decorativo de ilustración (`--art-1`). Se añaden `--field` (fondo de campo) y las fichas `--art-*` de la ilustración de `/bienvenida/`. Detalle en **Paleta A/B (2026-12-09)** (AC-56); tablas de color y contraste enmendadas. Desviación medida: `--line-2` de la maqueta (`#5A5A60` / `#A9A59A`) no llega a 3:1 como borde de control (2,3:1 y 2,5:1), así que se usa `#77777E` / `#858176`.

> **Cambio 2026-12-08 — dirección v4, decisión del dueño 2026-12-08 (`.agentflow/DECISIONS.md` "Dirección visual v4 «Oscuro con acento»"):** el dueño rechaza la piel v3 aplicada (gris, apagada, plana, letra pequeña) y elige `docs/diseno/direccion-v4.md`: base oscura neutra, un solo acento lima `#D4F25C` como relleno con texto negro (oliva `#4A5A00` donde el claro necesita letra o trazo), capas con sombra contenida, cuerpo 17/28 y radios 16 / 10 / 6. **El tema oscuro es el predeterminado siempre, aunque el sistema pida claro**; el claro solo se ve si se elige a mano. Cambian color, elevación, tipografía, radios y espaciado; la estructura de v3 (Hoy B + contexto A, Vocabulario C, navegación) se mantiene. Detalle en la sección **Dirección v4 (2026-12-08)** (AC-51 a AC-55); las tablas de fichas, radios, tipografía y contraste de abajo quedan enmendadas a v4. Donde un criterio anterior diga "terracota" o "petróleo", léase `--fill` (lima) y `--accent` (lima en oscuro, oliva en claro).
>
> **Cambio 2026-11-05 — `specs/landing-y-acceso/`:** se añade una vista nueva fuera del shell, la **landing pública** (explicación, muestra jugable y entrada por correo), con las mismas reglas de tokens, tipografía y una sola acción principal. La maqueta debe incluirla antes de aplicar el rediseño.

> **Cambio 2026-11-05 — decisiones del dueño ("Hazlo todo eso", `.agentflow/DECISIONS.md`):** el rediseño se aplica a **todas** las vistas; Ajustes y Cuenta van en el pie del lateral; Instrument Sans se aloja en la propia app; no existe la opción de clave propia de DeepSeek en ninguna vista; antes de aplicar el rediseño tiene que existir una suite de tests de interfaz. La maqueta añade además la vista **Mi seguimiento** (`specs/landing-y-acceso/` AC-26) en el grupo "Atajos".
>
> **Cambio 2026-11-06 — acento:** el relleno de la acción principal pasa del naranja #FE7F2D a **terracota apagado #C2703F** (hover y pulsado #B3652F), igual en claro y oscuro, siempre con texto negro. Es el único acento cálido; gris #EAECF0 y petróleo #233D4D no cambian.
>
> **Cambio 2026-11-18 — nueva arquitectura de navegación (decisión del dueño):** el lateral deja de ser una lista plana de 18 entradas y los grupos "Estudiar"/"Atajos" desaparecen. Pasa a cinco grupos plegables y bien separados (Hoy, Destrezas, Práctica y exámenes, Mi progreso, Recursos); Tutor, tema y avatar van a la barra superior; "Reiniciar" sale de la interfaz; el lateral se contrae a iconos y en móvil hay barra inferior. Sustituye a la decisión del 2026-11-05 "Ajustes y Cuenta en el pie del lateral" (pasan al menú del avatar) y enmienda el non-goal "fusionar vistas" solo para las fusiones de abajo. Detalle en la sección **Navegación (2026-11-18)**; referencia visual `docs/diseno/maqueta-navegacion.html`.

## Overview
La app funciona, pero cada vista se ha ido maquetando por su cuenta: dos familias tipográficas (sans y serif) compitiendo, sombras y bordes de pesos distintos, el naranja usado a la vez como color de texto, de borde y de relleno, y varias acciones que parecen igual de importantes en la misma pantalla. El resultado se lee cansado y no deja claro qué hacer a continuación.

Este rediseño cambia solo la piel: una estructura de aplicación limpia (lateral claro con la ruta arriba y dos grupos, "Estudiar" y "Atajos"; iconos de línea; cifras sobre gris; filas en tarjetas redondeadas; aire; sin sombras pesadas), una sola familia tipográfica con escala fija y la misma paleta v2 con papeles más estrictos. No cambia qué se estudia, cómo se calcula el progreso ni qué se guarda.

La referencia visual aprobable es `docs/diseno/maqueta-rediseno.html` (Panel, Plan diario, Vocabulario, Mi seguimiento, landing pública, hoja de estados, diálogo de ruta, cajón móvil, claro y oscuro) con capturas en `docs/diseno/capturas/`.

## User Stories
- Como estudiante, quiero abrir cualquier vista y saber en un vistazo dónde estoy y cuál es lo siguiente que debo hacer.
- Como estudiante en móvil, quiero que el contenido empiece arriba y que el menú no me quite pantalla mientras estudio.
- Como estudiante que estudia de noche, quiero un tema oscuro que se lea igual de bien que el claro.
- Como estudiante que usa teclado o lector de pantalla, quiero recorrer el menú, las vistas y los diálogos sin ratón y sin perder el foco.
- Como estudiante que ya lleva semanas, quiero que tras el rediseño mi progreso, mis tarjetas y mis textos sigan exactamente igual.

## Alcance
- **Shell** (enmendado 2026-11-18, ver "Navegación (2026-11-18)"): lateral con selector de ruta arriba y cinco grupos plegables, contraíble a iconos; barra superior con Tutor, tema y avatar; panel lateral del Tutor; menú del avatar; barra inferior en móvil; diálogo de cambio de ruta (el comportamiento lo define `specs/selector-de-ruta/`; aquí solo su piel).
- **Vistas del shell**: Hoy (Panel + Plan diario), Gramática (unidades + Use of English), Vocabulario (mazos + Mis palabras), Reading & Listening, Writing, Speaking (grupo Destrezas); Diagnóstico, Prueba rápida, Simulacro, Qué examen (grupo Práctica y exámenes); Mi seguimiento, Errores (grupo Mi progreso; Mi seguimiento la construye `specs/landing-y-acceso/` fase 8, aquí solo su piel); Recursos; Mi perfil (la construye `specs/cuenta-y-perfil/`), Cuenta y Ajustes (menú del avatar). Tutor deja de ser vista y pasa a panel.
- **Fuera del shell**: la landing pública `/bienvenida/` (la construye `specs/landing-y-acceso/` fase 3, con estas reglas).
- **Componentes**: botón (principal, secundario, discreto, tamaño pequeño), campo de texto, opción de radio en tarjeta, etiqueta de estado (chip), insignia (badge), tile de cifra, barra (medidor y progreso), fila-tarjeta, paso del plan, tarjeta contenedora, aviso de error (banner), estado vacío, esqueleto de carga, diálogo.

## Acceptance Criteria

### Estructura y jerarquía
- [ ] AC-1: Todas las vistas del shell usan el mismo esqueleto: encabezado (miga en texto pequeño, `h1` con la escala "display", entradilla opcional), cifras sobre gris si las hay, tarjetas blancas con borde de 1 px y filas.
- [ ] AC-2: Cada vista tiene como máximo una acción principal con relleno terracota (`--fill`). El resto de acciones son secundarias (borde) o discretas (texto petróleo).
- [ ] AC-3: El terracota solo aparece como relleno de esa acción principal y siempre con texto negro (`--on-fill`). Nunca como color de texto, borde, icono ni fondo decorativo.
- [ ] AC-4: Una sola familia tipográfica (Instrument Sans, con anchura variable) y solo los tamaños de la escala de tokens. La serif desaparece de la app.
- [ ] AC-5: ~~No hay sombras salvo la del diálogo modal (`--shadow-dialog`). Las tarjetas se separan por borde de 1 px y espacio.~~ **Enmendado v4, decisión del dueño 2026-12-08 (AC-53):** sombra solo según `direccion-v4.md` §3: `--shadow` en la capa 1 (tarjeta, tabla de mazos, selector de ruta) y `--shadow-dialog` en la capa 3 (diálogo, panel del Tutor). Nunca `box-shadow` inset para simular bordes ni sombra en rellenos decorativos.
- [ ] AC-6: Iconos de línea de un mismo set (trazo 1,6 px, 24×24 de caja, 18 px de tamaño normal y 16 px pequeño), nunca emojis como icono.

### Contraste (medido, no estimado)
- [ ] AC-7: Toda pareja texto/fondo de los tokens cumple WCAG AA (≥ 4,5:1) en tema claro y oscuro, medida con la fórmula de luminancia relativa de WCAG 2.x. La tabla de abajo es la referencia; cualquier token nuevo se añade a la tabla con su medida antes de usarse.
- [ ] AC-8: Bordes de controles interactivos (botón secundario, campo, selector de ruta, chip de ruta móvil, filtros), anillo de foco, barras de progreso y bordes de estado (inválido, actual, elegido) cumplen ≥ 3:1 contra el fondo adyacente en ambos temas (WCAG 1.4.11).
- [ ] AC-9: El estado elegido o actual no se comunica solo por color: lleva además `aria-current`/`aria-pressed`/`checked` y un cambio de forma (borde, relleno o marca con texto).

### Estados completos
- [ ] AC-10: Cada tipo de componente tiene los estados que le corresponden, visibles en la hoja de estados de la maqueta y replicados en la app:

| Componente | Reposo | Hover | Foco | Pulsado | Desactivado | Cargando | Vacío | Error |
|---|---|---|---|---|---|---|---|---|
| Botón principal | sí | sí | sí | escala 0,97 | sí | spinner + texto + `aria-busy` | — | — |
| Botón secundario / pequeño | sí | sí | sí | escala 0,97 | sí | igual que principal | — | — |
| Botón discreto | sí | sí | sí | escala 0,97 | sí | — | — | — |
| Campo de texto | sí | sí | sí | — | sí | — | placeholder | borde + mensaje con icono, `aria-invalid` + `aria-describedby` |
| Opción de radio en tarjeta | sí | sí | sí | — | sí | — | — | — |
| Fila-tarjeta | sí | sí | foco del contenedor | — | — | — | — | — |
| Ítem de navegación | sí | sí | sí | — | — | — | — | — |
| Lista / sección con datos | — | — | — | — | — | esqueleto con `aria-busy` | estado vacío con acción | banner con motivo y reintento |

- [ ] AC-11: El hover solo se aplica con puntero fino; en táctil, las acciones que en escritorio aparecen al pasar el ratón (por ejemplo "Elegir" en una fila) están siempre visibles.
- [ ] AC-12: Los mensajes de error y los avisos van en texto dentro de la app, nunca con `alert()`.

### Móvil (375 px)
- [ ] AC-13: A 375 px de ancho ninguna vista (las del shell y la landing), el cajón ni el diálogo producen scroll horizontal (`scrollWidth` igual a `clientWidth`), en claro y oscuro. Además se comprueba a 320 px.
- [ ] AC-14 y AC-15 quedan **sustituidos el 2026-11-18** por AC-N13 a AC-N15 (barra inferior en vez de cajón). Texto original, solo como referencia: Por debajo de 960 px el lateral pasa a cajón: barra superior de una línea con menú, nombre de la vista y ruta activa; no hay franja propia para la ruta.
- [ ] AC-15: Con el cajón abierto, el contenido y la barra superior tienen `inert`; el foco entra en el ítem actual, Escape o tocar el velo lo cierran y el foco vuelve al botón de menú. Si la ventana pasa a escritorio con el cajón abierto, se cierra y se quita `inert`.
- [ ] AC-16: Todas las dianas táctiles miden al menos 44×44 px; los campos usan 16 px de cuerpo para que iOS no amplíe.

### Accesibilidad de navegación
- [ ] AC-17: Al cambiar de vista, el foco va al `h1` de la vista (`tabindex="-1"`), sin anillo visible por ratón, y el ítem del menú lleva `aria-current="page"`.
- [ ] AC-18: Los controles que filtran o eligen dentro de una vista no pierden el foco de teclado al pulsarse (se actualiza su estado en el mismo elemento o el foco se restaura al equivalente).
- [ ] AC-19: El nombre accesible de cada control contiene su texto visible (WCAG 2.5.3); por ejemplo "Día 36, anterior".
- [ ] AC-20: Con `prefers-reduced-motion: reduce` no hay animaciones de movimiento; el spinner se sustituye por un indicador estático.

### Sin cambios funcionales
- [ ] AC-21: Cero cambios en la lógica de estudio (planificación de días, repetición espaciada, cálculo de dominio, corrección, cuotas de IA).
- [ ] AC-22: Cero cambios en las claves y el formato de los datos guardados (`localStorage` y sincronización: `src/scripts/state.ts`, `sync.ts`, `queue.ts`, `library.ts`, `pulse.ts`, `api.ts`). El progreso guardado antes del rediseño carga idéntico.
- [ ] AC-23: Cero cambios en `src/data/`. Textos de contenido, mazos y planes se muestran tal cual.
- [ ] AC-24: `npm run build` y `npm run test:plan` siguen pasando.

## Navegación (2026-11-18)

### Decisiones del dueño (2026-11-18)
1. Nueva arquitectura de información, con los grupos "más separados pero organizados": cada grupo con su etiqueta y espacio propio, sin ruido.
2. **Lateral** con grupos plegables y submenús; solo el grupo activo está desplegado por defecto:
   - **Hoy**: Panel y Plan diario fusionados en una vista.
   - **Destrezas**: Gramática (unidades + Use of English), Vocabulario (tarjetas + Mis palabras), Reading & Listening, Writing, Speaking.
   - **Práctica y exámenes**: Diagnóstico, Prueba rápida, Simulacro, Qué examen.
   - **Mi progreso**: Mi seguimiento, Errores.
   - **Recursos**.
3. **Barra superior, derecha**: Tutor (abre un panel lateral desde cualquier vista; deja de ser página), tema (un único botón de icono que alterna claro/oscuro; no es un select ni una entrada de Ajustes) y avatar con la inicial del estudiante (menú con Mi perfil, Cuenta, Ajustes y Cerrar sesión).
4. **"Reiniciar" se quita** de la interfaz por ahora. No se borran datos ni código.
5. **Más espacio útil**: lateral contraíble a iconos, contenido a todo el ancho, dos columnas en pantallas anchas, menos tarjetas apiladas.
6. **Móvil (375 px)**: barra inferior con 4 entradas (Hoy, Destrezas, Práctica, Progreso); el resto en el menú del avatar.

### Mapa de rutas (antes → después)

Las rutas son el `#hash` de hoy. Toda ruta vieja sigue funcionando: se resuelve a la nueva y la barra de direcciones se corrige con `history.replaceState` (sin entrada nueva en el historial, así "Atrás" no rebota).

| Ruta vieja | Etiqueta vieja | Ruta nueva | Dónde vive ahora |
|---|---|---|---|
| `#panel` | Panel | `#hoy` | Hoy |
| `#plan` | Plan diario | `#hoy` | Hoy (el día abierto se conserva con `setOpenDay`) |
| `#examenes` | Qué examen | `#examenes` | Práctica y exámenes |
| `#diag` | Diagnóstico | `#diag` | Práctica y exámenes |
| `#gram` | Gramática | `#gram` | Destrezas › Gramática, pestaña "Unidades" |
| `#uoe` | Use of English | `#gram/uoe` | Destrezas › Gramática, pestaña "Use of English" |
| `#vocab` | Vocabulario | `#vocab` | Destrezas › Vocabulario, pestaña "Tarjetas" |
| `#mine` | Mis palabras | `#vocab/mias` | Destrezas › Vocabulario, pestaña "Mis palabras" |
| `#writing` | Writing | `#writing` | Destrezas |
| `#input` | Listening & Reading | `#input` | Destrezas, con la etiqueta "Reading & Listening" |
| `#speak` | Speaking | `#speak` | Destrezas |
| `#quiz` | Prueba rápida | `#quiz` | Práctica y exámenes |
| `#mock` | Simulacro | `#mock` | Práctica y exámenes |
| `#errors` | Errores | `#errors` | Mi progreso |
| `#tutor` | Tutor | `#hoy` + panel del Tutor abierto | Barra superior › Tutor |
| `#res` | Recursos | `#res` | Recursos |
| `#ajustes` | Ajustes | `#ajustes` | Menú del avatar |
| `#cuenta` | Cuenta | `#cuenta` | Menú del avatar |
| — (nueva, `landing-y-acceso` fase 8) | — | `#seguimiento` | Mi progreso |
| — (nueva, `cuenta-y-perfil`) | — | `#perfil` | Menú del avatar |
| `#auth=…` | (enlace mágico) | sin cambios | lo consume `api.ts` antes del enrutado |

Una ruta desconocida lleva a `#hoy`, como hoy lleva a `#panel`.

### Criterios de aceptación de la navegación

Estructura
- [ ] AC-N1: El lateral muestra, de arriba abajo: selector de ruta, y los cinco grupos en el orden de la decisión 2. Cada grupo tiene etiqueta visible (texto pequeño en `--ink-3`, en minúscula de frase, sin mayúsculas sostenidas) y al menos 24 px de separación con el grupo anterior. No hay pie con Ajustes, Cuenta, tema, "Reiniciar" ni contador de cuota.
- [ ] AC-N2: Hoy y Recursos son entradas directas (sin submenú). Destrezas, Práctica y exámenes y Mi progreso son grupos plegables. Al cargar, solo está desplegado el grupo que contiene la vista actual; el estudiante puede desplegar o plegar cualquier otro, y ese estado dura mientras la página siga abierta.
- [ ] AC-N3: Las fusiones (Hoy, Gramática, Vocabulario) son una sola vista con un solo `h1`. Gramática y Vocabulario separan sus dos partes con pestañas (`role="tablist"`, `tab`, `tabpanel`, flechas izquierda/derecha entre pestañas, `aria-selected`) y la pestaña elegida está en la ruta (`#gram/uoe`, `#vocab/mias`).
- [ ] AC-N4: Toda ruta vieja del mapa abre la vista nueva correspondiente (y la pestaña o el panel que diga el mapa) tanto al cargar la página como en un `hashchange`, y la dirección queda corregida con `replaceState`. Los `go("plan")`, `go("mine")`, etc. que hay en el código siguen llevando al mismo sitio.

Lateral plegable y contraído
- [ ] AC-N5: Cada grupo plegable es un `<button>` con `aria-expanded` y `aria-controls` hacia su lista; Enter y Espacio lo despliegan o pliegan y el foco se queda en el botón. El orden de Tab recorre botones de grupo e ítems visibles; los ítems de un grupo plegado no reciben foco (`hidden`). El nombre accesible del botón es la etiqueta del grupo.
- [ ] AC-N6: Si el grupo plegado contiene la vista actual, su botón lo indica de forma visible (marca petróleo y texto en `--nav-active-ink`), no solo por color, y su nombre accesible añade ", contiene la vista actual".
- [ ] AC-N7: Un botón "Contraer menú" / "Expandir menú" (`aria-expanded` sobre el lateral, `aria-controls`) reduce el lateral a 72 px de ancho con solo iconos. Contraído: se ven todos los ítems como iconos (los grupos se separan con un filete y espacio, no hay submenús plegables), cada icono tiene nombre accesible igual a su etiqueta y muestra un rótulo con ese nombre al recibir foco o hover (`role="tooltip"`, `aria-describedby` no hace falta porque el nombre ya lo lleva); el ítem actual lleva `aria-current="page"` y fondo `--bg-active`. La preferencia se recuerda en este navegador (decisión pendiente D-N3).
- [ ] AC-N8: El contenido ocupa todo el ancho que deja el lateral (sin el tope de 1040 px; tope de lectura de 72ch solo en párrafos). Cuando el área de contenido mide al menos 1000 px (1440 px de ventana con el lateral expandido y el Tutor cerrado), Hoy, Vocabulario y Mi seguimiento usan dos columnas; por debajo, una. Se mide con una consulta de contenedor sobre `<main>`, no con el ancho de la ventana, para que abrir el Tutor o contraer el lateral lo recalculen. Hoy muestra como máximo dos contenedores con borde por columna.

Barra superior
- [ ] AC-N9: La barra superior lleva a la izquierda la miga ("Destrezas / Vocabulario") y a la derecha, en este orden, Tutor, tema y avatar. Todo control mide al menos 44×44 px en táctil y 40×40 en puntero fino.
- [ ] AC-N10: *(Sustituido el 2026-12-09 por AC-60 a AC-63: botón con menú de cuatro temas y selector en Ajustes.)* **Tema.** Un único `<button>` con icono (luna en claro, sol en oscuro), `aria-label="Tema oscuro"` fijo y `aria-pressed` = `true` en oscuro y `false` en claro; un rótulo visible al foco/hover dice "Tema oscuro: activado" o "desactivado". Pulsarlo guarda `S.theme` en `"dark"` o `"light"` con `setTheme()` y `save()` (misma clave y formato que hoy), cambia el tema sin recargar y anuncia el cambio con `anunciar()`. Si `S.theme` es `null` (sigue al sistema), el estado inicial refleja `temaEfectivo()` y el primer toque fija el contrario. Ajustes deja de tener el selector de tema.
- [ ] AC-N11: **Tutor.** Botón con icono y texto "Tutor", `aria-expanded` y `aria-controls` hacia el panel. Abre un panel a la derecha (360–400 px) en cualquier vista sin salir de ella. En escritorio el panel es no modal (`role="complementary"`, `aria-labelledby` a su título), empuja el contenido si caben dos columnas y lo cubre si no; el foco entra en el campo de la pregunta. Escape o "Cerrar tutor" lo cierran y el foco vuelve al botón Tutor. Por debajo de 960 px es un diálogo modal a pantalla completa (`dialog` con `showModal`, foco atrapado, Escape cierra). El panel muestra el contador de créditos de IA (sale del pie del lateral) y los modos del tutor de hoy.
- [ ] AC-N12: **Avatar.** Botón con la inicial del estudiante (del nombre de Mi perfil; si no hay, la primera letra del correo; sin sesión, icono de persona), `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` y nombre accesible "Menú de la cuenta, <correo>". Abre un `role="menu"` con, en este orden: Mi perfil, Cuenta, Ajustes, separador, Cerrar sesión (`menuitem`). Al abrir, el foco va al primer elemento; flechas arriba/abajo recorren (con vuelta), Inicio/Fin van al primero/último, Enter/Espacio activan, Escape cierra y devuelve el foco al avatar, Tab cierra y sigue el orden normal; un clic fuera cierra. La cabecera del menú (no enfocable) muestra nombre y correo.

Móvil
- [ ] AC-N13: Por debajo de 960 px no hay lateral ni cajón: barra superior de una línea (nombre de la vista, Tutor como icono con nombre accesible "Tutor", tema, avatar) y barra inferior fija con 4 entradas con icono y texto: Hoy, Destrezas, Práctica, Progreso, como `<nav aria-label="Secciones">`. La entrada que contiene la vista actual lleva `aria-current="page"` y una marca de forma (barra superior de 2 px en `--accent` más texto en peso 600).
- [ ] AC-N14: Hoy navega directo. Destrezas, Práctica y Progreso abren una hoja inferior (`dialog` modal) con los ítems de su grupo, el actual marcado con `aria-current="page"`; el foco entra en el ítem actual o el primero; Escape, el velo o elegir un ítem la cierran y el foco vuelve a la entrada de la barra (o al `h1` de la vista nueva si se navegó, AC-17). Recursos, el selector de ruta, Mi perfil, Cuenta, Ajustes y Cerrar sesión están en el menú del avatar.
- [ ] AC-N15: A 375 y 320 px, en claro y oscuro, con el menú del avatar, la hoja de grupo o el Tutor abiertos: sin scroll horizontal (`scrollWidth === clientWidth`), dianas ≥ 44×44, el último contenido no queda tapado por la barra inferior (relleno inferior = alto de la barra + `env(safe-area-inset-bottom)`). A 320 px los cuatro textos de la barra inferior caben en una línea sin cortarse.

"Reiniciar"
- [ ] AC-N16: No existe ningún control visible ni accesible con el texto "Reiniciar" o equivalente que borre el progreso (ni en el lateral, ni en Ajustes, ni en el menú del avatar). `resetState()` sigue existiendo y el progreso guardado no se toca. Los botones "Reiniciar" de Reading & Listening que vuelven a hacer las preguntas de un texto no se ven afectados.

Accesibilidad (WCAG 2.1 AA) y lector de pantalla
- [ ] AC-N17: Hitos: `<nav aria-label="Menú principal">` (lateral), `<header>` (barra superior), `<main>`, panel del Tutor como `complementary` con nombre, `<nav aria-label="Secciones">` (barra inferior). Un único `h1` por vista.
- [ ] AC-N18: Cada control de la navegación anuncia nombre, rol y estado (4.1.2): grupo "Destrezas, botón, contraído/expandido"; ítem "Vocabulario, enlace, página actual"; tema "Tema oscuro, botón de alternancia, pulsado/no pulsado"; avatar "Menú de la cuenta, botón, menú emergente, contraído". Los cambios que no mueven el foco (tema, créditos) se anuncian por la región viva de `anunciar()`.
- [ ] AC-N19: Foco visible en todos los controles nuevos (anillo de 2 px `--focus`, ≥ 3:1 contra `--bg-muted`, `--bg` y `--bg-active`, AC-8); nada abierto (menú, panel, hoja) tapa el elemento con foco (2.4.11 no es AA en 2.1, pero se cumple igual).
- [ ] AC-N20: Contraste medido de las parejas nuevas o con papel nuevo (etiqueta de grupo `--ink-3` sobre `--bg-muted`, ítem de barra inferior `--ink-2`/`--nav-active-ink` sobre `--bg`, marca `--accent` sobre `--bg`, menú del avatar `--ink` sobre `--bg` y su hover `--bg-muted`) ≥ 4,5:1 en texto y ≥ 3:1 en marcas y bordes, ambos temas; se añaden a la tabla de contraste antes de usarse.
- [ ] AC-N21: Con `prefers-reduced-motion: reduce`, desplegar grupos, contraer el lateral, abrir el panel, el menú y la hoja no animan movimiento (duración 0). Sin reducción, ninguna transición supera 200 ms.
- [ ] AC-N22: Reflow (1.4.10): a 320 px de ancho CSS (equivale a 1280 px al 400 %) toda la navegación es usable sin scroll en dos direcciones.

## Dirección v3 (2026-12-08)

Fuente: `docs/diseno/direccion-v3.md` (fichas, estados, movimiento, tono) y `docs/diseno/critica-2026-12.md` (hallazgos con su id entre paréntesis). Donde `direccion-v3.md` y las tablas de fichas de este spec choquen, manda lo enmendado aquí. Ningún criterio de esta sección cambia la lógica de estudio, los datos guardados ni `src/data/` (AC-21 a AC-23 siguen mandando).

### Los 7 ajustes aceptados
- [ ] AC-25: **Radios.** Solo existen `--r-lg` 12 px (contenedor: tarjeta, cola, diálogo, hoja), `--r-md` 8 px (control y fila: botón, campo, fila-tarjeta, paso, ítem de menú, filtro), `--r-sm` 6 px (chip, segmento de barra, anillo de foco, insignia) y `--r-pill` 999px (solo barras de progreso y avatar). Ningún `border-radius` de `global.css` usa otro valor que estas fichas (o `0`). Anidado: radio interior = exterior menos el relleno. (K4)
- [ ] AC-26: **Cifra de tile.** `--t-stat` = `600 28px/32px`, ancho 87,5 %, `tabular-nums`, en todos los anchos (sustituye a 32/36 y 28/32 en ≤ 420 px). (J1)
- [ ] AC-27: **`--warn` solo para avisos reales** (retraso acumulado, sin conexión, sincronización pendiente, cupo casi agotado). Lo pendiente de hoy ("12 para hoy", "24 para hoy") y las etiquetas de tipo de día ("Consolidar") usan `chip.ac` (`--accent-ink` sobre `--accent-soft`) o chip neutro. Ningún nodo pinta `--warn`/`--warn-soft` sin el atributo `data-aviso`. (K3)
- [ ] AC-28: **Barra de dominio.** Cada barra de dominio por destreza lleva una marca vertical fija al 70 % (`--ink-3` sobre `--bg-muted`, ≥ 3:1) y el estado en texto junto al porcentaje ("58 %, floja"); el relleno es `--accent`, y `--bad` solo si está por debajo del umbral, siempre acompañado de ese texto. Una frase visible explica la marca ("La marca vertical es el 70 %…"). El estado nunca se comunica solo por color (1.4.1). (A3)
- [ ] AC-29: **Sin iniciales en filas.** Ninguna fila, tarjeta ni lista (app y landing) lleva iniciales de dos letras como avatar ("UE", "VO", "PV"…). Donde hace falta un apoyo visual va un icono de línea del sprite con `aria-hidden="true"`. El único avatar con inicial es el del menú de la cuenta (AC-N12). (A4, S4)
- [ ] AC-30: **Acción principal en el primer pantallazo del móvil.** A 390×844 y a 360×800, en cada vista del shell que tenga acción principal y en la landing, con progreso vacío y con el progreso real, el borde inferior del botón principal queda por encima del borde superior de la barra inferior (`innerHeight − alto de nav[aria-label="Secciones"]`, 784 px a 844) sin desplazar la página. (M2)
- [ ] AC-31: **`--d-exit` 140 ms.** La salida de diálogo, hoja inferior, panel del Tutor y menú del avatar usa `--d-exit` (140 ms, `ease`), siempre más corta que su entrada (`--d-slow` 200 ms). Con `prefers-reduced-motion: reduce`, 0. Nada se anima con `transition: all`, ancho ni alto; las barras cambian de ancho sin animación.

### Hoy (variante B, con el contexto lateral de la variante A en escritorio)
> **Hoy, decisión del dueño del 2026-12-12:** la maqueta `variante-b-reloj.html` queda desactualizada; manda el estilo lila actual y el funcionamiento. Cambia respecto a AC-21 y AC-32 a AC-38: (1) **día que toca** = el siguiente al último hecho (antes, el primero sin hacer: un día saltado dejaba la app clavada en él); los saltados se ofrecen en "Para otro rato"; sin ninguno hecho, el que dejó el diagnóstico. (2) El paso se marca con un botón ("Hecho, siguiente paso" / "Ya lo hice"), no con casilla, y cualquiera pendiente se puede adelantar con "Hacer ahora". (3) Los pasos con contenido dentro se abren con el botón principal. (4) "Producción" se escribe en el Tutor, que recibe la tarea puesta. (5) "Tarjetas por repasar" cuenta solo las ya estudiadas y vencidas; las nunca vistas van aparte. (6) En estrecho la línea de 45 minutos va sin rótulos visibles, para no recortarlos. Datos guardados y `src/data/` sin cambios.

- [ ] AC-32: **Encabezado.** Miga "Hoy"; línea pequeña "Semana S de 24, día D" (comas o "de", sin punto medio); `h1` = título del día abierto (`Day.t`); entradilla = objetivo del día. Los botones "Día D−1, anterior" y "Día D+1, siguiente" son secundarios, van en el encabezado y su nombre accesible contiene su texto visible (AC-19).
- [ ] AC-33: **Reloj de 45 minutos.** Una `ol` con nombre "Los 45 minutos de hoy" y un segmento por bloque del día abierto, con ancho proporcional a sus minutos (`DayBlock.min`) y texto "0–8, hecho" / "20–34, ahora" / "34–45". Estado por forma y texto, no solo por color: hecho = ✓ de línea sobre `--ok-soft`; actual = número sobre petróleo relleno y `aria-current="step"`; pendiente = número con borde `--border-control`. Los minutos y nombres salen del plan del día, nunca escritos a mano.
- [ ] AC-34: **Tarjeta "Ahora".** Es el único protagonista de la vista: "Paso N de M, X minutos", nombre del paso, qué hacer y la **única** acción principal de Hoy, con un verbo concreto ("Hacer los seis ítems", "Repasar las 12 de hoy") que lleva exactamente al mismo sitio que el botón del paso actual hoy (`goto` o paso en línea). El control para marcar el paso como hecho (el de hoy, `setStep`) es una casilla dentro de una etiqueta que ocupa toda la fila (≥ 44 px de alto). Al marcar el último paso del día, su círculo se llena en 200 ms (único momento animado; nada con reducción de movimiento).
- [ ] AC-35: **Después y Hecho hoy.** Debajo de "Ahora", dos listas sin borde: "Después" (pasos pendientes con número, nombre y qué hacer) y "Hecho hoy" (✓, nombre, resumen y un botón discreto "Repetir" con nombre accesible "Repetir <paso>"). Al pie, "Dar el día por terminado" como **secundario**, nunca antes de los pasos. Día terminado: la tarjeta "Ahora" dice "Día D hecho" y no lleva acción principal (ver Open Questions v3-2).
- [ ] AC-36: **Contexto lateral (escritorio, variante A).** Con el área de contenido ≥ 1000 px (consulta de contenedor, AC-N8), dos columnas (≈ 1,7 : 1). La lateral lleva, en este orden: "Qué toca después" (la lógica de "Qué toca ahora" de hoy, lo más flojo primero), "Dominio por destreza" (AC-28) con un enlace discreto "Ver Mi seguimiento" solo si esa vista existe, y "Fuera de la app" (hueco de 2–3 enlaces de la feature de recursos; si aún no hay enlaces, el bloque no se pinta). Como mucho dos contenedores con borde por columna: "Fuera de la app" va sin borde, como lista con filetes. Por debajo de 1000 px la lateral baja, en el mismo orden, después de "Hecho hoy".
- [ ] AC-37: **Móvil.** Orden: encabezado, reloj, "Ahora", "Después", "Hecho hoy", contexto. La acción principal cumple AC-30 con el progreso vacío y con el real. Sin scroll horizontal a 320, 360, 375 y 390 px.
- [ ] AC-38: **Lo que sale de Hoy.** Insignias, los 120 días (calendario de las 24 semanas), "Lo que llevas hecho", el radar completo, el reto, la línea diaria y la franja de tiles no compiten con "Ahora": se mueven a Mi seguimiento cuando esa vista exista; mientras no exista, quedan al final de Hoy en una única región "Tu progreso completo" (`h2`), después de todo lo anterior (Open Questions v3-1). Ninguno se borra ni cambia su cálculo. (J1, J6, S2)

### Vocabulario (variante C)
- [ ] AC-39: **Encabezado y acción.** Línea pequeña "N mazos, M palabras" (contadas de los mazos de la ruta), `h1` "Vocabulario", entradilla sobre las cinco cajas. La única acción principal es "Repasar las N de hoy", con N = tarjetas pendientes de hoy de todos los mazos; con N = 0 no hay acción principal y el encabezado dice "Al día". Pestañas "Tarjetas" (chip "N para hoy") y "Mis palabras" (chip con su número), según AC-N3.
- [ ] AC-40: **Filtros por estado.** Un `role="group"` con nombre "Mostrar" y tres botones con `aria-pressed`: "Todos", "Con tarjetas hoy", "Sin empezar", cada uno con su número real. Pulsar uno conserva el foco (AC-18); un filtro sin resultados muestra un estado vacío con acción. Sustituyen a los once filtros por familia. (J5)
- [ ] AC-41: **Tabla de mazos.** `table` con columnas Mazo, Palabras, Para hoy, Cajas 1 a 5 (cinco columnas) y Acción (cabecera solo para lector). Filas agrupadas bajo `th scope="colgroup"`: "Base", "Para sonar natural", "Por tipo de palabra" (agrupación por la familia del mazo, decidida en la interfaz, no en `src/data`). El mazo de la semana lleva `aria-current="true"`, borde 2 px `--accent`, fondo `--accent-soft` y el texto "mazo de la semana". Los ceros van en `--ink-3`. Acción por fila: "Repasar" (secundario) si tiene tarjetas hoy, "Estudiar" (discreto) si no, "Empezar" (discreto) si está sin empezar; nombre accesible "<Acción> <mazo>". El estado se dice en texto, nunca solo con color.
- [ ] AC-42: **Móvil.** Con el contenedor < 700 px cada mazo es una fila: nombre, "64 palabras, 12 para hoy", las cajas como una línea de texto ("Cajas: 20, 18, 14, 8, 4") y la acción a la derecha; sin scroll horizontal a 320 px; dianas ≥ 44 px (Open Questions v3-3).
- [ ] AC-43: **Mis palabras.** Tabla Palabra (`lang="en"`), Significado y Estado (chip: "Fallada 3 veces" en `--bad`, "Caja N" neutro). Sin cambios en `mine.ts` salvo el marcado.

### Fallos reales de la crítica (cada uno con un test que falla antes del arreglo)
- [ ] AC-44: **"null" literal (A5).** Ninguna vista pinta los textos "null", "undefined" ni "NaN" como contenido, con progreso vacío ni con el real. Causa conocida: `src/scripts/views/panel.ts:126-133` pasa `null` al `append()` nativo (no a `el()`, que ya filtra nulos), que lo convierte en texto.
- [ ] AC-45: **Vocabulario descuadrado (J2).** Toda clase que pinta `src/scripts/views/vocab.ts` tiene regla en `global.css`; ningún chip se estira a todo el ancho de su fila; el nombre del mazo va a la izquierda y su acción a la derecha; si "Cómo lo estudias" sigue en la vista, su icono va antes del título.
- [ ] AC-46: **Dos acciones principales en Plan diario (J3).** En Hoy hay exactamente un nodo visible con fondo `--fill` en cualquier estado del día; "Dar el día por terminado" y "Mostrar / ocultar significados" no usan `--fill`.
- [ ] AC-47: **Dos `h1` antes de elegir ruta (A2).** Sin ruta elegida, hay un único `h1` visible y accesible ("¿Por dónde empiezas?"): la vista de debajo no se monta o queda `inert` y oculta al lector hasta elegir.
- [ ] AC-48: **Dianas de menos de 44 px (A1).** En móvil ningún control de Hoy (casillas de "hecho" y de tarjeta, botones "Ir", chip de IA) mide menos de 44×44 px; las casillas van dentro de una etiqueta de toda la fila.
- [ ] AC-49: **Leyenda que no coincide (J7).** La leyenda del calendario de semanas (`src/scripts/views/plan.ts:388`, "Verde: hecho. Amarillo: donde estás") describe lo que se pinta: el día actual se marca por forma (borde 2 px `--accent` y `aria-current`) y la leyenda lo dice con esas palabras, sin nombres de color.
- [ ] AC-50: **Contenido real (K2).** Lo que se muestra en Hoy y Vocabulario (títulos, bloques, minutos, mazos, número de palabras, cajas) sale de `src/data/` y del progreso guardado; con el fixture real, los números coinciden con los calculados de los datos (por ejemplo, en B1 → B2, 11 mazos y la suma de sus tarjetas). Toda maqueta o captura nueva de `docs/diseno/` usa el mismo contenido real; nada inventado.

## Dirección v4 (2026-12-08)

Fuente: `docs/diseno/direccion-v4.md` (v4, decisión del dueño 2026-12-08), maqueta `docs/diseno/variantes/v4-oscuro.html` y capturas `docs/diseno/capturas/v4-*.png`. Sustituye a v3 solo en color, elevación, tipografía, radios, espaciado y uso del acento. Donde choque con lo anterior, manda esta sección y las tablas enmendadas de "Design Tokens".

- [ ] AC-51: **Oscuro por defecto (v4, decisión del dueño 2026-12-08).** `:root` de `global.css` lleva la paleta oscura; la clara vive solo en `:root[data-theme="light"]`. No hay `prefers-color-scheme` en `global.css`: con el sistema en claro y sin elección guardada (`S.theme` `null`) la app se ve oscura. La elección explícita (`S.theme` `"light"`/`"dark"`) sigue funcionando y se guarda igual; no hay migración de datos: un `null` guardado se lee como oscuro sin reescribirse.
- [ ] AC-52: **Fichas v4.** Los valores de la tabla "Color (papeles)" (enmendada a v4) en los dos temas, y los alias de v3 (`--bg`, `--bg-muted`, `--bg-hover`, `--bg-active`, `--nav-active-ink`, `--border`, `--border-control`) apuntan a las fichas base según `direccion-v4.md` §2.2. La lima (`--fill`) solo rellena, con texto `--on-fill` negro; en claro nunca es texto ni trazo. El botón principal lleva borde 1 px `--accent` en los dos temas (en claro le da 7,63:1 sobre blanco).
- [ ] AC-53: **Elevación.** `--shadow` en tarjetas (capa 1) y `--shadow-dialog` en diálogo y panel del Tutor (capa 3); sin `box-shadow` inset para simular bordes. La fila actual usa borde, no sombra.
- [ ] AC-54: **Tipografía y aire.** Escala v4 de la tabla "Tipografía"; todo `font:` abreviado con una ficha `--t-*` nombra también la familia (`var(--f-body)`); nada de texto por debajo de 13 px en las reglas tocadas por v4. Margen de vista 48 / 20 px, relleno de tarjeta 24 px, menú lateral 280 px.
- [ ] AC-55: **Filtros y filas de Vocabulario.** El filtro de familia elegido ("Todas" incluido) usa el estilo de lo actual (`--accent-soft`, borde `--accent`, texto `--accent-ink`, `aria-pressed="true"`), nunca `--fill`; solo la acción principal usa `--fill`. En cada fila de mazo el nombre va a la izquierda (columna 1) y el chip de "N hoy"/"al día" a la derecha, sin estirarse (amplía AC-45).

## Paleta A/B (2026-12-09)

Fuente: decisión del dueño 2026-12-09 sobre la maqueta aprobada de acceso (variantes «A · Oscuro suave» y «B · Claro cálido»). Sustituye los valores de color de v4; tipografía, radios, espaciado, elevación y reglas de AC-51 a AC-55 siguen igual. Descripción y derivación: `docs/diseno/direccion-v4.md` §11.

- [ ] AC-56: **Paleta A/B.** `:root` lleva la variante A y `:root[data-theme="light"]` la B, con los valores de la tabla "Color (papeles)". En A la lima `#D4F25C` es a la vez `--accent`, `--focus` y `--fill` (texto `--on-fill` `#111111`); en B `--accent`, `--focus` y `--fill` son la tinta `#1A1A17` (texto `--on-fill` `#F3F0E8`) y la lima solo aparece como `--art-1` en la ilustración decorativa. Los campos usan `--field`. `theme-color` y `manifest.webmanifest` usan `#18181B`; con claro elegido, `nav.ts` pinta `--paper` (`#F3F0E8`). Todas las parejas de la tabla de contraste pasan su mínimo en los dos temas (`tests/fichas.test.mts`).

## Tema (2026-12-09)

Fuente: decisión del dueño 2026-12-09. Sustituye AC-N10 y D-N1; AC-51 sigue en pie (oscuro por defecto, sin `prefers-color-scheme` en `global.css`: Automático se resuelve en script y pone `data-theme` al papel que toca).

- [ ] AC-57: **Cuatro temas, acento lila.** Elecciones válidas: `"dark"` (Oscuro), `"light"` (Claro), `"auto"` (Automático) y `"sepia"` (Lectura cálida). `global.css` tiene `:root` (oscuro), `:root[data-theme="light"]` y `:root[data-theme="sepia"]`; no hay bloque `auto` ni `dark`. Lectura cálida: papel `#F4ECDD`, superficies algo más claras y cálidas, tinta marrón `#3B2F24`, tintas secundarias marrón-gris, líneas cálidas, acento / foco / relleno `#5E44C4` con texto blanco encima; ok / bad / warn ajustados. Sus valores son los de la columna "Sepia" de la tabla "Color (papeles)" y todas las parejas de la tabla de contraste pasan su mínimo en los tres papeles (`tests/fichas.test.mts`).
- [ ] AC-58: **Guardado sin migración.** En la app la elección se guarda en `S.theme` (tipo `"dark" | "light" | "auto" | "sepia" | null`), como hasta ahora; `null` y los valores viejos (`"dark"`, `"light"`) siguen valiendo y nada se reescribe al cargar. Como el tema es del aparato (no viaja al servidor, `sync.ts`) y las páginas públicas no tocan el progreso (landing-y-acceso AC-4/AC-5), la elección se copia además en la clave de este navegador `ruta-b1b2-tema`; las páginas públicas solo escriben esa clave. Lectura, en todas las páginas: `ruta-b1b2-tema` → `theme` del progreso → oscuro. Un valor desconocido se ignora.
- [ ] AC-59: **Sin destello.** Un script en línea en el `<head>` de `Base.astro` (después del guardián) lee la elección con la regla de AC-58 y pone `data-theme` antes del primer pintado; con Automático, el papel que pide el sistema. Sin elección no toca nada (oscuro). Las páginas no llevan scripts de tema propios.
- [ ] AC-60: **Botón y menú.** `<button>` de icono de 44×44 px con `aria-label="Tema"`, `aria-haspopup="menu"`, `aria-expanded` y `aria-controls` al menú. El menú es `role="menu"` con cuatro `role="menuitemradio"` (Oscuro, Claro, Automático, Lectura cálida) con `aria-checked` en la elección vigente (Oscuro si no hay ninguna). Abrir lleva el foco a la opción marcada; flechas arriba/abajo con vuelta, Inicio/Fin; Enter/Espacio o clic eligen, cierran y devuelven el foco al botón; Escape cierra y devuelve el foco; Tab y clic fuera cierran. El cambio se anuncia por la región viva ("Tema: Lectura cálida"). Entrada del menú ≤ 200 ms (`--d-base`); con movimiento reducido, sin animación.
- [ ] AC-61: *(2026-12-12: con la barra superior de 4.9 el botón de la app pasa del lateral a esa barra, entre Tutor y la cuenta; mismo comportamiento.)* **Dónde.** App: cabecera del lateral, a la derecha del logo Hito (con el lateral contraído, debajo del logo); por debajo de 960 px el lateral queda encima del contenido y el botón sigue a la vista. `/bienvenida/`: barra superior, antes de Entrar / Crear cuenta. `/entrar/`: esquina superior derecha. Sin scroll horizontal a 320 px.
- [ ] AC-62: **Automático en vivo.** Con Automático, un cambio de `prefers-color-scheme` con la página abierta cambia el papel sin recargar, en la app y en las páginas públicas.
- [ ] AC-63: **Ajustes y barra del navegador.** Ajustes → Tema es un control segmentado (`radiogroup`) con las mismas cuatro opciones, sincronizado con el botón en los dos sentidos. `<meta name="theme-color">` sigue al papel efectivo (`--paper`) en la app y también en `/bienvenida/` y `/entrar/` (pendiente de 2026-12-09), también cuando Automático cambia.

## Iconos (2026-12-09)

Fuente: decisión del dueño 2026-12-09. No cambia textos, cálculos ni datos; los glifos de texto que hacían de icono en los botones tocados (`‹`, `›`, `▶`, `♪`, `✓`) pasan a iconos del sprite.

- [ ] AC-64: **Un solo sprite.** `src/components/Iconos.astro` define todos los `<symbol id="i-…">` (viewBox 24, sin trazo propio) y se monta una vez en la app (`Rail.astro`), en `/bienvenida/` y en `/entrar/`; las páginas no llevan sprites propios. Cada `use[href^="#i-"]` de una página apunta a un símbolo que existe en esa página, y cada nombre que el código pide a `icono()` o a `Icono.astro` existe en el sprite.
- [ ] AC-65: **Un ayudante.** `icono(nombre, clase = "i")` en `src/scripts/dom.ts` devuelve `<svg class="i" aria-hidden="true" focusable="false"><use href="#i-<nombre>"/></svg>`; `Icono.astro` hace lo mismo en el marcado estático. `nav.ts` y la landing usan el ayudante (sin copias).
- [ ] AC-66: **Dónde.** Antetítulo (o `h1` si no lo tiene) de cada vista con el icono de su entrada del lateral; pestañas de Gramática y Vocabulario; antetítulos de las tarjetas de Hoy; fichas de cifras del progreso; botones: empezar/continuar (play), anterior/siguiente (chevrones), dar el día por terminado (check), guardar, reintentar (girar), lo que pide la IA (destello), escuchar/oír (altavoz), hablar (micro), filtros, salir/cerrar (x); avisos de error con icono de alerta; estados vacíos con icono grande (40 px). Como mucho un icono por elemento.
- [ ] AC-67: **Accesible.** Todo `svg.i` lleva `aria-hidden="true"` y `focusable="false"`; ningún botón queda sin nombre accesible (los que solo tienen icono conservan `aria-label`); el icono nunca sustituye al texto.
- [ ] AC-68: **Medida y color.** 16 px en botones pequeños, antetítulos, fichas y chips; 18 px en botones normales y pestañas; 40 px en estados vacíos. Color `currentColor` (tinta del elemento); el lila solo donde ya marca lo actual o lo principal. Igual en los cuatro temas; sin scroll horizontal a 320 px; dianas de 44 px sin cambios.

## Non-Goals
- Cambiar la paleta v2 o añadir colores nuevos de marca. (Superado por la dirección v4, decisión del dueño 2026-12-08: la paleta pasa a la de `direccion-v4.md`; sigue fuera de alcance añadir colores fuera de ella.)
- Cambiar el comportamiento del selector de ruta (va en `specs/selector-de-ruta/`).
- Reordenar, fusionar, añadir o quitar vistas o módulos. Excepciones decididas fuera de esta feature: la landing pública y Mi seguimiento las añade `specs/landing-y-acceso/`; aquí solo se maquetan. Excepciones decididas por el dueño el 2026-11-18 (solo estas): Panel + Plan diario → Hoy; Gramática + Use of English → Gramática; Vocabulario + Mis palabras → Vocabulario; Tutor pasa de vista a panel. Cada fusión junta lo que ya existe; no cambia su lógica ni su contenido.
- Borrar el progreso o la función que lo reinicia. "Reiniciar" sale de la interfaz (AC-N16), pero `resetState()` y los datos guardados no se tocan.
- Cambios en los archivos de `specs/cuenta-y-perfil/` o en su vista Mi perfil: aquí solo se decide dónde aparece su entrada (menú del avatar).
- Reescribir textos de contenido o de `src/data/`; solo se ajustan microtextos de la interfaz (etiquetas de botones, estados vacíos) donde hoy son genéricos.
- Animaciones decorativas, ilustraciones o mascotas.
- Cambios de backend, de sincronización o de almacenamiento.
- Un sistema de componentes en un framework distinto del que ya usa la app.

## Design Tokens

Los valores exactos viven en la maqueta y pasarán a `src/styles/global.css`. Los nombres son los de la maqueta.

### Color (papeles)

**Enmendada a v4, decisión del dueño 2026-12-08 (`direccion-v4.md` §2), y a la paleta A/B, decisión del dueño 2026-12-09 (AC-56; valores de v4 en el historial de git).** El oscuro es el predeterminado (`:root`); el claro se aplica con `:root[data-theme="light"]`. Las columnas siguen en el orden Claro / Oscuro / Sepia porque `tests/fichas.test.mts` las lee así; Sepia es Lectura cálida (`:root[data-theme="sepia"]`, AC-57, 2026-12-09). Los alias de v3 apuntan a una ficha base (`var(--…)`); aquí figura el valor al que resuelven. Valores v3 anteriores: `direccion-v4.md` §2.1, columna "Antes".

| Papel | Token | Claro | Oscuro | Sepia | Uso |
| --- | --- | --- | --- | --- | --- |
| Fondo de vista (capa 0) | `--paper` | #F3F0E8 | #18181B | #F4ECDD | Fondo de vista, barra superior, menú lateral |
| Tarjeta (capa 1) | `--surface` | #FFFFFF | #212125 | #FBF6EC | Tarjeta, tabla de mazos, selector de ruta, diálogo |
| Capa 2 | `--surface-2` | #F9F7F2 | #2A2A2F | #F8F1E4 | Hover de fila, tiles dentro de tarjeta, menús |
| Hundido | `--surface-3` | #EFEBE2 | #111113 | #EEE5D3 | Pista de barras, segmentos pendientes |
| Campo (2026-12-09) | `--field` | #FFFFFF | #18181B | #FBF6EC | Fondo de campos de texto, contraseña y área de texto |
| Línea | `--line` | #E2DED3 | #323236 | #E3D7C2 | Borde decorativo de tarjeta y separadores |
| Línea de control | `--line-2` | #858176 | #77777E | #8A7A64 | Borde de campo, botón secundario, filtro (≥ 3:1) |
| Fondo de trabajo (alias de `--surface`) | `--bg` | #FFFFFF | #212125 | #FBF6EC | Zona de contenido, tarjetas, controles |
| Fondo apagado (alias de `--surface-3`) | `--bg-muted` | #EFEBE2 | #111113 | #EEE5D3 | Tiles de cifra, pistas, desactivado |
| Hover (alias de `--surface-2`) | `--bg-hover` | #F9F7F2 | #2A2A2F | #F8F1E4 | Ítem de menú en hover |
| Activo en lateral (alias de `--surface-2`) | `--bg-active` | #F9F7F2 | #2A2A2F | #F8F1E4 | Ítem actual, selector de ruta |
| Tinta | `--ink` | #1A1A17 | #F4F4F2 | #3B2F24 | Texto principal |
| Tinta 2 | `--ink-2` | #4A4A44 | #C4C4C0 | #584A3C | Secundario, entradilla, menú en reposo |
| Tinta 3 | `--ink-3` | #6B6B63 | #9A9A95 | #6B5C4C | Micro, ayudas, metadatos, marca del 70 % |
| Tinta de nav activo (alias de `--accent-ink`) | `--nav-active-ink` | #4A33A6 | #DCD2FF | #46309C | Texto del ítem actual |
| Borde (alias de `--line`) | `--border` | #E2DED3 | #323236 | #E3D7C2 | Separadores y tarjetas (decorativo) |
| Borde de control (alias de `--line-2`) | `--border-control` | #858176 | #77777E | #8A7A64 | Bordes de controles interactivos (≥ 3:1) |
| Acento (lila, v5) | `--accent` | #6A4FD8 | #B9A4FF | #5E44C4 | Actual, elegido, enlaces, botón discreto, barras, borde del botón principal |
| Sobre acento | `--on-accent` | #FFFFFF | #16112B | #FFFFFF | Texto sobre relleno de acento |
| Acento suave | `--accent-soft` | #EEE9FC | #2A2540 | #EEE6F3 | Fondo de lo actual (paso, fila, ítem, filtro elegido) |
| Tinta de acento | `--accent-ink` | #4A33A6 | #DCD2FF | #46309C | Texto sobre acento suave |
| Relleno principal (lila, v5) | `--fill` | #6A4FD8 | #B9A4FF | #5E44C4 | Solo la acción principal |
| Relleno principal hover | `--fill-hover` | #5A40C4 | #CCBCFF | #4F37AE | Hover de la acción principal |
| Sobre relleno | `--on-fill` | #FFFFFF | #16112B | #FFFFFF | Texto de la acción principal |
| Correcto | `--ok` / `--ok-soft` | #1D6B42 / #DCEFE2 | #86D7A4 / #173324 | #2B6334 / #E2EBD2 | Chip "al día", paso hecho |
| Aviso | `--warn` / `--warn-soft` | #6E5600 / #F4ECC8 | #F0C75E / #352B12 | #664E00 / #F2E4BE | Solo avisos reales (AC-27) |
| Error | `--bad` / `--bad-soft` | #A3302A / #F8E1DD | #FF9E8F / #3A1D19 | #9C3125 / #F6E0D5 | Errores, dominio < 70 % siempre con texto de estado (AC-28) |
| Foco | `--focus` | #6A4FD8 | #B9A4FF | #5E44C4 | Anillo de 2 px, separación 2 px |
| Velo | `--scrim` | rgba(20,21,18,.40) | rgba(0,0,0,.66) | rgba(59,47,36,.40) | Detrás de cajón y diálogo |
| Marca (2026-12-09, logo Hito, igual en los dos temas) | `--marca` / `--marca-tinta` | #B9A4FF / #16112B | #B9A4FF / #16112B | #B9A4FF / #16112B | Cuadrado del logo y su bandera |
| Ilustración (2026-12-09, solo decorativa, `aria-hidden`) | `--art-bg` / `--art-1` / `--art-2` / `--art-ink` | #E9E4F7 / #B9A4FF / #FFFFFF / #1A1A17 | #212125 / #B9A4FF / #2C2C31 / #16112B | #ECE3F2 / #B9A4FF / #FBF6EC / #3B2F24 | Fondo, lila, bocadillo y letra de la ilustración de la landing y `/entrar/` |

Sombras (v4 §3, AC-53): `--shadow` claro `0 1px 2px rgba(20,21,18,.06), 0 10px 24px -14px rgba(20,21,18,.22)`, oscuro `0 1px 0 rgba(0,0,0,.5), 0 12px 28px -16px rgba(0,0,0,.9)`; `--shadow-dialog` claro `0 28px 56px -16px rgba(20,21,18,.30), 0 2px 8px rgba(20,21,18,.10)`, oscuro `0 28px 56px -16px rgba(0,0,0,.85), 0 2px 8px rgba(0,0,0,.6)`. `--shadow` va en la capa 1 (tarjetas) y `--shadow-dialog` en la capa 3 (diálogo, panel del Tutor).

### Tipografía
Familia única: `"Instrument Sans", "Helvetica Neue", Arial, sans-serif` (pesos 400–700, anchura 75–100; titulares y cifras al 85–87,5 %). Cifras con `tabular-nums`. **Enmendada a v4, decisión del dueño 2026-12-08 (`direccion-v4.md` §5):** las fichas son `font` abreviado sin familia, así que todo uso escribe `font: var(--t-…) var(--f-body)` (AC-54). Nada por debajo de 13 px; el cuerpo no baja de 17 px.

| Paso | Token | Tamaño / interlínea | Peso | Uso |
|---|---|---|---|---|
| Display | `--t-display` | 40/46 (30/36 en < 960 px) | 650, ancho 85 % | `h1` de vista (v3: 32/38) |
| Cifra | `--t-stat` | 34/38 (30/34 en < 960 px) | 600, ancho 85 % | Valor de tile (v3: 28/32, AC-26) |
| H2 | `--t-h2` | 22/30 | 600 | Título de bloque y diálogo (v3: 20/28) |
| H3 | `--t-h3` | 19/28 | 600 | Título de tarjeta o sección (v3: 17/24) |
| Cuerpo | `--t-body` | 17/28 | 400 | Texto general y campos (v3: 15/24) |
| Pequeño | `--t-small` | 15/24 | 400–600 | Ayudas, metadatos, miga (v3: 13/20) |
| Micro | `--t-micro` | 13/20 | 500–600 | Chips, contadores (v3: 12/16) |

### Espaciado
Escala de 4 px sin cambios: `--s1` 4, `--s2` 8, `--s3` 12, `--s4` 16, `--s5` 20, `--s6` 24, `--s8` 32, `--s10` 40, `--s12` 48. **Uso v4 (decisión del dueño 2026-12-08, `direccion-v4.md` §6):** margen de vista 48 px en escritorio y 20 px en móvil; 32 px entre bloques; relleno de tarjeta 24 px (32 en el paso actual); menú lateral 280 px; botón principal 48 px de alto.

### Radios
**Enmendado a v4, decisión del dueño 2026-12-08 (`direccion-v4.md` §6):** `--r-lg` 16 px (tarjeta, paso actual, diálogo, hoja), `--r-md` 10 px (botón, campo, tile, fila, ítem de menú), `--r-sm` 6 px (chip, foco, insignia) y `--r-pill` 999px (barras, avatar, filtros). Ningún `border-radius` de `global.css` usa otro valor que estas fichas (o `0`). Anidado: radio interior = exterior − relleno cuando el relleno es pequeño.

Texto anterior, solo como referencia: v3 (AC-25) `--r-lg` 12 px, `--r-md` 8 px, `--r-sm` 6 px, `--r-pill` 999px; antes de v3, 14 / 12 / 8 / 6 px.

### Movimiento
`--d-fast` 120 ms (color, borde, opacidad en hover), `--d-base` 160 ms (pulsado), `--d-slow` 200 ms (cajón, diálogo). Curvas: `--ease-out` cubic-bezier(.23,1,.32,1) para entradas y pulsado; `--ease-drawer` cubic-bezier(.32,.72,0,1) para el cajón. El diálogo entra desde escala 0,97 con opacidad, centrado. Nada supera 200 ms; con movimiento reducido, duración 0. **Añadido 2026-12-08 (AC-31):** `--d-exit` 140 ms (`ease`) para toda salida (diálogo, hoja, panel del Tutor, menú del avatar); la salida siempre es más corta que la entrada.

## Tabla de contraste (medida)

Calculada con la fórmula de luminancia relativa de WCAG 2.x sobre los valores hexadecimales de los tokens leídos de `docs/diseno/maqueta-rediseno.html` (script de un solo uso, fuera del repo). Mínimo 4,5:1 para texto y 3:1 para bordes de control, foco y elementos gráficos. 35 parejas, 0 fallos. El 2026-12-08 se añaden las 6 de `docs/diseno/direccion-v3.md` §2 (medidas allí con la misma fórmula; dos repiten pareja con un uso nuevo): 41 filas. **Medida de nuevo con las fichas v4 (decisión del dueño 2026-12-08)**: las 41 filas anteriores se recalculan con los valores a los que resuelven los alias en v4, y se añaden las 33 parejas de `docs/diseno/direccion-v4.md` §8 (marcadas "(v4)"; varias repiten pareja con el nombre de la ficha base): 74 filas, 0 fallos. **Medida de nuevo con la paleta A/B (decisión del dueño 2026-12-09, AC-56)**: las 74 filas se recalculan y se añaden 3 parejas del campo (`--field`): 77 filas, 0 fallos. **Columna Sepia (Lectura cálida, decisión del dueño 2026-12-09, AC-57)**: las 77 filas medidas con sus fichas, 0 fallos; las parejas del menú de tema (`--ink` / `--accent-ink` sobre `--surface` / `--accent-soft`, foco y borde `--line-2` sobre `--paper`) ya están en la tabla. Script de un solo uso, fuera del repo.

| Texto/trazo | Fondo | Uso | Mín. | Claro | Oscuro | Sepia | Pasa |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `--ink` | `--bg` | Texto principal | 4.5:1 | 17.44 | 14.57 | 12.05 | sí |
| `--ink-2` | `--bg` | Texto secundario, entradilla | 4.5:1 | 8.92 | 9.17 | 7.93 | sí |
| `--ink-3` | `--bg` | Micro, ayuda, metadatos | 4.5:1 | 5.37 | 5.68 | 5.98 | sí |
| `--ink` | `--bg-muted` | Texto en lateral y tiles | 4.5:1 | 14.66 | 17.13 | 10.37 | sí |
| `--ink-2` | `--bg-muted` | Menú en reposo, etiqueta de tile | 4.5:1 | 7.50 | 10.78 | 6.82 | sí |
| `--ink-3` | `--bg-muted` | Grupo del lateral, sub de tile, texto desactivado | 4.5:1 | 4.52 | 6.67 | 5.15 | sí |
| `--ink` | `--bg-hover` | Menú en hover | 4.5:1 | 16.29 | 12.97 | 11.55 | sí |
| `--ink-3` | `--bg-hover` | Contador del menú en hover | 4.5:1 | 5.02 | 5.05 | 5.73 | sí |
| `--nav-active-ink` | `--bg-active` | Ítem de menú actual | 4.5:1 | 8.47 | 10.00 | 8.64 | sí |
| `--ink-3` | `--bg-active` | Subtítulo del selector de ruta | 4.5:1 | 5.02 | 5.05 | 5.73 | sí |
| `--accent` | `--bg` | Botón discreto, icono activo | 4.5:1 | 5.64 | 7.50 | 6.29 | sí |
| `--accent` | `--bg-muted` | Botón discreto en hover | 4.5:1 | 4.74 | 8.82 | 5.41 | sí |
| `--on-accent` | `--accent` | Filtro pulsado, insignia activa, paso actual | 4.5:1 | 5.64 | 8.54 | 6.77 | sí |
| `--accent-ink` | `--accent-soft` | Chip "Activa" | 4.5:1 | 7.64 | 10.23 | 7.97 | sí |
| `--ink` | `--accent-soft` | Fila u opción elegida | 4.5:1 | 14.70 | 13.27 | 10.66 | sí |
| `--ink-2` | `--accent-soft` | Subtítulo de fila u opción elegida | 4.5:1 | 7.52 | 8.35 | 7.01 | sí |
| `--on-fill` | `--fill` | Botón principal | 4.5:1 | 5.64 | 8.54 | 6.77 | sí |
| `--on-fill` | `--fill-hover` | Botón principal en hover y pulsado | 4.5:1 | 7.08 | 10.62 | 8.43 | sí |
| `--ok` | `--ok-soft` | Chip correcto, paso hecho | 4.5:1 | 5.41 | 7.99 | 5.80 | sí |
| `--warn` | `--warn-soft` | Chip de aviso | 4.5:1 | 5.90 | 8.66 | 6.26 | sí |
| `--bad` | `--bad-soft` | Chip de error | 4.5:1 | 5.58 | 7.69 | 5.74 | sí |
| `--ink` | `--bad-soft` | Título del banner de error | 4.5:1 | 13.96 | 13.92 | 10.22 | sí |
| `--ink-2` | `--bad-soft` | Detalle del banner de error | 4.5:1 | 7.14 | 8.76 | 6.73 | sí |
| `--bad` | `--bg` | Mensaje de error de campo | 4.5:1 | 6.97 | 8.05 | 6.77 | sí |
| `--border-control` | `--bg` | Borde de control | 3:1 | 3.89 | 3.61 | 3.86 | sí |
| `--border-control` | `--bg-muted` | Borde de control sobre gris | 3:1 | 3.27 | 4.24 | 3.32 | sí |
| `--border-control` | `--bg-active` | Borde del selector de ruta | 3:1 | 3.63 | 3.21 | 3.70 | sí |
| `--focus` | `--bg` | Anillo de foco | 3:1 | 5.64 | 7.50 | 6.29 | sí |
| `--focus` | `--bg-muted` | Foco sobre el lateral | 3:1 | 4.74 | 8.82 | 5.41 | sí |
| `--focus` | `--bg-active` | Foco sobre el ítem actual | 3:1 | 5.27 | 6.68 | 6.03 | sí |
| `--accent` | `--bg-muted` | Relleno de barra de progreso | 3:1 | 4.74 | 8.82 | 5.41 | sí |
| `--bad` | `--bg-muted` | Barra con dominio < 70% | 3:1 | 5.86 | 9.47 | 5.83 | sí |
| `--accent` | `--bg` | Borde de paso actual y fila elegida | 3:1 | 5.64 | 7.50 | 6.29 | sí |
| `--bad` | `--bg` | Borde de campo inválido | 3:1 | 6.97 | 8.05 | 6.77 | sí |
| `--ok` | `--bg` | Borde del punto de paso hecho | 3:1 | 6.49 | 9.37 | 6.64 | sí |
| `--ink-3` | `--accent-soft` | Metadatos en fila o paso actual (v3, 2026-12-08) | 4.5:1 | 4.53 | 5.17 | 5.29 | sí |
| `--ink-2` | `--accent-soft` | Descripción en fila actual (v3) | 4.5:1 | 7.52 | 8.35 | 7.01 | sí |
| `--accent` | `--accent-soft` | Borde de la fila actual (v3) | 3:1 | 4.75 | 6.83 | 5.56 | sí |
| `--nav-active-ink` | `--accent-soft` | Texto del mazo o día actual en tabla (v3) | 4.5:1 | 7.64 | 10.23 | 7.97 | sí |
| `--border-control` | `--bg-muted` | Segmento o caja pendiente (v3; misma pareja que "borde de control sobre gris") | 3:1 | 3.27 | 4.24 | 3.32 | sí |
| `--ink-3` | `--bg-muted` | Marca del 70 % en la barra de dominio (v3, AC-28) | 3:1 | 4.52 | 6.67 | 5.15 | sí |
| `--ink` | `--paper` | Texto sobre fondo de vista (v4) | 4.5:1 | 15.32 | 16.09 | 11.06 | sí |
| `--ink` | `--surface` | Texto en tarjeta (v4) | 4.5:1 | 17.44 | 14.57 | 12.05 | sí |
| `--ink` | `--surface-2` | Texto en capa 2 / hover (v4) | 4.5:1 | 16.29 | 12.97 | 11.55 | sí |
| `--ink-2` | `--paper` | Secundario en vista (v4) | 4.5:1 | 7.83 | 10.13 | 7.27 | sí |
| `--ink-2` | `--surface` | Secundario en tarjeta (v4) | 4.5:1 | 8.92 | 9.17 | 7.93 | sí |
| `--ink-2` | `--surface-2` | Secundario en capa 2, chip neutro (v4) | 4.5:1 | 8.33 | 8.16 | 7.60 | sí |
| `--ink-3` | `--paper` | Metadatos en vista (v4) | 4.5:1 | 4.72 | 6.27 | 5.49 | sí |
| `--ink-3` | `--surface` | Metadatos en tarjeta (v4) | 4.5:1 | 5.37 | 5.68 | 5.98 | sí |
| `--ink-3` | `--surface-2` | Metadatos en tile (v4) | 4.5:1 | 5.02 | 5.05 | 5.73 | sí |
| `--ink-3` | `--accent-soft` | Metadatos en fila actual (v4) | 4.5:1 | 4.53 | 5.17 | 5.29 | sí |
| `--ink-2` | `--accent-soft` | Descripción en paso o fila actual (v4) | 4.5:1 | 7.52 | 8.35 | 7.01 | sí |
| `--accent-ink` | `--accent-soft` | Texto de ítem, fila o filtro actual, chip "para hoy" (v4) | 4.5:1 | 7.64 | 10.23 | 7.97 | sí |
| `--accent` | `--surface` | Enlace o botón discreto en tarjeta (v4) | 4.5:1 | 5.64 | 7.50 | 6.29 | sí |
| `--accent` | `--paper` | Enlace, "ahora" del reloj (v4) | 4.5:1 | 4.95 | 8.28 | 5.77 | sí |
| `--accent` | `--accent-soft` | Borde del paso, fila o filtro actual (v4) | 3:1 | 4.75 | 6.83 | 5.56 | sí |
| `--on-fill` | `--fill` | Botón principal (v4) | 4.5:1 | 5.64 | 8.54 | 6.77 | sí |
| `--on-fill` | `--fill-hover` | Botón principal en hover (v4) | 4.5:1 | 7.08 | 10.62 | 8.43 | sí |
| `--on-accent` | `--accent` | Número sobre `--accent` relleno (v4) | 4.5:1 | 5.64 | 8.54 | 6.77 | sí |
| `--line-2` | `--surface` | Borde de control en tarjeta (v4) | 3:1 | 3.89 | 3.61 | 3.86 | sí |
| `--line-2` | `--paper` | Borde de control en vista (v4) | 3:1 | 3.42 | 3.99 | 3.54 | sí |
| `--line-2` | `--surface-3` | Segmento pendiente del reloj (v4) | 3:1 | 3.27 | 4.24 | 3.32 | sí |
| `--focus` | `--paper` | Anillo de foco en vista (v4) | 3:1 | 4.95 | 8.28 | 5.77 | sí |
| `--focus` | `--surface` | Anillo de foco en tarjeta (v4) | 3:1 | 5.64 | 7.50 | 6.29 | sí |
| `--accent` | `--surface-3` | Barra de progreso sobre su pista (v4) | 3:1 | 4.74 | 8.82 | 5.41 | sí |
| `--ink-3` | `--surface-3` | Marca del 70 % sobre la pista (v4) | 3:1 | 4.52 | 6.67 | 5.15 | sí |
| `--bad` | `--surface-3` | Barra floja sobre la pista (v4) | 3:1 | 5.86 | 9.47 | 5.83 | sí |
| `--ok` | `--surface` | Texto o icono correcto (v4) | 4.5:1 | 6.49 | 9.37 | 6.64 | sí |
| `--ok` | `--ok-soft` | Marca de hecho, chip correcto (v4) | 4.5:1 | 5.41 | 7.99 | 5.80 | sí |
| `--bad` | `--surface` | Texto "floja", error (v4) | 4.5:1 | 6.97 | 8.05 | 6.77 | sí |
| `--bad` | `--bad-soft` | Chip o banner de error (v4) | 4.5:1 | 5.58 | 7.69 | 5.74 | sí |
| `--warn` | `--surface` | Texto de aviso (v4) | 4.5:1 | 7.01 | 9.96 | 7.34 | sí |
| `--warn` | `--warn-soft` | Chip de aviso (v4) | 4.5:1 | 5.90 | 8.66 | 6.26 | sí |
| `--accent` | `--surface` | Borde del botón principal (coincide con el relleno en los dos temas desde 2026-12-09) (v4) | 3:1 | 5.64 | 7.50 | 6.29 | sí |
| `--ink` | `--field` | Texto escrito en un campo (2026-12-09) | 4.5:1 | 17.44 | 16.09 | 12.05 | sí |
| `--ink-3` | `--field` | Marcador de posición e icono del ojo en el campo (2026-12-09) | 4.5:1 | 5.37 | 6.27 | 5.98 | sí |
| `--line-2` | `--field` | Borde del campo sobre su propio fondo (2026-12-09) | 3:1 | 3.89 | 3.99 | 3.86 | sí |

Notas (paleta A/B, 2026-12-09):
- Las parejas más justas son `--border-control` sobre `--bg-muted` / `--surface-3` en claro (3,02:1) y `--line-2` sobre `--surface-2` en oscuro (3,21:1): si `--surface-3` se oscurece o `--line-2` se aclara (claro), o `--surface-2` se aclara (oscuro), hay que volver a medir. Por eso `--line-2` no es el de la maqueta (`#A9A59A` / `#5A5A60`, 2,5:1 y 2,3:1).
- `--ink-3` (#6B6B63) obliga a que `--surface-3` y `--accent-soft` en claro sean casi tan claros como `--paper` (≥ 4,5:1 con los metadatos encima): el hundido y lo actual se distinguen sobre todo por el borde y el relleno de sus barras, no por el fondo.
- Paleta v5 (lila): el lila de marca `#B9A4FF` solo da 2,0:1 sobre crema, así que en claro el acento, el foco y el relleno son `#6A4FD8` (5,64:1 con blanco encima y sobre blanco) y `#B9A4FF` queda para el logo y la ilustración (`--marca`, `--art-1`, decorativos y exentos).
- `--line` (#E2DED3 / #323236) no figura porque solo separa contenido (1,20–1,48:1) y no delimita controles; no debe usarse como borde de un control interactivo.
- Lectura cálida (2026-12-09): el lila de B (`#6A4FD8`) sobre el papel sepia da 4,81:1 (justo); se oscurece a `#5E44C4` (5,77:1 sobre `--paper`, 6,29:1 sobre `--surface`, 6,77:1 con blanco encima) para tener margen. Las más justas son `--line-2` sobre `--surface-3` (3,32:1) y `--ink-3` sobre `--surface-3` (5,15:1).
- El texto desactivado está exento de AA según WCAG, pero aun así se mide y cumple.
- Notas de la tabla v3 (terracota, `--bg-hover` claro): sustituidas; ver el historial de git de este archivo.

## Open Questions
- Resueltas el 2026-11-05 por el dueño: el esqueleto se aplica a todas las vistas; Ajustes y Cuenta en el pie del lateral; mismo acento en oscuro; Instrument Sans alojada en la app (`public/fonts/`, sin Google Fonts).
- Resuelta el 2026-11-06: el acento pasa a terracota #C2703F.
- Resuelta el 2026-11-06 (maqueta aprobada, `.agentflow/DECISIONS.md`): "Mi seguimiento" va como vista propia en "Atajos".
- Resuelta el 2026-11-06: el terracota queda solo en el botón principal; día actual y barras siguen en petróleo. AC-3 no cambia.
- Resuelta el 2026-11-18: nueva arquitectura de navegación (sección "Navegación (2026-11-18)"). Sustituye "Ajustes y Cuenta en el pie del lateral" y "Mi seguimiento en Atajos" (pasa a Mi progreso).
- Pendientes de confirmar por el dueño (2026-11-18), con la opción recomendada que aplica la maqueta:
  - D-N1 *(superada el 2026-12-09: Automático vuelve como una de las cuatro opciones del menú de tema, AC-57)*: "Automático" (seguir al sistema) desaparece como opción elegible: el icono solo alterna claro/oscuro. Quien no ha tocado nunca el tema sigue viendo el del sistema (`S.theme = null`). Recomendado: sí.
  - D-N2: El listener de `#resetBtn` en `main.ts` queda muerto al quitar el botón. Recomendado: quitar esas 8 líneas junto con el botón (no borra datos; `resetState()` se queda). Alternativa: dejarlo hasta que el dueño decida el destino de "Reiniciar".
  - D-N3: La preferencia "lateral contraído" se guarda en una clave aparte de este navegador (`ruta-ui-lateral`), fuera del progreso y sin sincronizar, para no tocar el formato guardado (AC-22). Recomendado: sí.
  - D-N4: En móvil, el selector de ruta vive en el menú del avatar (primera fila). Alternativa: chip de ruta en la barra superior, que a 320 px no cabe junto a Tutor, tema y avatar.
  - D-N5: En móvil, Destrezas/Práctica/Progreso abren una hoja con su lista (no saltan a la última vista usada). Recomendado: hoja.
- Resuelta el 2026-12-08: Hoy = variante B con el contexto lateral de A; Vocabulario = variante C; los 7 ajustes de `direccion-v3.md` (sección "Dirección v3 (2026-12-08)").
- Pendientes de confirmar por el dueño (2026-12-08), con la opción recomendada que aplican las tareas si no hay respuesta antes de llegar a ellas:
  - v3-1: Mientras Mi seguimiento no exista (la construye `landing-y-acceso` fase 8), lo que sale de Hoy (AC-38) queda al final de Hoy en una sola región "Tu progreso completo". Alternativa: quitarlo ya de la interfaz (se perdería de vista hasta entonces). Recomendado: dejarlo al final.
  - v3-2: Con el día terminado, Hoy no tiene acción principal; "Día D+1, siguiente" sigue en el encabezado. Alternativa: principal "Empezar el día D+1" (no cambia la lógica, solo abre el día). Recomendado: sin principal, para no empujar a hacer dos días seguidos.
  - v3-3: En móvil las cinco cajas de cada mazo se dicen como una línea de texto ("Cajas: 20, 18, 14, 8, 4"). Alternativa: ocultarlas, como la variante C. Recomendado: línea de texto (no se pierde información).
  - v3-4: Mazos sin familia (`Deck.cat` vacío) van al grupo "Base". Recomendado: sí.

## Dependencies
- Paleta v2 ya presente en `src/styles/global.css` (rama `redesign/ui`).
- `specs/selector-de-ruta/`: define el comportamiento del diálogo de ruta; este rediseño solo le da piel.
- Aprobación de la maqueta `docs/diseno/maqueta-rediseno.html` antes de tocar `src/`.
- `specs/cuenta-y-perfil/` confirmado en git antes de implementar nada de la dirección v3 (comparte `src/styles/global.css`, `src/pages/index.astro`, `src/scripts/nav.ts` y `src/scripts/main.ts`, hoy modificados sin confirmar en el árbol de trabajo).
- Suite de tests de interfaz (no existe): para medir AC-13, AC-15, AC-17 y AC-18 de forma repetible hace falta montarla como primera tarea del plan. Es la misma suite (`npm run test:ui`) de la que depende `specs/landing-y-acceso/` desde su fase 3; la monta esta feature.
