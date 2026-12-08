# Recursos didácticos: herramientas externas y "buscar palabra"

> Estado: **spec con decisiones del dueño (2026-12-08)**. Preguntas abiertas cerradas (ver "Decisiones del dueño"). Plan en `plan.md`, tareas en `tasks.md`.
> Pedido del dueño (2026-12-08), literal: "Debo crear una forma más didáctica: ponle link de páginas o cremas donde se escuchan música y se escribe la letra, se busca una palabra y su significado y todo eso."

## Overview

Hoy la vista **Recursos** (`#res`, grupo "Recursos" de la navegación de `specs/rediseno-limpio/`) es una lista de texto: por cada ruta, `src/data/{a2b1,b1b2,b2c1}/resources.ts` exporta `RES: ResourceGroup[]` (grupos con pares `[nombre, descripción]`) y `src/scripts/views/resources.ts` (`renderRes()`) los pinta en tarjetas. Nombra libros y webs, pero **no enlaza a ninguna** y no ofrece nada que el estudiante pueda hacer en ese momento.

Esta feature amplía esa misma vista (no crea otra) con dos cosas:

1. **Herramientas para practicar**: un catálogo corto y curado de sitios externos gratuitos, con enlace, agrupados por lo que se hace en ellos (escuchar canciones y completar la letra, buscar una palabra, oír cómo se pronuncia, escuchar con transcripción), y filtrados por la ruta activa (A2→B1, B1→B2, B2→C1). Cada herramienta dice en una línea qué se hace allí, si es gratis, si pide cuenta y si tiene anuncios, y da una consigna de uso concreta, en el tono de los textos actuales de Recursos.
2. **Buscar palabra**: un campo donde el estudiante escribe una palabra o expresión y la abre, en una pestaña nueva, en el diccionario o la herramienta de pronunciación que elija. La app solo construye el enlace: no descarga ni muestra contenido de terceros.

La app **solo enlaza**. No copia letras de canciones ni entradas de diccionario, no las incrusta y no llama a APIs de esos sitios.

## User Stories

- **US-1** Como estudiante, quiero ver en Recursos enlaces a sitios donde escucho una canción y escribo la letra, para practicar listening de forma entretenida fuera de los ejercicios de la app.
- **US-2** Como estudiante, quiero escribir una palabra y abrirla directamente en un buen diccionario (monolingüe para aprender, bilingüe si me atasco), para ver significado, ejemplos y pronunciación sin copiar y pegar en otra pestaña.
- **US-3** Como estudiante, quiero oír cómo se pronuncia una palabra en vídeos reales, para fijar el sonido y no solo la grafía.
- **US-4** Como estudiante de una ruta concreta, quiero que las herramientas que veo sean las que encajan con mi nivel, para no perder tiempo con material demasiado fácil o difícil.
- **US-5** Como estudiante, quiero saber antes de hacer clic si el sitio es gratis, si me pedirá cuenta y si tiene anuncios, para decidir si lo uso.
- **US-6** Como estudiante sin conexión, quiero seguir viendo la lista y entender por qué un enlace no va a abrir, en lugar de un error del navegador sin explicación.
- **US-7** Como estudiante que usa lector de pantalla o teclado, quiero saber que un enlace sale de la app y se abre en otra pestaña, y poder usar el buscador sin ratón.

## Acceptance Criteria

### Catálogo de herramientas

