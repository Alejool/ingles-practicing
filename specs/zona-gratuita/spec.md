# Zona gratuita

## Overview
Hoy la landing pública (`/bienvenida/`, `specs/landing-y-acceso/`) deja probar cuatro muestras sueltas: el diagnóstico de diez preguntas, ocho tarjetas, un audio y una transformación de Use of English. Es poco para decidir, y no explica cómo funciona la ruta ni qué ruta elegir.

El dueño pidió (2026-11-11): "en la página de inicio, sin iniciar sesión, que haya más opciones gratuitas, más guía, más pruebas y todo, sin IA".

Esta feature amplía la parte pública en dos direcciones, sin cuenta, sin IA y sin guardar nada:

1. **Más práctica gratuita**: una zona con actividades completas hechas con el contenido real de `src/data/`: una unidad de gramática con su regla, la trampa típica del hispanohablante y sus drills; varios mazos de tarjetas; una lectura con preguntas; los tres tipos de Use of English (transformaciones, cloze, formación de palabras); una prueba rápida; un writing con su rúbrica, modelo y autocorrección por lista; un speaking con su guía y cronómetro.
2. **Más guía**: un recorrido de "cómo funciona", un ayudante "¿qué ruta es para mí?" a partir del diagnóstico, la explicación del método (plan diario, repetición espaciada Leitner, cuaderno de errores), los exámenes que cubre cada ruta, preguntas frecuentes, y una comparación clara de lo que se tiene gratis y lo que se tiene con cuenta.

Se mantiene la regla de `landing-y-acceso`: sin cuenta se prueba y con cuenta se estudia. La zona gratuita es una **semana de muestra** por ruta, no un plan gratuito: no hay progreso, plan, seguimiento, tutor ni agente sin cuenta.

### Qué es gratis y qué es con cuenta (decidido por el dueño el 2026-11-11)
Lo gratuito es **la semana 1 de cada ruta**, más lo que ya viaja con la landing sin coste de descarga:

| Tipo | Gratis sin cuenta (por ruta) | Con cuenta |
|---|---|---|
| Diagnóstico | Las diez preguntas, con resultado por destreza (ya existe) y recomendación de ruta | El resultado pasa a la cuenta como punto de partida (ya existe, AC-6b de landing) |
| Gramática | La unidad de la semana 1 (`a1` en A2→B1, `g1` en B1→B2): regla, trampa y sus drills propios | Todas las unidades, con los drills extra (`drills2.ts`) y el dominio guardado |
| Tarjetas | Tres mazos completos: el de la semana 1 (`core1` / `b1`), Falsos amigos (`fa`) y Preposiciones (`prep`) | Todos los mazos, con repetición espaciada entre días y palabras propias |
| Lectura | El primer texto de la ruta (`READTEXT`, el de la semana 1) con sus preguntas | Las veinte lecturas y las lecturas generadas |
| Use of English | El primer bloque de la ruta (`uoe.ts`): todas sus transformaciones, su cloze y su formación de palabras | Los tres bloques y los simulacros |
| Prueba rápida | Diez preguntas mezcladas, solo de lo gratuito | Prueba sobre todo el contenido, con historial |
| Escucha | El primer audio, en tres pases (ya existe) | Los ocho audios |
| Writing | La tarea de la semana 1 (`WRITING[0]`) con plan, frases útiles, lista de comprobación, rúbrica y modelo; autocorrección sin IA | Todas las tareas, textos guardados, corrección con IA |
| Speaking | La parte 1 (`SPEAK[0]`) con qué se evalúa, consejos, lenguaje útil, preguntas y cronómetro | Todas las partes y práctica con el tutor |
| Plan, progreso, cuaderno de errores, simulacros, perfil, tutor IA, agente | No | Sí |

Motivo: la semana 1 es la puerta natural de cada ruta (lo primero que haría quien entra), da una muestra de cada destreza con la que se puede juzgar el método, y deja claro que el resto (23 semanas, 119 sesiones) es la razón de crear cuenta. Los tres mazos y el bloque de Use of English salen de archivos que la landing ya descarga (`decks.ts`, `uoe.ts`), así que no cuestan bytes; Falsos amigos y Preposiciones son los mazos más ligados al error del hispanohablante, que es la promesa de la landing.

