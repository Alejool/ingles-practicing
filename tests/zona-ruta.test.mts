/**
 * "¿Qué ruta es para mí?" (src/scripts/landing/zona/ruta-para-mi.ts): a partir
 * de la puntuación del diagnóstico. zona-gratuita 1.9 (AC-23).
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { recomendar } from "../src/scripts/landing/zona/ruta-para-mi.ts";
import { TRACK_META } from "../src/data/tracks.ts";
import type { Banda, Puntuacion } from "../src/scripts/diag-muestra.ts";

function p(pct: number, bandas: Banda[] = ["nivel"]): Puntuacion {
  return {
    respuestas: {}, aciertos: 0, total: 10, pct, semana: 1, dia: 1,
    porArea: bandas.map((banda, i) => ({ area: "A" + i, ok: 0, n: 1, banda })),
  };
}

const RUTAS = TRACK_META;

test("pct < 50 con ruta anterior → bajar", () => {
  assert.deepEqual(recomendar("b1b2", p(40, ["debajo"]), RUTAS), { ruta: "a2b1", motivo: "bajar" });
});

test("pct > 75 sin bandas por debajo con ruta siguiente → subir", () => {
  assert.deepEqual(recomendar("a2b1", p(80, ["encima", "nivel"]), RUTAS), { ruta: "b1b2", motivo: "subir" });
});

test("pct > 75 con una banda por debajo → quedarse", () => {
  assert.deepEqual(recomendar("a2b1", p(90, ["encima", "debajo"]), RUTAS), { ruta: "a2b1", motivo: "quedarse" });
});

test("extremos: primera ruta con pct bajo y última con pct alto → quedarse", () => {
  assert.deepEqual(recomendar("a2b1", p(10, ["debajo"]), RUTAS), { ruta: "a2b1", motivo: "quedarse" });
  assert.deepEqual(recomendar("b1b2", p(100, ["encima"]), RUTAS), { ruta: "b1b2", motivo: "quedarse" });
});

test("umbrales iguales a las bandas de puntuar(): 50 y 75 son quedarse", () => {
  assert.equal(recomendar("b1b2", p(50), RUTAS).motivo, "quedarse");
  assert.equal(recomendar("b1b2", p(49), RUTAS).motivo, "bajar");
  assert.equal(recomendar("a2b1", p(75), RUTAS).motivo, "quedarse");
  assert.equal(recomendar("a2b1", p(76), RUTAS).motivo, "subir");
});

test("una sola ruta → quedarse siempre", () => {
  const una = [RUTAS[1]];
  assert.equal(recomendar("b1b2", p(0), una).motivo, "quedarse");
  assert.equal(recomendar("b1b2", p(100, ["encima"]), una).motivo, "quedarse");
});