- [ ] **AC-1** La vista Recursos (`#res`) muestra, además de los grupos actuales, una sección "Herramientas para practicar" con las herramientas de la ruta activa. Los grupos existentes de `RES` se siguen mostrando sin cambios en su texto (constitución, regla 7).
- [ ] **AC-2** Las herramientas están agrupadas por actividad, con estos grupos como mínimo: "Canciones: escucha y completa la letra", "Diccionarios", "Pronunciación" y "Escucha con transcripción". Un grupo sin herramientas para la ruta activa no se muestra.
- [ ] **AC-3** Cada herramienta muestra: nombre, enlace, una línea de qué se hace allí, una consigna de uso para esa ruta, y tres datos de acceso: coste ("Gratis" / "Gratis con límite" / "De pago"), cuenta ("Sin cuenta" / "Cuenta opcional" / "Pide cuenta") y anuncios ("Sin anuncios" / "Con anuncios").
- [ ] **AC-4** Cada herramienta declara para qué rutas sirve (uno o varios de `a2b1`, `b1b2`, `b2c1`). Al cambiar de ruta con el selector, la sección se repinta con las herramientas de la nueva ruta, igual que el resto de Recursos.
- [ ] **AC-5** El catálogo es datos, no código de vista: vive en archivos de `src/data/` nuevos, junto a los `resources.ts` actuales, que no se editan. La forma de guardar los datos la decide `plan.md`.
- [ ] **AC-6** Ninguna herramienta del catálogo es de pago obligatorio. Las de "Gratis con límite" dicen cuál es el límite en su línea de descripción.
- [ ] **AC-7** Una comprobación automática (test o `npm run test:plan`) falla si una herramienta del catálogo: no usa `https:`, no tiene ruta válida, no tiene los tres datos de acceso, o su host no está en la lista de hosts permitidos de la feature.

### Enlaces externos

- [ ] **AC-8** Todo enlace externo de la feature se abre en pestaña nueva (`target="_blank"`) con `rel="noopener noreferrer"`.
- [ ] **AC-9** Todo enlace externo lleva un indicador visible de "sale de la app" (icono o texto) y su nombre accesible incluye el destino y "se abre en una pestaña nueva" (p. ej. "LyricsTraining, se abre en una pestaña nueva"). El icono es decorativo (`aria-hidden="true"`); la información no depende solo de él.
- [ ] **AC-10** El texto de enlace dice adónde lleva (el nombre del sitio o "Buscar «word» en Cambridge Dictionary"), nunca "aquí" ni "enlace" (WCAG 2.4.4).
- [ ] **AC-11** Nombres, descripciones y palabras escritas por el estudiante se pintan como texto (`textContent` o hijos de texto de `el()`), nunca con `html`/`innerHTML`.

### Buscar palabra