## Usuarios
- **Visitante que duda**: quiere ver si el curso es serio antes de dar su correo.
- **Visitante que no sabe su nivel**: quiere saber qué ruta le toca.
- **Visitante con prisa**: quiere practicar diez minutos sin registrarse.
- **Dueño**: quiere que la parte pública convenza sin gastar en IA ni en servidor.

## User Stories
- Como visitante, quiero practicar una unidad de gramática entera con su regla y sus ejercicios, para ver si las explicaciones me sirven.
- Como visitante, quiero repasar varios mazos de tarjetas, no solo ocho palabras.
- Como visitante, quiero hacer una lectura, Use of English de los tres tipos y una prueba rápida, corregidos al momento.
- Como visitante, quiero escribir un texto y revisarlo yo mismo con una lista y un modelo, sabiendo que sin cuenta no hay corrección con IA.
- Como visitante, quiero preparar una respuesta de speaking con su guía y un cronómetro.
- Como visitante, quiero saber qué ruta es la mía a partir de mi diagnóstico.
- Como visitante, quiero entender cómo funciona el método y qué examen prepara cada ruta antes de entrar.
- Como visitante, quiero saber exactamente qué tengo gratis y qué gano al crear cuenta.

## Acceptance Criteria

### Estructura y navegación
- [ ] AC-1: La parte pública tiene tres páginas: inicio (`/bienvenida/`, la de hoy), zona gratuita (`/bienvenida/probar/`) y guía (`/bienvenida/como-funciona/`). Las tres comparten una cabecera con navegación (Inicio, Probar gratis, Cómo funciona) y un enlace para entrar; el ítem de la página actual lleva `aria-current="page"`.
- [ ] AC-2: Cada página tiene como máximo una acción con relleno (regla del rediseño, AC-2 de `rediseno-limpio`); el resto son secundarias o discretas. El inicio conserva su acción principal tal cual.
- [ ] AC-3: El inicio enlaza a la zona gratuita desde la sección "Prueba sin cuenta" y a la guía desde la explicación. Las cuatro muestras del inicio siguen funcionando igual (los tests de `landing-y-acceso` siguen en verde).
- [ ] AC-4: Cada actividad de la zona tiene una dirección propia (`/bienvenida/probar/#<actividad>`): se puede enlazar, el botón Atrás vuelve al catálogo y al abrirla el foco va a su título.
- [ ] AC-5: Desde la zona y la guía, "Entrar" lleva al formulario de entrada del inicio con el campo de correo enfocado. La zona y la guía no tienen formulario propio.

### Actividades (contenido real, sin IA)
- [ ] AC-6: Todo el contenido de la zona sale de `src/data/` sin copiarlo ni editarlo (principio 7): son los mismos objetos que usa la app. Test de identidad.
- [ ] AC-7: Lo gratuito por ruta es exactamente lo de la tabla "Qué es gratis": la unidad, el mazo y la lectura coinciden con la semana 1 de `weeks.ts` de esa ruta. Test.
- [ ] AC-8: **Gramática**: se ve la regla, la trampa típica y los drills de la unidad uno a uno, con corrección inmediata, la explicación de cada respuesta y un resultado final (aciertos de N).
- [ ] AC-9: **Tarjetas**: se elige uno de los tres mazos gratuitos y se repasa entero ("lo sé / no lo sé", traducción y ejemplo al girar), con un resumen al final (cuántas sabías y cuáles repasar).
- [ ] AC-10: **Lectura**: el texto completo (con `lang="en"`) y sus preguntas, corregidas al responder, con explicación.
- [ ] AC-11: **Use of English**: se elige transformaciones, cloze o formación de palabras. Las respuestas escritas se corrigen con la misma normalización que la app y aceptan todas las variantes de `a`; cada ítem muestra su explicación.
- [ ] AC-12: **Prueba rápida**: diez preguntas mezcladas de gramática, vocabulario y Use of English, todas del contenido gratuito de la ruta elegida, con corrección al instante y resultado por área al final. "Otra prueba" saca otra combinación.
- [ ] AC-13: **Writing**: se ve la tarea, el tiempo, el número de palabras, el plan y las frases útiles. El visitante escribe en un campo etiquetado; un contador dice cuántas palabras lleva y si está dentro del rango de la tarea. Después marca la lista de comprobación (`chk`), lee la rúbrica y puede ver el texto modelo. La página dice que sin cuenta no hay corrección con IA y que el texto no se guarda; un botón "Copiar mi texto" lo copia al portapapeles y confirma con un anuncio (OQ-2).
- [ ] AC-14: **Speaking**: se ve qué se evalúa, los consejos, el lenguaje útil y las preguntas de la parte 1. Un cronómetro con la duración de la parte se inicia, pausa y reinicia a mano; al acabar se anuncia. No se pide acceso al micrófono.
- [ ] AC-15: Las actividades que ya existen en el inicio (diagnóstico, escucha) también se abren desde la zona, con el mismo comportamiento.
- [ ] AC-16: Al terminar cada actividad se ofrece entrar (secundario), repetir y volver al catálogo, sin bloquear nada; el mensaje dice qué se gana con cuenta (como AC-6 de `landing-y-acceso`).
- [ ] AC-17: La zona deja elegir la ruta (las de `TRACK_META` que tengan contenido gratuito). Una ruta sin contenido gratuito definido no se ofrece. Test.

