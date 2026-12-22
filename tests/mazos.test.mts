import assert from "node:assert/strict";
import { test } from "node:test";

import { accionDe, calificada, filtrar, grupoDe, GRUPOS_MAZO } from "../src/scripts/mazos.ts";
import { TRACK } from "../src/data/b1b2/index.ts";
import { DECK_CATS } from "../src/data/types.ts";

const DIA = 86400000;
const AHORA = 1_700_000_000_000;

test("grupoDe: cada familia tiene grupo y sin familia va a Base", () => {
  for (const [cat] of DECK_CATS) assert.ok(GRUPOS_MAZO.includes(grupoDe(cat)), cat);
  assert.equal(grupoDe(undefined), "Base");
  assert.equal(grupoDe("phrasal"), "Para sonar natural");
  for (const d of TRACK.decks) assert.ok(GRUPOS_MAZO.includes(grupoDe(d.cat)));
});

test("accionDe: primero lo vencido, luego lo nuevo, y si no queda nada, practicar", () => {
  assert.deepEqual(accionDe({ total: 64, repasar: 21, nuevas: 30 }), { tipo: "repaso", texto: "Repasar 10" });
  assert.deepEqual(accionDe({ total: 64, repasar: 3, nuevas: 30 }), { tipo: "repaso", texto: "Repasar 3" });
  assert.deepEqual(accionDe({ total: 64, repasar: 0, nuevas: 64 }), { tipo: "nuevas", texto: "Empezar" });
  assert.deepEqual(accionDe({ total: 64, repasar: 0, nuevas: 2 }), { tipo: "nuevas", texto: "Aprender 2" });
  assert.deepEqual(accionDe({ total: 64, repasar: 0, nuevas: 0 }), { tipo: "libre", texto: "Practicar" });
});

test("filtrar: por repasar y sin empezar", () => {
  const m = [{ total: 5, repasar: 2, nuevas: 1 }, { total: 5, repasar: 0, nuevas: 5 }, { total: 5, repasar: 0, nuevas: 0 }];
  assert.deepEqual(filtrar(m, "todos"), m);
  assert.deepEqual(filtrar(m, "repasar"), [m[0]]);
  assert.deepEqual(filtrar(m, "sin-empezar"), [m[1]]);
  assert.deepEqual(filtrar([], "repasar"), []);
});

test("calificada: acertar sube, fallar vuelve a la 1", () => {
  assert.deepEqual(calificada({ b: 2, due: 0 }, true, false, AHORA), { b: 3, due: AHORA + 3 * DIA, seen: 1 });
  assert.deepEqual(calificada({ b: 5, due: 0, seen: 4 }, true, false, AHORA), { b: 5, due: AHORA + 21 * DIA, seen: 5 });
  assert.deepEqual(calificada({ b: 4, due: 0 }, false, false, AHORA), { b: 1, due: AHORA, seen: 1 });
});

test("calificada: con pista se queda en su caja y vuelve como tarde mañana", () => {
  assert.deepEqual(calificada({ b: 4, due: 0 }, true, true, AHORA), { b: 4, due: AHORA + DIA, seen: 1 });
  assert.deepEqual(calificada(undefined, true, true, AHORA), { b: 1, due: AHORA, seen: 1 });
});
