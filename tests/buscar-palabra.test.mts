import { test } from "node:test";
import assert from "node:assert/strict";

import {
  MAX_PALABRA, destinoInicial, destinosDeRuta, etiquetasAcceso, herramientasPorGrupo, limpiarPalabra, urlDeBusqueda,
} from "../src/scripts/buscar-palabra.ts";
import { GRUPOS, HERRAMIENTAS } from "../src/data/herramientas.ts";
import type { Herramienta } from "../src/data/herramientas.ts";

const CON_PLANTILLA = HERRAMIENTAS.filter((h) => h.busqueda);
const PALABRAS = [
  "take off", "café", "don't", "&", "?", "#", "/", "%", "../x", "https://evil.example", "<script>", "a&b=c",
];

/** Lo que la plantilla fija: esquema, host y la ruta hasta el hueco. */
function fijo(h: Herramienta): { origin: string; prefijo: string } {
  const p = h.busqueda!.plantilla;
  return { origin: new URL(p.replace("{w}", "x")).origin, prefijo: p.slice(0, p.indexOf("{w}")) };
}

test("limpiarPalabra: quita extremos y colapsa espacios y tabuladores internos", () => {
  assert.equal(limpiarPalabra("  take off  "), "take off");
  assert.equal(limpiarPalabra("look \t  forward\n\nto"), "look forward to");
  assert.equal(limpiarPalabra("café"), "café");
});

test("limpiarPalabra: solo espacios da vacío", () => {
  assert.equal(limpiarPalabra(""), "");
  assert.equal(limpiarPalabra(" \t\n "), "");
});

test("limpiarPalabra: corta a 60 puntos de código sin partir un emoji", () => {
  assert.equal(MAX_PALABRA, 60);
  assert.equal(limpiarPalabra("a".repeat(61)), "a".repeat(60));
  const conEmoji = limpiarPalabra("a".repeat(59) + "😀😀");
  assert.equal([...conEmoji].length, 60);
  assert.ok(conEmoji.endsWith("😀"));
  assert.equal(conEmoji.length, 61); // 59 + un par sustituto entero
});

test("urlDeBusqueda: cada plantilla, cada palabra difícil; host y ruta nunca cambian", () => {
  assert.ok(CON_PLANTILLA.length >= 4);
  for (const h of CON_PLANTILLA) {
    const { origin, prefijo } = fijo(h);
    for (const w of PALABRAS) {
      const url = urlDeBusqueda(h, w);
      assert.ok(url, `${h.id}: ${w}`);
      assert.equal(new URL(url).origin, origin, `${h.id}: ${w}`);
      assert.ok(url.startsWith(prefijo), `${h.id}: ${w} -> ${url}`);
      assert.equal(url, h.busqueda!.plantilla.replace("{w}", encodeURIComponent(w)), `${h.id}: ${w}`);
    }
  }
});

test("urlDeBusqueda: ejemplos concretos", () => {
  const youglish = HERRAMIENTAS.find((h) => h.id === "youglish")!;
  assert.equal(urlDeBusqueda(youglish, "  take   off "), "https://youglish.com/pronounce/take%20off/english");
  assert.equal(urlDeBusqueda(youglish, "../x"), "https://youglish.com/pronounce/..%2Fx/english");
  const oxford = HERRAMIENTAS.find((h) => h.id === "oxford")!;
  assert.equal(
    urlDeBusqueda(oxford, "a&b=c"),
    "https://www.oxfordlearnersdictionaries.com/search/english/?q=a%26b%3Dc",
  );
  assert.equal(new URL(urlDeBusqueda(oxford, "a&b=c")!).searchParams.get("q"), "a&b=c");
});

test("urlDeBusqueda: vacío o destino sin plantilla dan null", () => {
  const cambridge = HERRAMIENTAS.find((h) => h.id === "cambridge")!;
  assert.equal(urlDeBusqueda(cambridge, ""), null);
  assert.equal(urlDeBusqueda(cambridge, "   "), null);
  const bbc = HERRAMIENTAS.find((h) => h.id === "bbc")!;
  assert.equal(urlDeBusqueda(bbc, "take off"), null);
});