### Guía
- [ ] AC-18: **Cómo funciona**: un recorrido en pasos con texto real: diagnóstico → plan diario de 45 minutos (24 semanas, 120 sesiones, cinco días por semana) → repaso de tarjetas → cuaderno de errores → simulacros → seguimiento, tutor y agente (estos tres con cuenta).
- [ ] AC-19: **Método**: explica el plan diario (qué bloques tiene un día), la repetición espaciada Leitner con los intervalos reales de la app y el cuaderno de errores. Los intervalos que dice la página son los de `BOX_DAYS` en `src/scripts/progress.ts`. Test.
- [ ] AC-20: **Exámenes**: lista los exámenes que prepara cada ruta, con los datos de `src/data/exams.ts` y `TRACK_META` (sin copiar el texto a mano). Test.
- [ ] AC-21: **Preguntas frecuentes** con respuestas reales al menos sobre: si es gratis, qué se guarda sin cuenta, cómo se entra, si funciona sin conexión, qué ruta elegir, qué hace la IA y si hace falta para estudiar.
- [ ] AC-22: **Gratis o con cuenta**: una comparación en tabla accesible (encabezados de fila y columna) con lo de "Qué es gratis". Dice expresamente que la cuenta da el progreso guardado, el perfil, el tutor con IA y el agente, y que no hay planes de pago.
- [ ] AC-23: **¿Qué ruta es para mí?**: tras el diagnóstico (en el inicio o en la zona), el resultado recomienda una ruta con su motivo: quedarse, bajar o subir, según el porcentaje total y las bandas por destreza ya existentes. Sin diagnóstico hecho, el ayudante muestra para quién es cada ruta (`TRACK_META.who`) y ofrece hacerlo.

### Sin guardar, sin IA, sin servidor
- [ ] AC-24: Nada de lo hecho en la zona o en la guía se guarda en `localStorage`, IndexedDB, cookies ni en el servidor. La única escritura en `sessionStorage` sigue siendo el resultado del diagnóstico (`ruta-muestra-diag`, AC-6b de landing). Al recargar, todo empieza de cero. Test con foto del almacenamiento antes y después.
- [ ] AC-25: La zona y la guía no hacen **ninguna** petición a `/api/` ni a hosts externos de IA. Test sobre el recorrido completo.
- [ ] AC-26: Ningún archivo de la zona importa módulos que lean o escriban el estado de la app (amplía `tests/landing-aislada.test.mts` a las carpetas nuevas).

### Sin conexión y tamaño
- [ ] AC-27: Las tres páginas abren sin conexión una vez cargadas (están en el precache). Una actividad ya abierta con red vuelve a abrir sin red. Una actividad nunca abierta, sin red, dice en texto que necesita conexión la primera vez, con un botón para reintentar; no se rompe la página.
- [ ] AC-28: Presupuesto: lo que la parte pública instala de golpe en el esqueleto del service worker no pasa de 80 KB gzip (hoy ≈ 48 KB). El contenido nuevo de cada actividad se descarga solo al abrirla (carga perezosa por ruta y tipo) y ningún trozo pasa de 12 KB gzip. El build falla si se superan. Se mide y se anota.

