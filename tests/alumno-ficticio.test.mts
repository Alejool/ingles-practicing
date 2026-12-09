/**
 * Fixture de interfaz (rediseno-limpio 1.6): alumno ficticio B1 → B2 generado,
 * sin datos reales. Comprueba que el JSON versionado es exactamente lo que da el
 * generador y que tiene la forma del estado de la app (`src/scripts/state.ts`).
 * Si falla por desfase: `node --experimental-strip-types tests/fixtures/alumno-ficticio.mts`.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { alumnoFicticio, HOY_FIXTURE, RUTA_JSON } from "./fixtures/alumno-ficticio.mts";
import { DEF, blankTrack } from "../src/scripts/state.ts";

const tipo = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);

test("el JSON versionado está al día con el generador", () => {
  assert.equal(readFileSync(RUTA_JSON, "utf8"), JSON.stringify(alumnoFicticio(), null, 2) + "\n");
});

test("el generador es determinista (no depende del reloj)", () => {
  assert.deepEqual(alumnoFicticio(), alumnoFicticio());
  assert.equal(HOY_FIXTURE, "2026-12-08T15:00:00.000Z");
});

test("tiene la forma de AppState: mismas claves que DEF y que blankTrack()", () => {
  const s = alumnoFicticio();
  assert.deepEqual(Object.keys(s).sort(), Object.keys(DEF).sort());
  const blank = blankTrack();
  for (const id of ["a2b1", "b1b2"] as const) {
    const t = s.tracks[id];
    assert.deepEqual(Object.keys(t).sort(), Object.keys(blank).sort(), id);
    for (const k of Object.keys(blank) as Array<keyof typeof blank>) {
      if (k === "current") continue;
      assert.equal(tipo(t[k]), tipo(blank[k]), `${id}.${k}`);
    }
  }
  assert.deepEqual(s.tracks.a2b1, blank);
});

test("cada registro de la ruta activa tiene los campos que la app lee", () => {
  const t = alumnoFicticio().tracks.b1b2;
  for (const w of t.mine) for (const k of ["id", "en", "es", "ex", "box", "due", "fails", "seen", "added"]) assert.ok(k in w, `mine.${k}`);
  for (const q of t.quiz.history) for (const k of ["at", "right", "total", "secs", "areas"]) assert.ok(k in q, `quiz.${k}`);
  for (const m of t.mock.history) for (const k of ["d", "s", "cs", "m", "t"]) assert.ok(k in m, `mock.${k}`);
  // best va en porcentaje, como lo guardan mock.ts y quiz.ts.
  assert.equal(t.mock.best, Math.max(...t.mock.history.map((m) => Math.round((m.s / m.t) * 100))));
  assert.equal(t.quiz.best, Math.max(...t.quiz.history.map((q) => Math.round((q.right / q.total) * 100))));
  for (const [k, c] of Object.entries(t.srs)) {
    assert.match(k, /^[\w-]+:\d+$/);
    assert.ok(c.b >= 1 && c.b <= 5, k);
  }
});

test("sin datos reales ni secretos", () => {
  const s = alumnoFicticio();
  assert.deepEqual(s.ai, {});
  assert.equal(s.theme, null);
  assert.doesNotMatch(JSON.stringify(s), /@|https?:/);
});
