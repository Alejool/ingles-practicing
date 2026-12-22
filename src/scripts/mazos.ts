/**
 * Reglas de los mazos de vocabulario (rediseno-limpio fase 6). Módulo puro:
 * recibe números y fichas, no toca ni el DOM ni el progreso guardado.
 */

import type { DeckCat } from "../data/types";

/** Días que tarda en volver cada caja. */
export const BOX_DAYS = [0, 0, 1, 3, 7, 21];

/** Preguntas por tanda de repaso y palabras por tanda de nuevas. */
export const TANDA = 10;
export const NUEVAS = 5;

export const GRUPOS_MAZO = ["Base", "Para sonar natural", "Por tipo de palabra"] as const;

export function grupoDe(cat?: DeckCat): (typeof GRUPOS_MAZO)[number] {
  if (!cat || cat === "comunes") return "Base";
  return ["colocaciones", "phrasal", "formacion", "falsos"].includes(cat) ? "Para sonar natural" : "Por tipo de palabra";
}

/** `repasar`: estudiadas y vencidas. `nuevas`: nunca preguntadas. */
export interface Cuenta { total: number; repasar: number; nuevas: number }
export type Filtro = "todos" | "repasar" | "sin-empezar";
export type TipoTanda = "repaso" | "nuevas" | "libre";

export function filtrar<M extends Cuenta>(mazos: M[], f: Filtro): M[] {
  if (f === "repasar") return mazos.filter(m => m.repasar > 0);
  if (f === "sin-empezar") return mazos.filter(m => m.nuevas === m.total);
  return mazos;
}

/** Qué toca en un mazo: lo vencido antes que lo nuevo, y práctica libre si está al día. */
export function accionDe(m: Cuenta): { tipo: TipoTanda; texto: string } {
  if (m.repasar) return { tipo: "repaso", texto: "Repasar " + Math.min(TANDA, m.repasar) };
  if (m.nuevas) return { tipo: "nuevas", texto: m.nuevas === m.total ? "Empezar" : "Aprender " + Math.min(NUEVAS, m.nuevas) };
  return { tipo: "libre", texto: "Practicar" };
}

export interface Ficha { b: number; due: number; seen?: number }

/** Con pista no sube ni baja de caja, pero vuelve como tarde al día siguiente. */
export function calificada(r: Ficha | undefined, ok: boolean, conPista: boolean, ahora: number): Ficha {
  const b = r?.b ?? 1;
  const caja = !ok ? 1 : conPista ? b : Math.min(5, b + 1);
  const dias = ok && conPista ? Math.min(1, BOX_DAYS[caja]) : BOX_DAYS[caja];
  return { b: caja, due: ahora + dias * 86400000, seen: (r?.seen ?? 0) + 1 };
}
