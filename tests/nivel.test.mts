/**
 * Nivel recomendado tras las diez preguntas de la bienvenida (src/data/tracks.ts).
 * El alumno ve un nombre de nivel, nunca el código MCER.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { TRACK_META, nivelRecomendado } from "../src/data/tracks.ts";

test("los nombres de nivel no muestran códigos MCER", () => {
  TRACK_META.forEach(t => assert.doesNotMatch(t.name, /\b(A1|A2|B1|B2|C1|C2)\b|→/));
});

test("desde intermedio, menos del 30 % recomienda básico", () => {
  assert.equal(nivelRecomendado("b1b2", 29), "a2b1");
  assert.equal(nivelRecomendado("b1b2", 30), "b1b2");
});

test("desde básico, 90 % o más recomienda intermedio", () => {
  assert.equal(nivelRecomendado("a2b1", 90), "b1b2");
  assert.equal(nivelRecomendado("a2b1", 89), "a2b1");
});
