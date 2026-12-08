import { test } from "node:test";
import assert from "node:assert/strict";

import { DESTINO_POR_DEFECTO, GRUPOS, HERRAMIENTAS } from "../src/data/herramientas.ts";
import type { RutaHerramienta } from "../src/data/herramientas.ts";

const IDS = ["cambridge", "oxford", "wordreference", "youglish", "forvo", "lyricstraining", "bbc", "ted"];
const RUTAS: RutaHerramienta[] = ["a2b1", "b1b2", "b2c1"];
// Un host nuevo entra solo si alguien lo añade aquí a propósito (plan P-6).
const HOSTS = new Set([
  "dictionary.cambridge.org", "www.oxfordlearnersdictionaries.com", "www.wordreference.com", "youglish.com",
  "forvo.com", "lyricstraining.com", "www.bbc.co.uk", "www.ted.com", "ed.ted.com",
]);

function httpsPermitida(url: string): void {
  const u = new URL(url);
  assert.equal(u.protocol, "https:", url);
  assert.ok(HOSTS.has(u.hostname), `host no permitido: ${u.hostname}`);
}

test("las ocho herramientas de D-1, sin repetir", () => {
  assert.deepEqual(HERRAMIENTAS.map((h) => h.id).sort(), [...IDS].sort());
});

test("portadas y plantillas https con host permitido; un único {w} por plantilla", () => {
  for (const h of HERRAMIENTAS) {
    httpsPermitida(h.url);
    if (h.busqueda) {
      assert.equal(h.busqueda.plantilla.split("{w}").length - 1, 1, h.id);
      httpsPermitida(h.busqueda.plantilla.replace("{w}", "x"));
    }
  }
});

test("rutas válidas y una consigna no vacía por ruta declarada", () => {
  for (const h of HERRAMIENTAS) {
    assert.ok(h.rutas.length > 0, h.id);
    for (const r of h.rutas) {
      assert.ok(RUTAS.includes(r), `${h.id}: ruta ${r}`);
      assert.ok(h.consigna[r]?.trim(), `${h.id}: sin consigna para ${r}`);
    }
    assert.ok(h.nombre.trim() && h.que.trim(), h.id);
  }
});

test("datos de acceso: nunca de pago, límite dicho si lo hay", () => {
  for (const h of HERRAMIENTAS) {
    assert.ok(["gratis", "gratis-con-limite"].includes(h.coste), h.id);
    assert.ok(["sin-cuenta", "opcional", "obligatoria"].includes(h.cuenta), h.id);
    assert.equal(typeof h.anuncios, "boolean", h.id);
    if (h.coste === "gratis-con-limite") assert.ok(h.limite?.trim(), `${h.id}: falta el límite`);
  }
});

test("los cuatro grupos tienen al menos una herramienta en cada ruta", () => {
  assert.deepEqual(GRUPOS.map((g) => g.id), ["canciones", "diccionarios", "pronunciacion", "escucha"]);
  for (const g of GRUPOS) {
    assert.ok(g.titulo.trim());
    for (const r of RUTAS) {
      assert.ok(HERRAMIENTAS.some((h) => h.grupo === g.id && h.rutas.includes(r)), `${g.id} vacío en ${r}`);
    }
  }
});

test("destino por defecto (D-5): con plantilla, en su ruta y nunca WordReference", () => {
  assert.deepEqual(DESTINO_POR_DEFECTO, { a2b1: "cambridge", b1b2: "cambridge", b2c1: "oxford" });
  for (const r of RUTAS) {
    const h = HERRAMIENTAS.find((x) => x.id === DESTINO_POR_DEFECTO[r]);
    assert.ok(h?.busqueda, r);
    assert.ok(h.rutas.includes(r), r);
    assert.notEqual(h.id, "wordreference");
  }
});
