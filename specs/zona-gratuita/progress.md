# Zona gratuita — Progreso

## 2026-11-19 — Sesión 1 (agente de implementación)

### 0.1 Línea base (antes de tocar nada)
| Comando | Resultado |
|---|---|
| `npm test` | 222 / 222 en verde |
| `npm run test:plan` | Plan correcto en las dos rutas |
| `npm run check` (dentro de `build`) | 0 errores, 0 avisos, 0 pistas |
| `npm run build` | OK. Esqueleto del SW: 18 archivos · 431 KB; contenido opcional: 10 archivos · 668 KB |
| `npm run test:ui` | 274 pasan, 2 saltadas (3 proyectos: escritorio, 375, 320) |

Esqueleto público medido con `gzip -c` sobre `dist/` (la página de la landing y lo que carga de forma estática):

| Archivo | gzip |
|---|---|
| `bienvenida/index.html` | 4,4 KB |
| `Base.*.css` (compartido con la app) | 9,5 KB |
| entrada de la landing (`bienvenida.astro_…js`) | 8,1 KB |
| `voice.*.js` + `preload-helper.*.js` | 4,4 KB |
| datos de la muestra (`uoe.*.js` ×2: diagnóstico, mazos, escucha y UoE por ruta) | 32,6 KB |
| **Total** | **≈ 59 KB** (el plan decía ≈ 48 KB; el CSS creció con `cuenta-y-perfil`) |

### 0.2 Estado de `cuenta-y-perfil`
- Fases 1–5 de CYP hechas (4.5 y 5.5 `[x]`); queda la 6 (restablecer por correo, opcional) y la 7.1 (decisión).
- `montarEntrada()` sigue devolviendo `{ irAlCorreo }` (`src/scripts/landing/entrada.ts:65`). La fase 5 de esta feature puede usarla tal cual.
- Cómo se entra (texto para la FAQ): tres modos en el formulario del inicio: **Entrar** (correo y contraseña, por defecto), **Crear cuenta** y **Enlace por correo**.
- Perfil (texto para la tabla de AC-22): **Mi perfil** guarda nombre, objetivo, fecha de examen, nivel meta, minutos al día y días por semana.
- Fase 5 de ZG (cabecera en `bienvenida.astro`) ya no está bloqueada por CYP fase 4.

### 0.4 / 0.5 Maqueta
- `docs/diseno/maqueta-zona-gratuita.html` existe; el dueño la **aprobó** (lo transmite el orquestador al lanzar esta sesión, 2026-11-19). Apuntado en `.agentflow/DECISIONS.md`.
- No hay capturas nuevas en `docs/diseno/capturas/` para esta maqueta (0.4 las pedía); no se generan en esta sesión.

### Fase 1 — Lógica pura
- Tests escritos primero y vistos en rojo (módulos inexistentes; `landing-aislada` sin subcarpetas): `tests/zona-gratis.test.mts`, `zona-prueba.test.mts`, `zona-palabras.test.mts`, `zona-ruta.test.mts`, `landing-aislada.test.mts` ampliado.
- Implementado: `src/scripts/landing/zona/{gratis,cargar,prueba,palabras,ruta-para-mi}.ts`; `muestra-datos.ts` expone `fuentesDe()` (añade `CLOZE` y `WFORM` del mismo `uoe.ts`, sin bytes nuevos).
- Decisiones de implementación:
  - `palabras.ts` reutiliza `rangeOf()` de `dom.ts` para leer el rango; cuenta palabras con al menos una letra (distinto de `words()`, que cuenta guiones sueltos).
  - La prueba rápida no repite una palabra que está en dos mazos gratuitos (`realise` está en Núcleo B1 y en Falsos amigos).
  - Un fallo del test de distractores lo destapó; se arregló el test (buscaba el mazo por la palabra) y se añadió la regla de no repetir enunciados.

### 1.12 Punto de control
| Comando | Resultado |
|---|---|
| `npm test` | 254 / 254 |
| `npm run test:plan` | OK |
| `npm run check` + `npm run build` | 0 errores; build OK (esqueleto 18 archivos · 432 KB) |
| `npm run test:ui` | No se volvió a correr aquí: la fase 1 no toca ninguna página ni lo que cargan (se corre en el punto 2.7). |

AC cubiertos por lógica: 6, 7, 12, 13 (contador), 17, 23 (regla), 26.
