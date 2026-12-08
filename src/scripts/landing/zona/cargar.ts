/**
 * El contenido gratuito de cada actividad, ya seleccionado (zona-gratuita Z-6).
 *
 * Gramática, lectura, writing y speaking se descargan solo al abrir la
 * actividad: cada `import()` está escrito literal para que Vite haga un trozo
 * por archivo, el mismo que usa la app (no una copia). Mazos y Use of English
 * vienen de los archivos que la landing ya trae (`muestra-datos.ts`).
 */

import type { Deck, GrammarUnit, ReadingText, RubricCriterion, SpeakingPart, TrackId, WritingTask } from "../../../data/types.ts";
import type { Fuentes } from "../muestra-datos.ts";
import { fuentesDe } from "../muestra-datos.ts";
import { seleccionDe } from "./gratis.ts";

export type TipoPerezoso = "gramatica" | "lectura" | "writing" | "speaking";

export interface WritingGratis {
  tarea: WritingTask;
  rubrica: RubricCriterion[];
}

interface Piezas {
  gramatica: GrammarUnit;
  lectura: ReadingText;
  writing: WritingGratis;
  speaking: SpeakingPart;
}

type Modulos = {
  grammar: () => Promise<{ GRAM: GrammarUnit[] }>;
  reading: () => Promise<{ READTEXT: ReadingText }>;
  writing: () => Promise<{ WRITING: WritingTask[]; RUBRIC: RubricCriterion[] }>;
  speaking: () => Promise<{ SPEAK: SpeakingPart[] }>;
};

const MODULOS: Record<TrackId, Modulos> = {
  a2b1: {
    grammar: () => import("../../../data/a2b1/grammar.ts"),
    reading: () => import("../../../data/a2b1/reading.ts"),
    writing: () => import("../../../data/a2b1/writing.ts"),
    speaking: () => import("../../../data/a2b1/speaking.ts"),
  },
  b1b2: {
    grammar: () => import("../../../data/b1b2/grammar.ts"),
    reading: () => import("../../../data/b1b2/reading.ts"),
    writing: () => import("../../../data/b1b2/writing.ts"),
    speaking: () => import("../../../data/b1b2/speaking.ts"),
  },
};

/** Descarga (o toma de la caché del navegador) la pieza gratuita de esa ruta y ese tipo. */
export async function cargar<T extends TipoPerezoso>(ruta: TrackId, tipo: T): Promise<Piezas[T]> {
  const g = seleccionDe(ruta);
  const m = MODULOS[ruta];
  let pieza: Piezas[TipoPerezoso];
  if (tipo === "gramatica") {
    const unidad = (await m.grammar()).GRAM.find(u => u.id === g.unidad);
    if (!unidad) throw new Error("La unidad " + g.unidad + " no está en la gramática de la ruta " + ruta);
    pieza = unidad;
  } else if (tipo === "lectura") {
    pieza = (await m.reading()).READTEXT;
  } else if (tipo === "writing") {
    const w = await m.writing();
    pieza = { tarea: w.WRITING[g.writing], rubrica: w.RUBRIC };
  } else {
    pieza = (await m.speaking()).SPEAK[g.speaking];
  }
  return pieza as Piezas[T];
}

/** Los tres mazos gratuitos, en el orden de la selección. */
export function mazosGratis(ruta: TrackId): Deck[] {
  const g = seleccionDe(ruta);
  const decks = fuentesDe(ruta).decks;
  return g.mazos.map(id => {
    const d = decks.find(x => x.id === id);
    if (!d) throw new Error("El mazo " + id + " no está en la ruta " + ruta);
    return d;
  });
}

/** El primer bloque de Use of English: todas sus transformaciones, su cloze y su formación de palabras. */
export function uoeGratis(ruta: TrackId): Pick<Fuentes, "trans" | "cloze" | "wform"> {
  seleccionDe(ruta);
  const f = fuentesDe(ruta);
  return { trans: f.trans, cloze: f.cloze, wform: f.wform };
}
