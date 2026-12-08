/**
 * Contador de palabras del writing gratuito (src/scripts/landing/zona/palabras.ts).
 * zona-gratuita 1.7 (AC-13).
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { contarPalabras, estado, rango } from "../src/scripts/landing/zona/palabras.ts";
import { WRITING as W_A2B1 } from "../src/data/a2b1/writing.ts";
import { WRITING as W_B1B2 } from "../src/data/b1b2/writing.ts";

test("contarPalabras: vacío, espacios dobles, saltos, signos sueltos y contracciones", () => {
  assert.equal(contarPalabras(""), 0);
  assert.equal(contarPalabras("   \n\t "), 0);
  assert.equal(contarPalabras("Hi  Sam,\n\nhow are   you?"), 5);
  assert.equal(contarPalabras("I like it — a lot !"), 5);
  assert.equal(contarPalabras("I'd say it's fine"), 4);
  assert.equal(contarPalabras("2020 — 42 ..."), 0);
  assert.equal(contarPalabras("Café, niño"), 2);
});

test("rango: con guion, con raya y un solo número (±10 %)", () => {
  assert.deepEqual(rango("35–45"), { min: 35, max: 45 });
  assert.deepEqual(rango("140-190"), { min: 140, max: 190 });
  assert.deepEqual(rango("100"), { min: 90, max: 110 });
});

test("rango de cada WRITING[0] de cada ruta es válido", () => {
  for (const w of [W_A2B1[0], W_B1B2[0]]) {
    const r = rango(w.words);
    assert.ok(r.min > 0 && r.max >= r.min, w.words);
  }
  assert.deepEqual(rango(W_A2B1[0].words), { min: 35, max: 45 });
  assert.deepEqual(rango(W_B1B2[0].words), { min: 90, max: 110 });
});

test("estado en los bordes", () => {
  const r = { min: 90, max: 110 };
  assert.equal(estado(89, r), "corto");
  assert.equal(estado(90, r), "dentro");
  assert.equal(estado(110, r), "dentro");
  assert.equal(estado(111, r), "largo");
});
