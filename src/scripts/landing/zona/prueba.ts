/**
 * Prueba rápida de la zona (zona-gratuita Z-9, AC-12): diez preguntas mezcladas
 * del contenido gratuito de una ruta. Pura: el azar se inyecta para poder probarla.
 *
 * No reutiliza `views/quiz.ts` porque ese importa el estado de la app.
 */

import { norm } from "../../dom.ts";
import type { Deck, GrammarUnit, Transformation, WordForm } from "../../../data/types.ts";

export type Area = "Gramática" | "Vocabulario" | "Use of English";
export const AREAS: Area[] = ["Gramática", "Vocabulario", "Use of English"];

export interface FuenteGratis {
  unidad: GrammarUnit;
  mazos: Deck[];
  trans: Transformation[];
  wform: WordForm[];
}

interface Base { id: string; area: Area; e: string }

export type Pregunta =
  | (Base & { tipo: "opciones"; q: string; o: string[]; a: number })
  | (Base & {
    tipo: "escrita";
    /** Frase de partida (transformación) o frase con hueco (formación de palabras). */
    q: string;
    /** La frase con el hueco que hay que completar. */
    hueco: string;
    clave?: string;
    raiz?: string;
    /** Las respuestas aceptadas, el mismo array que el contenido. */
    a: string[];
  });

const REPARTO: Array<[Area, number]> = [["Gramática", 4], ["Vocabulario", 3], ["Use of English", 3]];

function barajar<T>(xs: T[], azar: () => number): T[] {
  const b = xs.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function gramatica(f: FuenteGratis): Pregunta[] {
  return f.unidad.dr.map((d, i) => ({ id: "g:" + f.unidad.id + ":" + i, area: "Gramática", tipo: "opciones", q: d.q, o: d.o, a: d.a, e: d.e }));
}

/** Una palabra que está en dos mazos gratuitos (p. ej. un falso amigo del núcleo) cuenta una vez. */
function vocabulario(f: FuenteGratis, azar: () => number): Array<() => Pregunta> {
  const vistas = new Set<string>();
  return f.mazos.flatMap(m => m.cards.map((c, i) => [c, i] as const)
    .filter(([c]) => !vistas.has(c[0]) && Boolean(vistas.add(c[0])))
    .map(([c, i]) => () => {
      const otras = [...new Set(m.cards.map(x => x[2]).filter(s => s !== c[2]))];
      const o = barajar([c[2], ...barajar(otras, azar).slice(0, 3)], azar);
      return { id: "v:" + m.id + ":" + i, area: "Vocabulario" as const, tipo: "opciones" as const, q: c[0], o, a: o.indexOf(c[2]), e: c[3] };
    }));
}

function useOfEnglish(f: FuenteGratis): Pregunta[] {
  return [
    ...f.trans.map((t): Pregunta => ({ id: "t:" + t.id, area: "Use of English", tipo: "escrita", q: t.s1, hueco: t.s2, clave: t.key, a: t.a, e: t.e })),
    ...f.wform.map((w): Pregunta => ({ id: "w:" + w.id, area: "Use of English", tipo: "escrita", q: w.s, hueco: w.s, raiz: w.root, a: w.a, e: w.e })),
  ];
}

/** 4 de gramática, 3 de vocabulario y 3 de Use of English, sin repetidas, en orden mezclado. */
export function armarPrueba(f: FuenteGratis, azar: () => number = Math.random): Pregunta[] {
  const elegidas: Pregunta[] = [];
  for (const [area, n] of REPARTO) {
    if (area === "Gramática") elegidas.push(...barajar(gramatica(f), azar).slice(0, n));
    else if (area === "Vocabulario") elegidas.push(...barajar(vocabulario(f, azar), azar).slice(0, n).map(hacer => hacer()));
    else elegidas.push(...barajar(useOfEnglish(f), azar).slice(0, n));
  }
  return barajar(elegidas, azar);
}

export function corregir(p: Pregunta, respuesta: number | string): boolean {
  if (p.tipo === "opciones") return respuesta === p.a;
  const v = norm(respuesta);
  return v !== "" && p.a.some(r => norm(r) === v);
}

export function porArea(ps: Pregunta[], aciertos: boolean[]): Array<{ area: Area; ok: number; n: number }> {
  return AREAS.map(area => {
    const idx = ps.map((p, i) => (p.area === area ? i : -1)).filter(i => i >= 0);
    return { area, ok: idx.filter(i => aciertos[i]).length, n: idx.length };
  }).filter(a => a.n > 0);
}
