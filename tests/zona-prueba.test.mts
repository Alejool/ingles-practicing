/**
 * Prueba rápida de la zona (src/scripts/landing/zona/prueba.ts): diez preguntas
 * del contenido gratuito de la ruta. zona-gratuita 1.5 (AC-12).
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { armarPrueba, corregir, porArea } from "../src/scripts/landing/zona/prueba.ts";
import type { FuenteGratis, Pregunta } from "../src/scripts/landing/zona/prueba.ts";
import { GRATIS } from "../src/scripts/landing/zona/gratis.ts";
import { cargar, mazosGratis, uoeGratis } from "../src/scripts/landing/zona/cargar.ts";
import type { TrackId } from "../src/data/types.ts";

/** Generador determinista (mulberry32). */
function semilla(s: number): () => number {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function fuente(ruta: TrackId): Promise<FuenteGratis> {
  const u = uoeGratis(ruta);
  return { unidad: await cargar(ruta, "gramatica"), mazos: mazosGratis(ruta), trans: u.trans, wform: u.wform };
}

for (const ruta of Object.keys(GRATIS) as TrackId[]) {
  test(`${ruta}: 10 preguntas, 4 de gramática, 3 de vocabulario y 3 de Use of English`, async () => {
    const ps = armarPrueba(await fuente(ruta), semilla(1));
    assert.equal(ps.length, 10);
    const n = (a: string) => ps.filter(p => p.area === a).length;
    assert.equal(n("Gramática"), 4);
    assert.equal(n("Vocabulario"), 3);
    assert.equal(n("Use of English"), 3);
  });

  test(`${ruta}: sin repetidas y todas del contenido gratuito`, async () => {
    const f = await fuente(ruta);
    for (let s = 1; s <= 20; s++) {
      const ps = armarPrueba(f, semilla(s));
      assert.equal(new Set(ps.map(p => p.id)).size, ps.length, "semilla " + s);
      assert.equal(new Set(ps.map(p => p.q)).size, ps.length, "mismo enunciado dos veces, semilla " + s);
      for (const p of ps) {
        if (p.area === "Gramática") assert.ok(f.unidad.dr.some(d => d.q === p.q));
        else if (p.area === "Vocabulario") assert.ok(f.mazos.some(m => m.cards.some(c => c[0] === p.q)));
        else assert.ok([...f.trans.map(t => t.a), ...f.wform.map(w => w.a)].some(a => a === (p as Extract<Pregunta, { tipo: "escrita" }>).a));
      }
    }
  });

  test(`${ruta}: distractores del mismo mazo, distintos de la correcta`, async () => {
    const f = await fuente(ruta);
    for (let s = 1; s <= 20; s++) {
      for (const p of armarPrueba(f, semilla(s))) {
        if (p.area !== "Vocabulario" || p.tipo !== "opciones") continue;
        const mazo = f.mazos.find(m => m.cards.some(c => c[0] === p.q && c[2] === p.o[p.a]))!;
        assert.ok(mazo, p.q);
        assert.equal(p.o.length, 4);
        assert.equal(new Set(p.o).size, 4);
        for (const o of p.o) assert.ok(mazo.cards.some(c => c[2] === o), o);
      }
    }
  });

  test(`${ruta}: determinista con la misma semilla, distinta con otra`, async () => {
    const f = await fuente(ruta);
    assert.deepEqual(armarPrueba(f, semilla(7)), armarPrueba(f, semilla(7)));
    assert.notDeepEqual(armarPrueba(f, semilla(7)).map(p => p.id), armarPrueba(f, semilla(8)).map(p => p.id));
  });
}

test("corregir: opciones por índice; escrita con norm y todas las variantes", () => {
  const op: Pregunta = { id: "g", area: "Gramática", tipo: "opciones", q: "x", o: ["a", "b"], a: 1, e: "" };
  assert.equal(corregir(op, 1), true);
  assert.equal(corregir(op, 0), false);
  const es: Pregunta = { id: "t", area: "Use of English", tipo: "escrita", q: "x", hueco: "___", a: ["wish I had studied", "far"], e: "" };
  assert.equal(corregir(es, "  Wish I’d studied "), false);
  assert.equal(corregir(es, "  WISH I had   studied. "), true);
  assert.equal(corregir(es, "Far"), true);
  assert.equal(corregir(es, ""), false);
});

test("porArea cuenta aciertos en el orden fijo de las áreas", () => {
  const ps = [
    { area: "Vocabulario" }, { area: "Gramática" }, { area: "Gramática" }, { area: "Use of English" },
  ] as Pregunta[];
  assert.deepEqual(porArea(ps, [true, false, true, true]), [
    { area: "Gramática", ok: 1, n: 2 },
    { area: "Vocabulario", ok: 1, n: 1 },
    { area: "Use of English", ok: 1, n: 1 },
  ]);
});
