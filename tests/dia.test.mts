import assert from "node:assert/strict";
import { test } from "node:test";

import { TRACK } from "../src/data/b1b2/index.ts";
import { buildDays } from "../src/data/schedule.ts";
import { diaActual, pasoActual, saltados, tramos } from "../src/scripts/dia.ts";

const hechos = (...ns: number[]) => (n: number) => ns.includes(n);
const rango = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test("diaActual: sin nada hecho es el día donde te dejó el diagnóstico", () => {
  assert.equal(diaActual(hechos(), 120, 41), 41);
  assert.equal(diaActual(hechos(), 120, undefined), 1);
  assert.equal(diaActual(hechos(), 120, 999), 120);
});

test("diaActual: el siguiente al último hecho, aunque haya un hueco atrás", () => {
  assert.equal(diaActual(hechos(1, 2, 3), 120, 1), 4);
  assert.equal(diaActual(hechos(...rango(1, 8), ...rango(10, 17)), 120, 3), 18);
  assert.equal(diaActual(hechos(41), 120, 41), 42);
});

test("diaActual: hecho el último, vuelve al primer hueco; todo hecho, el último", () => {
  assert.equal(diaActual(hechos(1, 2, 4, 5), 5, 5), 3);
  assert.equal(diaActual(hechos(...rango(1, 5)), 5, 5), 5);
});

test("saltados: huecos entre el primero y el último hecho, no los de antes de empezar", () => {
  assert.deepEqual(saltados(hechos(...rango(1, 8), ...rango(10, 17)), 120), [9]);
  assert.deepEqual(saltados(hechos(41, 42, 44), 120), [43]);
  assert.deepEqual(saltados(hechos(), 120), []);
});

test("pasoActual: primer pendiente en cualquier orden, o el elegido si sigue pendiente", () => {
  assert.equal(pasoActual([], 4), 0);
  assert.equal(pasoActual([false, true], 4), 0);
  assert.equal(pasoActual([true, false, true], 4), 1);
  assert.equal(pasoActual([true], 4, 3), 3);
  assert.equal(pasoActual([true], 4, 0), 1);
  assert.equal(pasoActual([true, true, true, true], 4), -1);
});

test("tramos: minutos reales del plan y estado por paso", () => {
  const dias = buildDays(TRACK.weeks, TRACK.decks, (id) => id);
  for (const d of dias) {
    const t = tramos(d.blocks, [], 0);
    assert.equal(t.length, d.blocks.length);
    assert.equal(t.reduce((n, x) => n + x.minutos, 0), 45, `día ${d.n}`);
  }
  const t = tramos(dias[0].blocks, [true], 1);
  assert.deepEqual(t.map((x) => x.estado), ["hecho", "ahora", ...dias[0].blocks.slice(2).map(() => "pendiente")]);
  assert.equal(t[0].texto, dias[0].blocks[0].min);
});

test("tramos: acepta guion corto y no se rompe con un texto ilegible", () => {
  const bloque = (min: string) => ({ min, name: "x", what: "y" });
  assert.deepEqual(tramos([bloque("0-8"), bloque("raro")], [], -1).map((x) => [x.minutos, x.texto]), [[8, "0-8"], [0, "raro"]]);
});
