# Crítica de diseño, diciembre 2026

- Fecha: 2026-12-08. Rama `redesign/ui`.
- Alcance: la app real (build de `npm run build:fast` servido con `astro preview` en 127.0.0.1:4329) y las tres maquetas aprobadas (`maqueta-rediseno.html`, `maqueta-navegacion.html`, `maqueta-zona-gratuita.html`, con sus capturas de `capturas/`).
- Marco: `design:design-critique` (jerarquía, consistencia, usabilidad), `design:accessibility-review` (WCAG 2.1 AA), `frontend-design` (rasgos de aspecto genérico), `ui-ux-pro-max` (lista previa a entrega), `emil-design-eng` (movimiento).
- Severidad única: **crítico / alto / medio / bajo**.

## Cómo se obtuvo la evidencia

| Qué | Cómo | Salida |
|---|---|---|
| App real | Playwright con el Edge instalado, 390×844 y 1366×768, claro y oscuro. La API se simuló con 404 y las fuentes de Google se bloquearon (como en `tests/ui/fixtures.ts`). | `capturas/critica-app-{mob,desk}-{panel,plan,vocab,landing}.png`, `critica-app-*-oscuro-panel.png` |
| El guardián de acceso | La app redirige a `/bienvenida/` sin sesión. Se sembró en `localStorage` solo el marcador de cuenta local que la propia app usa para el modo sin conexión (`ruta-b1b2-cuenta`, `salida: null`), sin token ni contraseña. Se pulsó "Saltar y explorar por mi cuenta" en la bienvenida. | Panel, Plan diario y Vocabulario con un progreso vacío |
| Maquetas | Capturas que ya existen en `capturas/` y capturas nuevas de la maqueta de navegación | `capturas/critica-maqueta-nav-{mob,desk}.png` |
| Medidas en la página | Script de un solo uso (fuera del repo): scroll horizontal, controles de menos de 44 px, familias tipográficas en uso, sombras y número de `h1` | Las cifras aparecen en cada hallazgo |

**No verificado:** cómo se ve la app con Newsreader y Azeret Mono cargadas (se bloquearon y el navegador usó Georgia y Consolas en su lugar); lector de pantalla real (NVDA); Lighthouse y axe (no se ejecutaron en este paso); el contenido con progreso real (no existe `tests/fixtures/progreso-local-real.json`).

## Resumen

| Severidad | App real | Maquetas | Total |
|---|---|---|---|
| Crítico | 0 | 0 | 0 |
| Alto | 7 | 2 | 9 |
| Medio | 5 | 7 | 12 |
| Bajo | 2 | 3 | 5 |

La dirección aprobada funciona. Los problemas grandes no están en la paleta ni en la tipografía, sino en tres sitios: (1) la app real sigue con la piel anterior y tiene fallos visibles; (2) la vista fusionada **Hoy** no tiene maqueta, y las de Panel y Plan, juntas, la dejarían sobrecargada; (3) en móvil la acción principal queda debajo del primer pantallazo, tanto en la app como en la maqueta.

---

## 1. Jerarquía y claridad

