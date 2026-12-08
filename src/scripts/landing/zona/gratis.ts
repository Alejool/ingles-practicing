/**
 * Qué es gratis en la zona, por ruta (zona-gratuita Z-4, decidido 2026-11-11):
 * la semana 1 de la ruta, tres mazos y el primer bloque de Use of English.
 *
 * Solo ids e índices: el contenido sale de `src/data/` sin copiarlo. Un test
 * comprueba que la unidad y el primer mazo siguen siendo los de `WEEKS[0]`.
 */

import { TRACK_META } from "../../../data/tracks.ts";
import type { TrackMeta } from "../../../data/tracks.ts";
import type { TrackId } from "../../../data/types.ts";

export interface SeleccionGratis {
  /** Unidad de gramática de la semana 1 (id de GRAM). */
  unidad: string;
  /** El mazo de la semana 1, Falsos amigos y Preposiciones (ids de DECKS). */
  mazos: string[];
  /** Índices en READTEXT (solo hay uno), WRITING y SPEAK. */
  lectura: 0;
  writing: 0;
  speaking: 0;
}

export const GRATIS: Partial<Record<TrackId, SeleccionGratis>> = {
  a2b1: { unidad: "a1", mazos: ["core1", "fa", "prep"], lectura: 0, writing: 0, speaking: 0 },
  b1b2: { unidad: "g1", mazos: ["b1", "fa", "prep"], lectura: 0, writing: 0, speaking: 0 },
};

export function seleccionDe(ruta: string): SeleccionGratis {
  const g = Object.hasOwn(GRATIS, ruta) ? GRATIS[ruta as TrackId] : undefined;
  if (!g) throw new Error("La ruta " + ruta + " no tiene contenido gratuito.");
  return g;
}

/** Las rutas que se ofrecen en la zona: las de la lista con selección gratuita. */
export function rutasConZona(rutas: TrackMeta[] = TRACK_META): TrackMeta[] {
  return rutas.filter(t => Object.hasOwn(GRATIS, t.id));
}
