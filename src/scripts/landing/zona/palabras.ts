/**
 * Contador del writing gratuito (zona-gratuita AC-13): cuántas palabras lleva el
 * texto y si está dentro del rango de la tarea.
 */

import { rangeOf } from "../../dom.ts";

export interface Rango { min: number; max: number }
export type EstadoPalabras = "corto" | "dentro" | "largo";

/** Secuencias separadas por espacios con al menos una letra: los guiones y números sueltos no cuentan. */
export function contarPalabras(texto: string): number {
  return texto.split(/\s+/).filter(t => /\p{L}/u.test(t)).length;
}

/**
 * "90–110" (guion o raya) → {90, 110}. Un solo número ("100") → ±10 %: una
 * tolerancia orientativa, no una regla del examen; la pantalla la dice tal cual.
 */
export function rango(words: string): Rango {
  const [a, b] = rangeOf(words);
  return b === null ? { min: Math.round(a * 0.9), max: Math.round(a * 1.1) } : { min: a, max: b };
}

export function estado(n: number, r: Rango): EstadoPalabras {
  return n < r.min ? "corto" : n > r.max ? "largo" : "dentro";
}