| # | Sev. | Dónde | Hallazgo | Evidencia | Corrección |
|---|---|---|---|---|---|
| J1 | alto | App, Panel | Nueve bloques uno debajo de otro: 7 tiles de cifras, sesión de hoy, reto, línea diaria, 7 contadores a cero, radar, "Qué toca ahora", 26 insignias y los 120 días. 2.532 px de alto en escritorio. Nada indica qué hacer primero, y la acción principal ("Empezar el día 1") queda en la sexta posición. | `capturas/critica-app-desk-panel.png` | Hoy: un único plan del día como protagonista, con 2 contenedores por columna como máximo (AC-N8). Las insignias y los 120 días pasan a Mi seguimiento. Ver `direccion-v3.md` §8. |
| J2 | alto | App, Vocabulario | La maqueta está rota. Cada mazo ocupa una fila donde una píldora amarilla ("64 hoy") se estira a todo el ancho y el nombre del mazo queda pegado al borde derecho. En "Cómo lo estudias", la flecha va a la izquierda y el título a la derecha. El marcado nuevo convive con el CSS viejo. | `capturas/critica-app-desk-vocab.png` | Se corrige al aplicar el rediseño de la vista. Mientras tanto, revisar que las clases de `views/vocab.ts` tengan su CSS. |
| J3 | alto | App, Plan diario | Dos rellenos de acción principal en la misma vista ("Dar el día por terminado" y "Mostrar / ocultar significados"). Incumple AC-2. Además, "Dar el día por terminado" aparece antes que los pasos. | `capturas/critica-app-desk-plan.png` | Una sola acción principal por vista: la del paso actual. "Dar el día por terminado" pasa a secundaria y va al pie. |
| J4 | alto | Maquetas | La vista fusionada **Hoy** (decisión 2026-11-18) no está maquetada. `maqueta-navegacion.html` solo pinta Vocabulario, y `maqueta-rediseno.html` muestra Panel y Plan por separado. Si se suman, Hoy tendría 4 tiles, la tarjeta de sesión, "Qué toca ahora", el dominio y los pasos, con la sesión del día repetida dos veces (resumen y pasos). | `capturas/desk-light-panel.png`, `capturas/desk-light-plan.png` | Las variantes de `variantes/` resuelven Hoy de tres formas. Hay que elegir una antes de la fase de vistas. |
| J5 | medio | Maqueta, Vocabulario | 11 filtros por familia en dos filas, casi todos con un solo mazo ("Colocaciones 1", "Verbos 1"…). Ese filtro repite la lista y ocupa la zona que debería ser de la acción. | `capturas/desk-light-vocab.png` | Agrupar los mazos bajo 2 o 3 títulos (variante A), o filtrar por estado ("con tarjetas hoy", "sin empezar"; variante C). |
| J6 | medio | Maqueta, Panel | "Qué toca ahora" y la tarjeta de sesión del día compiten. Las dos tienen el mismo peso visual y repiten "24 tarjetas". | `capturas/desk-light-panel.png` | Solo un elemento manda en la vista (el paso actual). Lo demás pasa a contexto, con menos peso. |
| J7 | medio | App, Plan | La leyenda de las 24 semanas dice "Verde: hecho. Amarillo: donde estás", pero el día actual se pinta en naranja. | `src/scripts/views/plan.ts:388`, `capturas/critica-app-desk-plan.png` | Que la leyenda coincida con el estado real y que el día actual se marque por forma (borde de 2 px), no por color. |

## 2. Consistencia

| # | Sev. | Dónde | Hallazgo | Evidencia | Corrección |
|---|---|---|---|---|---|
| K1 | alto | App, global | La app aún usa la piel anterior. Acento naranja `#FE7F2D`, tres familias desde Google Fonts (Newsreader, Instrument Sans y Azeret Mono, medidas en página), `--shadow` en la tarjeta de vocabulario y en el panel, y el naranja también como relleno de barras y subrayado. Es el trabajo pendiente del plan, pero hoy el producto y la dirección aprobada no se parecen. | `src/styles/global.css:16`, `:25`, `:97`, `:160`, `:190`; `src/layouts/Base.astro:38-43` | Fases 2 a 5 de `specs/rediseno-limpio/tasks.md`. No hay que decidir nada nuevo. |
| K2 | medio | Maquetas | El contenido de las maquetas no es el real. `maqueta-rediseno.html` pone "24 palabras" por mazo y "314 en los mazos", cuando los datos dan 64/62/60/40 y 594 en total. `maqueta-navegacion.html` se inventa mazos que no existen ("Phrasal verbs de trabajo", "Incontables frecuentes", "False friends", "B2 First, unidad 6"). | `capturas/critica-maqueta-nav-desk.png`; `src/data/b1b2/decks.ts`, `decks3.ts` | Usar siempre el contenido de `src/data`. Las variantes v3 ya lo hacen. |
| K3 | medio | Maquetas | El amarillo de aviso (`--warn`) se usa para cosas que no son avisos: las tarjetas que tocan hoy ("12 hoy") y la etiqueta del día ("Consolidar"). Tener tarjetas para hoy es lo normal, no un problema. | `capturas/desk-light-vocab.png`, `desk-light-plan.png` | Lo pendiente de hoy, en `chip.ac` (petróleo suave). `--warn` se reserva para avisos reales (retraso acumulado, sin conexión). |
| K4 | bajo | Maquetas | Cinco radios (14, 12, 10, 8 y 6 px) con saltos de 2 px que no se distinguen y no marcan jerarquía. | `spec.md` §Radios | Tres pasos: 12 (contenedor), 8 (control y fila) y 6 (chip). Ver `direccion-v3.md` §4. |
| K5 | bajo | App | Los botones de texto cierran con "→" ("Estudiarlas con repetición espaciada →", "Mis palabras difíciles →"). | `capturas/critica-app-desk-plan.png`, `critica-app-desk-vocab.png` | Sin flecha: el verbo basta. |

