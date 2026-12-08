/**
 * "¿Qué ruta es para mí?" (zona-gratuita Z-12, AC-23): a partir del diagnóstico
 * de una ruta, quedarse, bajar a la anterior o subir a la siguiente. Los umbrales
 * son los de las bandas de `puntuar()` (50 y 75), no números nuevos.
 */

import type { Puntuacion } from "../../diag-muestra.ts";
import type { TrackMeta } from "../../../data/tracks.ts";
import type { TrackId } from "../../../data/types.ts";

export type Motivo = "quedarse" | "bajar" | "subir";

export interface Recomendacion {
  ruta: TrackId;
  motivo: Motivo;
}

export function recomendar(ruta: TrackId, p: Puntuacion, rutas: TrackMeta[]): Recomendacion {
  const i = rutas.findIndex(t => t.id === ruta);
  const anterior = i > 0 ? rutas[i - 1] : undefined;
  const siguiente = i >= 0 && i < rutas.length - 1 ? rutas[i + 1] : undefined;
  if (p.pct < 50 && anterior) return { ruta: anterior.id, motivo: "bajar" };
  if (p.pct > 75 && !p.porArea.some(a => a.banda === "debajo") && siguiente) return { ruta: siguiente.id, motivo: "subir" };
  return { ruta, motivo: "quedarse" };
}