test("urlDeBusqueda: una plantilla que no es https o pierde su host da null", () => {
  const base = HERRAMIENTAS.find((h) => h.id === "cambridge")!;
  assert.equal(urlDeBusqueda({ ...base, busqueda: { plantilla: "http://dictionary.cambridge.org/?q={w}" } }, "x"), null);
  assert.equal(urlDeBusqueda({ ...base, busqueda: { plantilla: "https://{w}/" } }, "evil.example"), null);
});

test("destinosDeRuta: solo los que tienen plantilla y están en la ruta", () => {
  assert.deepEqual(destinosDeRuta("a2b1").map((h) => h.id), ["cambridge", "wordreference", "youglish", "forvo"]);
  assert.deepEqual(destinosDeRuta("b2c1").map((h) => h.id), ["cambridge", "oxford", "wordreference", "youglish"]);
  for (const r of ["a2b1", "b1b2", "b2c1"] as const) {
    for (const h of destinosDeRuta(r)) assert.ok(h.busqueda && h.rutas.includes(r), `${r}: ${h.id}`);
  }
});

test("destinoInicial: el guardado si vale para la ruta; si no, el de D-5", () => {
  assert.equal(destinoInicial("a2b1", "youglish"), "youglish");
  assert.equal(destinoInicial("b1b2", "wordreference"), "wordreference");
  assert.equal(destinoInicial("a2b1", "oxford"), "cambridge"); // Oxford no está en A2→B1
  assert.equal(destinoInicial("b2c1", "forvo"), "oxford"); // Forvo no está en B2→C1
  assert.equal(destinoInicial("b1b2", "bbc"), "cambridge"); // sin plantilla
  assert.equal(destinoInicial("b1b2", "inventado"), "cambridge");
  assert.equal(destinoInicial("b1b2", ""), "cambridge");
  assert.equal(destinoInicial("b2c1", null), "oxford");
});

test("herramientasPorGrupo: orden de GRUPOS y filtro por ruta", () => {
  const grupos = herramientasPorGrupo("a2b1");
  assert.deepEqual(grupos.map((g) => g.grupo), GRUPOS.map((g) => g.id));
  assert.equal(grupos[0].titulo, "Canciones: escucha y completa la letra");
  for (const g of grupos) for (const h of g.items) assert.ok(h.rutas.includes("a2b1") && h.grupo === g.grupo);
  assert.ok(!grupos.flatMap((g) => g.items).some((h) => h.id === "oxford" || h.id === "ted"));
});

test("herramientasPorGrupo: un grupo sin herramientas para la ruta no sale", () => {
  const solo = HERRAMIENTAS.filter((h) => h.id === "cambridge" || h.id === "bbc");
  assert.deepEqual(herramientasPorGrupo("a2b1", solo).map((g) => g.grupo), ["diccionarios", "escucha"]);
  assert.deepEqual(herramientasPorGrupo("a2b1", []), []);
});

test("etiquetasAcceso: los seis textos de AC-3", () => {
  const base = HERRAMIENTAS[0];
  assert.deepEqual(
    etiquetasAcceso({ ...base, coste: "gratis", cuenta: "sin-cuenta", anuncios: false }),
    ["Gratis", "Sin cuenta", "Sin anuncios"],
  );
  assert.deepEqual(
    etiquetasAcceso({ ...base, coste: "gratis-con-limite", cuenta: "opcional", anuncios: true }),
    ["Gratis con límite", "Cuenta opcional", "Con anuncios"],
  );
  assert.equal(etiquetasAcceso({ ...base, cuenta: "obligatoria" })[1], "Pide cuenta");
});

test("urlDeBusqueda: una palabra que es solo puntos no puede comerse la ruta de la plantilla", () => {
  const youglish = HERRAMIENTAS.find((h) => h.id === "youglish")!;
  for (const w of ["..", ".", "..."]) {
    const url = urlDeBusqueda(youglish, w);
    if (url) assert.ok(new URL(url).href.startsWith(fijo(youglish).prefijo), `${w} -> ${new URL(url).href}`);
  }
});