### Accesibilidad y diseño
- [ ] AC-29: Cumple WCAG 2.1 AA: navegable con teclado, foco visible, foco al título al abrir actividad, anuncios con `anunciar()` (correcto, incorrecto, fin de cronómetro, resultado), etiquetas en campos, `lang="en"` en el contenido inglés, contraste ≥ 4,5:1 de texto y ≥ 3:1 de bordes de control, dianas de 44 px, sin scroll horizontal a 320 y 375 px, claro y oscuro, movimiento reducido respetado.
- [ ] AC-30: Sigue la maqueta aprobada (`docs/diseno/maqueta-rediseno.html`) y las fichas `--l-*` de `src/styles/global.css`. Las páginas nuevas y la cabecera con navegación se dibujan antes en `docs/diseno/maqueta-zona-gratuita.html` y el dueño las aprueba antes de maquetarlas. Sin colores fuera de las fichas (principio 10).
- [ ] AC-31: Cada actividad tiene sus estados completos: cargando, error de carga (con reintento), sin conexión, en curso, terminada.

## Non-Goals
- **IA de cualquier tipo** en la zona o la guía: ni corrección de writing, ni tutor, ni lecturas generadas, ni bienvenida redactada.
- **Funciones de cuenta**: guardar progreso o textos, repetición espaciada entre días, cuaderno de errores, palabras propias, plan, seguimiento, perfil, simulacros, historial de pruebas, "continuar donde lo dejé" tras entrar (salvo el diagnóstico, que ya pasa a la cuenta).
- **Endpoints nuevos** o cambios en el backend (Node o Laravel). La zona no llama al servidor.
- Cambiar o ampliar el contenido de `src/data/` (principio 7). Lo gratuito es una selección, no texto nuevo.
- El formulario de entrada (`src/scripts/landing/entrada.ts` y su marcado): es de `cuenta-y-perfil`.
- Grabar la voz en speaking o pedir el micrófono.
- Planes de pago, límites por tiempo, registro de visitantes, analítica, cookies, SEO más allá de título y descripción por página.
- Rehacer el inicio: solo gana la cabecera con navegación y dos enlaces.

## Open Questions
Todas cerradas por el dueño el 2026-11-11 (eligió los valores por defecto propuestos):
- [x] OQ-1: Gratis = **semana 1 de cada ruta** + tres mazos (semana 1, Falsos amigos, Preposiciones) + primer bloque de Use of English + prueba rápida. Tabla "Qué es gratis".
- [x] OQ-2: El borrador del writing vive **en memoria** y se pierde al recargar; hay un botón **"Copiar mi texto"**. AC-4 de `landing-y-acceso` no se enmienda.
- [x] OQ-3: Con sesión abierta, **la guía se puede leer** (su cabecera ofrece "Volver a la app"); el inicio y la zona redirigen a la app.
- [x] OQ-4: El contenido gratuito nuevo **se descarga solo al abrir** cada actividad y se guarda para uso sin conexión desde ese momento (AC-27, AC-28). No entra en el esqueleto.
- [x] OQ-5: El dueño **aprueba una maqueta antes** de maquetar: `docs/diseno/maqueta-zona-gratuita.html`. Hasta su visto bueno, las fases 3 y 4 de `tasks.md` siguen bloqueadas.

## Dependencies
- `specs/landing-y-acceso/` (fases 1–3 hechas): página, `comun.ts`, actividades de muestra, `diag-muestra.ts`, `relevo-diag.ts`, precache y `sw.js`. Esta feature respeta sus AC-4, AC-5, AC-6, AC-7 y AC-23 y sus decisiones K-10 y K-11.
- **`cuenta-y-perfil`** (otro agente, en curso): posee el formulario de entrada (`src/scripts/landing/entrada.ts`, `#entrada`, `#enviado` y los avisos de entrada en `bienvenida.astro`, `tests/ui/landing-entrada.spec.ts`). Esta feature no los toca. Necesita de ella: que `montarEntrada()` siga dando una forma de llevar el foco al formulario (hoy `irAlCorreo`), y el texto final de "cómo se entra" y "qué es el perfil" para la FAQ y la tabla de AC-22. `bienvenida.astro` lo edita primero `cuenta-y-perfil` (su fase 4, el formulario); los cambios de esta feature en ese archivo van después (ver `specs/ORDEN.md`). Con la entrada por contraseña de CYP, el texto "Entrar con tu correo" puede cambiar: la zona y la guía dicen solo "Entrar".
- `specs/rediseno-limpio/`: fichas, reglas de diseño y suite de interfaz (`npm run test:ui`).
- `specs/ruta-b2-c1/`: si la ruta C1 se publica, entra en la zona solo cuando tenga su selección gratuita definida (AC-17).
- Constitución: principios 6, 7, 8, 9 y 10.