## 3. Accesibilidad (WCAG 2.1 AA)

| # | Sev. | Criterio | Hallazgo | Evidencia | Corrección |
|---|---|---|---|---|---|
| A1 | alto | AC-16 del spec (2.5.5 es AAA en 2.1; el proyecto lo exige) | Plan diario en móvil: 17 controles de menos de 44 px, entre ellos las casillas de "hecho" y de cada tarjeta, de 13×13 px. Panel: botones "Ir" de 38×44 y chip "IA: sin servidor" de 133×38. | Medida en página, `capturas/critica-app-mob-plan.png` | Casilla dentro de una etiqueta de toda la fila (≥ 44 px de alto). Botones pequeños a 44 px en táctil. |
| A2 | alto | 1.3.1 / 2.4.6 | Al abrir la app sin ruta elegida hay dos `h1` visibles a la vez ("¿Por dónde empiezas?" y "Dónde estás hoy"). | Medida en página | Un solo `h1` por pantalla. La bienvenida tapa la vista con `inert`, o la vista no se monta hasta elegir. |
| A3 | medio | 1.4.1 Uso del color | Dominio por destreza: "por debajo del 70 % se marca en rojo". El porcentaje se lee, pero el estado "flojo" solo se comunica con color. | `capturas/desk-light-panel.png` | Marca fija al 70 % en cada barra y el estado en texto ("58 %, floja"). Ver las variantes. |
| A4 | medio | 1.1.1 / 4.1.2 | Las iniciales de las filas ("UE", "VO", "MP", "SI", "PV", "CO"…) se leen como letras sueltas antes del título y no aportan nada. | Maquetas y landing (`capturas/critica-app-desk-landing.png`) | Quitarlas o cambiarlas por un icono de línea con `aria-hidden="true"`. |
| A5 | medio | 1.3.1 / 4.1.2 | La app pinta el texto literal "null" bajo "Lo que llevas hecho". `el()` recibe `null` como hijo y `append()` lo convierte en texto. Lo oye el lector de pantalla. | `src/scripts/views/panel.ts:131-133`, `capturas/critica-app-desk-panel.png` | Filtrar los hijos nulos en `el()` o no pasarlos. Es un fallo funcional, fuera del alcance visual. |
| A6 | bajo | 1.4.3 | El botón "Entrar" desactivado de la landing es terracota con opacidad. El texto desactivado está exento, pero se lee como un botón activo y lavado, no como desactivado. | `capturas/critica-app-desk-landing.png` | Desactivado = `--bg-muted` con `--ink-3`, sin opacidad (ya lo dice AC-10; falta aplicarlo). |

Contraste: la tabla del spec (35 parejas) sigue vigente. Las parejas que las variantes v3 añaden se midieron con la fórmula WCAG 2.x y pasan (ver `direccion-v3.md` §2).

## 4. Móvil