- [ ] **AC-12** La vista Recursos tiene un formulario "Buscar palabra" con: un campo de texto con etiqueta visible, un selector de destino (los diccionarios y herramientas de pronunciación del catálogo que admitan búsqueda directa) y un botón "Buscar". Enviar el formulario (botón o Enter) abre el destino con la palabra en una pestaña nueva.
- [ ] **AC-13** La palabra se limpia antes de construir el enlace: se quitan espacios al principio y al final, se colapsan los espacios internos y se limita a 60 caracteres. Se aceptan expresiones de varias palabras (*take off*, *look forward to*).
- [ ] **AC-14** La URL se construye solo a partir de una plantilla fija del catálogo para el destino elegido y la palabra codificada con `encodeURIComponent` (o la codificación que el destino documente). El estudiante no puede introducir ni alterar el host, el esquema ni la ruta; una palabra como `../x`, `https://evil.example`, `<script>` o `a&b=c` produce una búsqueda de ese texto literal en el destino elegido.
- [ ] **AC-15** Con el campo vacío (o solo espacios), el botón no abre nada y aparece, junto al campo y anunciado con `anunciar()`, el mensaje "Escribe una palabra para buscarla". El foco queda en el campo.
- [ ] **AC-16** La lógica que construye el enlace es una función pura con tests unitarios que cubren: palabra simple, expresión con espacios, acentos y apóstrofos (*café*, *don't*), caracteres reservados (`&`, `?`, `#`, `/`, `%`), texto con forma de URL, recorte a 60 caracteres y cada plantilla de destino del catálogo.
- [ ] **AC-17** El formulario se maneja entero con teclado (tabulación en orden visual, Enter envía) y cumple WCAG 2.1 AA (etiquetas asociadas, foco visible, contraste con tokens; constitución, reglas 9 y 10).

### Sin conexión

- [ ] **AC-18** Sin conexión (`navigator.onLine === false`), la vista Recursos se sigue pintando completa (catálogo incluido; viene con el bundle de la ruta) y muestra, encima de la sección de herramientas, un aviso: "Sin conexión: los enlaces se abrirán cuando vuelvas a tener internet."
- [ ] **AC-19** Sin conexión, al enviar "Buscar palabra" no se abre ninguna pestaña: se muestra y anuncia "Necesitas conexión para abrir el diccionario". La palabra escrita se conserva en el campo.
- [ ] **AC-20** El aviso de AC-18 aparece y desaparece al cambiar el estado de la conexión (eventos `online`/`offline`) sin recargar la vista.

### Alcance de datos

- [ ] **AC-21** La feature no cambia la forma ni las claves de lo ya guardado (constitución, regla 6). El último destino elegido en "Buscar palabra" (D-4) va en una clave nueva y opcional, y la vista funciona igual cuando falta.
- [ ] **AC-22** La feature no añade endpoints, llamadas al backend ni dependencias nuevas, y no envía a terceros nada más que lo que va en la URL que el estudiante abre (la palabra que escribió).
- [ ] **AC-23** `npm run check`, `npm run build`, `npm test` y `npm run test:plan` quedan en verde; las vistas que se toquen tienen su test de UI con Playwright como el resto de la app (alta de la herramienta en la vista, apertura con `rel`/`target` correctos, aviso sin conexión).

## Non-Goals

- **Copiar o mostrar contenido de terceros**: la app no reproduce letras de canciones, definiciones, ejemplos ni audios de diccionarios; no los incrusta (`iframe`, reproductores) ni los guarda. Solo enlaza.
- **Usar APIs de diccionarios o de letras** (Cambridge, Oxford, Merriam-Webster, Musixmatch…), ni scraping. Las APIs de Cambridge y Oxford existen pero son de licencia.
- **Un diccionario propio** o traducción dentro de la app. La IA de la app no se usa para definir palabras en esta feature.
- **Juegos de canciones propios** (huecos sobre letras) dentro de la app.
- **Comprobar si un sitio está caído** o validar enlaces en tiempo de ejecución.
- **Enlaces de afiliado**, patrocinios o seguimiento (parámetros `utm_*`, etc.).
- **Herramientas de pago obligatorio** en el catálogo.
- **La landing y la zona gratuita**: esta feature vive solo en la app (con sesión). Llevar herramientas a la parte pública sería otra feature.
- **Reescribir el texto de los grupos actuales** de `resources.ts`.
- **Integrar "buscar palabra" en otras vistas** (Vocabulario, Mis palabras, Reading, Listening) (D-2).
- **Registrar en el progreso** que se hizo una actividad externa (D-3).
- **Sincronizar** el destino recordado con el servidor (D-4).

## Decisiones del dueño (2026-12-08)

Cierran las preguntas abiertas OQ-1 a OQ-6 del primer borrador.

- **D-1 (OQ-1, sitios)**: entran ocho sitios en cuatro grupos:
  - Canciones: **LyricsTraining** (se acepta pese a anuncios y límite gratuito; la descripción lo dice, AC-6).
  - Diccionarios: **Cambridge Dictionary**, **Oxford Learner's Dictionaries**, **WordReference**.
  - Pronunciación: **YouGlish**, **Forvo**.
  - Escucha con transcripción: **BBC Learning English**, **TED / TED-Ed**.
  Los demás candidatos del anexo A quedan fuera.
- **D-2 (OQ-2)**: "Buscar palabra" vive **solo en Recursos** en esta feature. Integrarlo en Vocabulario, Reading o Listening sería otra feature.
- **D-3 (OQ-3)**: **no** se registra actividad en el progreso.
- **D-4 (OQ-4)**: se recuerda el **último destino elegido** en "Buscar palabra", en una clave local nueva y opcional, sin sincronizar (AC-21, AC-24).
- **D-5 (OQ-5)**: destino por defecto mientras no haya uno recordado: **Cambridge** en A2→B1 y B1→B2, **Oxford Learner's** en B2→C1. **WordReference** está siempre disponible y nunca es el destino por defecto (AC-25).
- **D-6 (OQ-6, sin respuesta; se aplica el valor por defecto)**: la consigna de uso de cada herramienta la redacta quien implementa y el dueño la revisa en un punto de control antes de publicar.

### Criterios añadidos por las decisiones

- [ ] **AC-24** Al abrir Recursos, el selector de "Buscar palabra" muestra el último destino elegido si está guardado y sigue en el catálogo para la ruta activa; si no, el de D-5. Una clave ausente, ilegible o con un destino desconocido se ignora sin error.
- [ ] **AC-25** WordReference nunca es el valor por defecto, en ninguna ruta.
- [ ] **AC-26** Las consignas de uso de las ocho herramientas están revisadas por el dueño y anotadas en `progress.md` antes de publicar (D-6).

## Dependencies

- **Vista y datos existentes**: `src/components/views/Resources.astro` (`#resOut`), `src/scripts/views/resources.ts` (`renderRes()`, `T().resources`), `src/data/{a2b1,b1b2,b2c1}/resources.ts` (no se editan), tipo `ResourceGroup` en `src/data/types.ts` (si se añade un campo nuevo a la ficha de ruta, debe ser opcional).
- **Utilidades**: `el()` y `anunciar()` de `src/scripts/dom.ts`; selector de ruta y repintado al cambiar de ruta (`specs/selector-de-ruta/`).
- **Rediseño**: `specs/rediseno-limpio/` define el grupo "Recursos" de la navegación y la piel de la vista; esta feature se pinta con sus tokens y componentes. Si el rediseño está a medio aplicar sobre `resources.ts` o `global.css`, se coordina en `specs/ORDEN.md`.
- **Enlaces externos actuales**: `account.ts`, `settings.ts` y `landing/entrada.ts` usan `rel="noopener"`; esta feature usa `rel="noopener noreferrer"` (AC-8) y no cambia esos archivos.
- **Service worker**: el catálogo viaja en el bundle de la ruta, que ya se precachea; no hace falta tocar `public/sw.js` salvo que `plan.md` decida otra cosa.
- **Seguridad**: AC-11 y AC-14 tocan input del usuario y construcción de URLs; requieren `/security-review` del diff antes de cerrar.
- **Observación fuera de alcance**: algunas descripciones de `RES` contienen `<i>…</i>`, pero `renderRes()` las pinta como texto, así que hoy se ven las etiquetas literales. No lo arregla esta feature (regla 7); se anota para el dueño.

## Anexo A: candidatos investigados (2026-12-08)

Fuente: lo que se pudo comprobar en la web el 2026-12-08 y conocimiento previo. Cambridge, Oxford y WordReference bloquean la descarga automática (403/418), así que sus plantillas de búsqueda y condiciones están **por verificar** a mano en un navegador antes de `plan.md`. Rutas: A = A2→B1, B = B1→B2, C = B2→C1.

| Sitio | URL | Qué se hace | Coste | Cuenta | Anuncios | Rutas | Búsqueda directa (plantilla) | Estado |
|---|---|---|---|---|---|---|---|---|
| **LyricsTraining** | https://lyricstraining.com/ | Escuchas el videoclip y completas los huecos de la letra. Modo Escribir (teclear) o Elegir (4 opciones); 4 niveles de dificultad. | Gratis con límite (la app LingoClip: 3 partidas/día gratis; web por verificar) | Cuenta opcional | Sí, muchos | A, B, C (Beginner→Expert) | No (enlace a la sección en inglés `https://lyricstraining.com/en`, verificada 2026-12-08) | Verificado en parte (modos y anuncios por reseñas de Common Sense Education y TeachersFirst; sección `/en` abre con canciones en inglés; límite gratuito de la web por verificar) |
| **Cambridge Dictionary** | https://dictionary.cambridge.org/ | Diccionario de estudiante: definición, ejemplos, audio UK/US, etiqueta CEFR por acepción; también inglés-español. | Gratis | Sin cuenta | Sí, moderados | A, B, C | `https://dictionary.cambridge.org/dictionary/english/{w}` (las expresiones usan guiones; probable `.../search/direct/?datasetsearch=english&q={w}`) | Por verificar |
| **Oxford Learner's Dictionaries** | https://www.oxfordlearnersdictionaries.com/ | Diccionario de estudiante: Oxford 3000/5000 con nivel CEFR, audio, ejemplos, colocaciones. | Gratis | Sin cuenta | Sí, moderados | B, C | `https://www.oxfordlearnersdictionaries.com/search/english/?q={w}` (el buscador usa el parámetro `q`) | Por verificar |
| **Merriam-Webster Learner's** | https://learnersdictionary.com/ | Diccionario de estudiante en inglés americano, definiciones sencillas. | Gratis | Sin cuenta | Sí | A, B | `https://learnersdictionary.com/definition/{w}` | Por verificar |
| **WordReference (EN-ES)** | https://www.wordreference.com/ | Traducción inglés-español con foros de dudas. | Gratis | Sin cuenta | Sí | A, B (C solo de apoyo) | `https://www.wordreference.com/es/translation.asp?tranword={w}` | Por verificar |
| **Linguee (EN-ES)** | https://www.linguee.es/ | Ejemplos de traducción en frases reales; útil para colocaciones. | Gratis | Sin cuenta | Pocos | B, C | `https://www.linguee.es/espanol-ingles/search?query={w}` | Por verificar |
| **YouGlish** | https://youglish.com/ | Busca la palabra en vídeos reales de YouTube y reproduce el fragmento donde se dice; filtro de acento (US, UK, AUS, CAN, IE, SCO, NZ). | Gratis (con donaciones) | Cuenta opcional | Por verificar | A, B, C | `https://youglish.com/pronounce/{w}/english` (acento: `/english/us`, `/english/uk`) | Plantilla verificada (re-comprobada 2026-12-08 con *take off* codificado: abre la página de pronunciación); anuncios por verificar |
| **Forvo** | https://forvo.com/ | Pronunciaciones grabadas por hablantes nativos, palabra a palabra. | Gratis (descargas de pago) | Cuenta para descargar | Sí | A, B | `https://forvo.com/word/{w}/#en` | Por verificar |
| **BBC Learning English** | https://www.bbc.co.uk/learningenglish/ | Audios y vídeos cortos con transcript (6 Minute English, The English We Speak), cursos por nivel. | Gratis | Sin cuenta | No (fuera de Reino Unido puede variar) | A, B, C | No | Por verificar (ya citado como texto en `RES`) |
| **ESL Lab (Randall's)** | https://www.esl-lab.com/ | Escuchas por nivel con preguntas y transcript. | Gratis | Sin cuenta | Sí | A, B | No | Por verificar |
| **TED / TED-Ed** | https://www.ted.com/ , https://ed.ted.com/ | Charlas con transcript interactivo y subtítulos en inglés. | Gratis | Sin cuenta | No | B, C | No | Portadas de ted.com y ed.ted.com verificadas (abren, 2026-12-08); coste/cuenta/anuncios por verificar |
| **Write & Improve** | https://writeandimprove.com/ | Corrección automática de textos con nivel CEFR (Cambridge). | Gratis | Pide cuenta | No | A, B, C | No | Por verificar (ya citado como texto en `RES`; no es de escucha ni de palabras, entra solo si el dueño lo quiere en OQ-1) |

`{w}` = palabra limpiada (AC-13) y codificada (AC-14).

### Lista corta recomendada (máx. 8). Aprobada tal cual por el dueño (D-1)

1. **LyricsTraining**: canciones con huecos para completar, cuatro niveles; lo que pidió el dueño. Ojo: anuncios y límite diario.
2. **Cambridge Dictionary**: diccionario por defecto en A2→B1 y B1→B2; nivel CEFR por acepción y opción bilingüe.
3. **Oxford Learner's Dictionaries**: diccionario por defecto en B2→C1; Oxford 3000/5000 y colocaciones.
4. **YouGlish**: pronunciación en vídeos reales, con filtro de acento; búsqueda directa verificada.
5. **WordReference**: puente inglés-español para atascos, sin ser el diccionario por defecto.
6. **Forvo**: pronunciación palabra a palabra por nativos; complemento de YouGlish para A2→B1.
7. **BBC Learning English**: escucha corta con transcript, ya recomendada en texto; ahora con enlace.
8. **TED / TED-Ed**: escucha larga con transcript para B1→B2 y B2→C1.
