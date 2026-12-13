/**
 * Reglas del día de estudio (rediseno-limpio fase 5). Módulo puro: recibe lo
 * hecho y no toca ni el DOM ni el progreso guardado.
 */

import type { DayBlock } from "../data/types";

type Hecho = (n: number) => boolean;

const limites = (hecho: Hecho, total: number): [number, number] => {
  let primero = 0;
  let ultimo = 0;
  for (let n = 1; n <= total; n++) if (hecho(n)) { primero ||= n; ultimo = n; }
  return [primero, ultimo];
};

/**
 * El día que te toca: el siguiente al último hecho. Un día saltado no te deja
 * clavado en él (sale en `saltados`). Sin ninguno hecho es `abierto`, que es
 * donde te dejó el diagnóstico.
 * shortcut: quien aún no ha terminado ningún día y hojea otro pasa a tener ese
 * como actual; para distinguirlo habría que guardar el día de inicio aparte.
 */
export function diaActual(hecho: Hecho, total: number, abierto?: number): number {
  const [, ultimo] = limites(hecho, total);
  if (!ultimo) return Math.min(total, Math.max(1, abierto || 1));
  if (ultimo < total) return ultimo + 1;
  for (let n = 1; n <= total; n++) if (!hecho(n)) return n;
  return total;
}

/** Días sin hacer entre el primero y el último hecho. */
export function saltados(hecho: Hecho, total: number): number[] {
  const [primero, ultimo] = limites(hecho, total);
  const r: number[] = [];
  for (let n = primero + 1; n < ultimo; n++) if (!hecho(n)) r.push(n);
  return r;
}

/** Índice del paso en curso: el elegido si sigue pendiente, o el primero sin hacer; -1 si no queda ninguno. */
export function pasoActual(pasos: boolean[], total: number, elegido?: number | null): number {
  if (elegido != null && elegido < total && !pasos[elegido]) return elegido;
  for (let i = 0; i < total; i++) if (!pasos[i]) return i;
  return -1;
}

export interface Tramo { nombre: string; texto: string; minutos: number; estado: "hecho" | "ahora" | "pendiente" }

/** Los bloques del día con su duración y su estado, para la línea de los 45 minutos. */
export function tramos(bloques: DayBlock[], pasos: boolean[], ahora: number): Tramo[] {
  return bloques.map((b, i) => {
    const m = b.min.match(/(\d+)\D+(\d+)/);
    return {
      nombre: b.name, texto: b.min, minutos: m ? Number(m[2]) - Number(m[1]) : 0,
      estado: pasos[i] ? "hecho" : i === ahora ? "ahora" : "pendiente",
    };
  });
}
