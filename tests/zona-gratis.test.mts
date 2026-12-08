/**
 * Selección gratuita de la zona (src/scripts/landing/zona/gratis.ts y cargar.ts):
 * la semana 1 de cada ruta, tres mazos y el primer bloque de Use of English,
 * con los mismos objetos que usa la app. zona-gratuita 1.1 y 1.3 (AC-6, AC-7, AC-17).
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { GRATIS, rutasConZona } from "../src/scripts/landing/zona/gratis.ts";
import { cargar, mazosGratis, uoeGratis } from "../src/scripts/landing/zona/cargar.ts";
import { TRACK_META } from "../src/data/tracks.ts";
import type { TrackMeta } from "../src/data/tracks.ts";
import type { TrackId } from "../src/data/types.ts";

async function datos(id: string) {
  const [weeks, decks, grammar, reading, writing, speaking, uoe] = await Promise.all(
    ["weeks", "decks", "grammar", "reading", "writing", "speaking", "uoe"].map(f => import(`../src/data/${id}/${f}.ts`)));
  return {
    WEEKS: weeks.WEEKS, DECKS: decks.DECKS, GRAM: grammar.GRAM, READTEXT: reading.READTEXT,
    WRITING: writing.WRITING, RUBRIC: writing.RUBRIC, SPEAK: speaking.SPEAK,
    TRANS: uoe.TRANS, CLOZE: uoe.CLOZE, WFORM: uoe.WFORM,
  };
}

for (const { id } of rutasConZona()) {
  test(`${id}: la unidad y el primer mazo son los de la semana 1`, async () => {
    const d = await datos(id);
    const g = GRATIS[id]!;
    assert.equal(g.unidad, d.WEEKS[0].unit);
    assert.equal(g.mazos[0], d.WEEKS[0].deck);
    assert.deepEqual(g.mazos.slice(1), ["fa", "prep"]);
  });

  test(`${id}: los tres mazos, la unidad, la lectura, el writing y el speaking existen`, async () => {
    const d = await datos(id);
    const g = GRATIS[id]!;
    for (const m of g.mazos) assert.ok(d.DECKS.some((x: { id: string }) => x.id === m), "mazo " + m);
    assert.ok(d.GRAM.some((u: { id: string }) => u.id === g.unidad));
    assert.ok(d.READTEXT.qs.length > 0);
    assert.ok(d.WRITING[g.writing].chk.length > 0);
    assert.ok(d.SPEAK[g.speaking].prompts.length > 0);
  });

  test(`${id}: cargar() devuelve los mismos objetos que src/data`, async () => {
    const d = await datos(id);
    const g = GRATIS[id]!;
    assert.equal(await cargar(id, "gramatica"), d.GRAM.find((u: { id: string }) => u.id === g.unidad));
    assert.equal(await cargar(id, "lectura"), d.READTEXT);
    const w = await cargar(id, "writing");
    assert.equal(w.tarea, d.WRITING[0]);
    assert.equal(w.rubrica, d.RUBRIC);
    assert.equal(await cargar(id, "speaking"), d.SPEAK[0]);
  });

  test(`${id}: mazos y Use of English gratuitos son los objetos de decks.ts y uoe.ts`, async () => {
    const d = await datos(id);
    const mazos = mazosGratis(id);
    assert.deepEqual(mazos.map(m => m.id), GRATIS[id]!.mazos);
    mazos.forEach(m => assert.equal(m, d.DECKS.find((x: { id: string }) => x.id === m.id)));
    const u = uoeGratis(id);
    assert.equal(u.trans, d.TRANS);
    assert.equal(u.cloze, d.CLOZE);
    assert.equal(u.wform, d.WFORM);
  });
}

test("hoy las dos rutas publicadas tienen zona", () => {
  assert.deepEqual(rutasConZona().map(t => t.id), TRACK_META.map(t => t.id));
});

test("una ruta sin selección gratuita no se ofrece", () => {
  const conOtra = [...TRACK_META, { id: "b2c1", name: "B2 → C1", who: "x", exam: "y" } as unknown as TrackMeta];
  assert.deepEqual(rutasConZona(conOtra).map(t => t.id), ["a2b1", "b1b2"]);
});

test("ruta desconocida o heredada del prototipo: error explícito", async () => {
  for (const r of ["zz99", "constructor", "__proto__"]) {
    await assert.rejects(() => cargar(r as TrackId, "gramatica"), new RegExp("ruta"));
    assert.throws(() => mazosGratis(r as TrackId), /ruta/);
  }
});