| # | Sev. | Dónde | Hallazgo | Evidencia | Corrección |
|---|---|---|---|---|---|
| M1 | alto | App | El menú es una tira horizontal con scroll de 18 entradas. Debajo van "Tema: automático", "Reiniciar" (que AC-N16 prohíbe) y el chip de IA: unos 230 px antes del `h1`. | `capturas/critica-app-mob-panel.png`, `src/components/Rail.astro:12` | Barra inferior de 4 entradas (AC-N13), ya decidida. |
| M2 | alto | Maqueta, Panel en 375 px | Los 4 tiles en 2×2 empujan "Empezar el día 37" hasta unos 1.190 px. Queda fuera del primer pantallazo (812 px). | `capturas/mob-dark-panel.png` | Regla nueva: en móvil, la acción principal cabe en el primer pantallazo, por encima de la barra inferior. Medida en las variantes: A 746 px, B 583 px y C 704 px, todas por debajo de 784 px (844 menos los 60 de la barra). |
| M3 | medio | Maqueta, "Qué toca ahora" en móvil | La columna de texto se queda en unos 150 px por el hueco que se reserva a la derecha, y los títulos ocupan 3 o 4 líneas. | `capturas/mob-dark-panel.png` | En una columna estrecha, el texto ocupa todo el ancho y la acción baja a su propia línea. |

Scroll horizontal: 0 px en todas las pantallas medidas, tanto en la app como en las variantes.

## 5. Aspecto genérico ("anti-slop")

| # | Sev. | Rasgo | Dónde | Hallazgo y corrección |
|---|---|---|---|---|
| S1 | medio | Etiquetas monoespaciadas en mayúsculas con punto medio | App: 13 `text-transform:uppercase` en `global.css`, "MÓDULO 00 · PANEL", "RETO DE HOY", "LÍNEA DIARIA DE ESTUDIO" | Es el rasgo más típico de una plantilla. La maqueta aprobada ya lo quitó (miga en minúscula de frase), así que se corrige al aplicar el rediseño. |
| S2 | medio | Rejilla de tarjetas iguales con icono, título y párrafo | App: 26 insignias en 6 columnas | Con progreso cero, la mitad de la pantalla son tarjetas grises iguales. Mejor en Mi seguimiento, como lista compacta de "lo próximo que desbloqueas" (3 elementos). |
| S3 | medio | Emoji como icono | `src/data/achievements.ts:23` ("✍", se pinta como emoji en color) | AC-6. Se cambia por un icono de línea del sprite. Ojo: `src/data` no se toca por principio 7, así que el cambio va en la vista, con un mapa de icono por insignia. |
| S4 | bajo | Iniciales de dos letras como "avatar" de fila | Maquetas y landing | Ver A4. |
| S5 | bajo | Acento terracota | Fichas | El terracota y el barro son hoy el acento más asociado al aspecto generado por IA (cerca de #D97757). Se mantiene porque lo decidió la dueña, y aquí no se nota por tres razones: va sobre gris frío y blanco (no sobre crema), aparece una sola vez por pantalla y nunca como texto. No subir su frecuencia. |

No aparecen degradados morados, efecto cristal, blobs decorativos ni texto de relleno ("Potencia tu…"). El tono de los textos de la app es bueno: directo, en segunda persona y concreto ("Si lo dejas aquí, los pasos que marcaste se conservan").

## Lo que funciona y se conserva

- La paleta, con papeles estrictos y contraste medido (35 parejas, 0 fallos).
- Instrument Sans como única familia, con ancho al 87,5 % en titulares: da carácter sin una segunda familia.
- La navegación en 5 grupos, Tutor y tema arriba, y la barra inferior en móvil.
- El paso actual del plan, marcado con un borde de 2 px y el número relleno: claro sin depender del color.
- Los textos de `src/data`: concretos, con el error del hispanohablante como motivo ("que es donde el hispanohablante se delata").

## Prioridades

1. **Elegir la variante de Hoy** (J4, J1, M2). Sin esto, la fase de vistas mezclaría Panel y Plan.
2. **Aplicar las fichas y la fuente** (K1, S1, M1). Ya está planificado; es lo que más cambia la percepción.
3. **Arreglar los fallos visibles de la app** antes del rediseño, porque son baratos: el "null" (A5), los dos `h1` (A2), la leyenda (J7) y las dos acciones principales del Plan (J3).
