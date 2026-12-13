import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

import { GRUPOS, grupoDe, hashDe, migaDe, resolverRuta } from "../src/scripts/rutas.ts";

/**
 * Mapa de rutas y árbol del lateral (rediseno-limpio 4.1; spec "Navegación",
 * AC-N1, AC-N2, AC-N4). Puro: sin navegador.
 */

test("mapa de rutas: las viejas llevan a su sitio nuevo", () => {
  const casos: Array<[string, ReturnType<typeof resolverRuta>]> = [
    ["panel", { vista: "hoy" }],
    ["plan", { vista: "hoy" }],
    ["uoe", { vista: "gram", pestaña: "uoe" }],
    ["mine", { vista: "vocab", pestaña: "mias" }],
    ["tutor", { vista: "hoy", tutor: true }],
    ["hoy", { vista: "hoy" }],
    ["gram/uoe", { vista: "gram", pestaña: "uoe" }],
    ["vocab/mias", { vista: "vocab", pestaña: "mias" }],
    ["gram/unidades", { vista: "gram" }],
    ["vocab/tarjetas", { vista: "vocab" }],
    ["gram/nada", { vista: "gram" }],
    ["seguimiento", { vista: "seguimiento" }],
    ["perfil", { vista: "perfil" }],
    ["", { vista: "hoy" }],
    ["#", { vista: "hoy" }],
    ["desconocida", { vista: "hoy" }],
    ["writing/uoe", { vista: "writing" }],
  ];
  for (const [hash, esperado] of casos) {
    assert.deepEqual(resolverRuta(hash), esperado, hash);
    assert.deepEqual(resolverRuta("#" + hash), esperado, "#" + hash);
  }
});

test("las 13 rutas que no cambian se resuelven a sí mismas", () => {
  for (const id of ["examenes", "diag", "gram", "vocab", "writing", "input", "speak", "quiz", "mock", "errors", "res", "ajustes", "cuenta"]) {
    assert.deepEqual(resolverRuta(id), { vista: id }, id);
    assert.equal(hashDe({ vista: id }), id);
  }
});

test("auth=… no es una ruta: lo consume api.ts antes del enrutado", () => {
  assert.equal(resolverRuta("#auth=abc.def"), null);
  assert.equal(resolverRuta("auth=expired"), null);
});

test("hashDe escribe la ruta canónica (la pestaña, no el tutor)", () => {
  assert.equal(hashDe({ vista: "gram", pestaña: "uoe" }), "gram/uoe");
  assert.equal(hashDe({ vista: "vocab", pestaña: "mias" }), "vocab/mias");
  assert.equal(hashDe({ vista: "hoy", tutor: true }), "hoy");
  for (const h of ["panel", "plan", "uoe", "mine", "tutor"]) {
    const { tutor: _tutor, ...sinTutor } = resolverRuta(h)!;
    assert.deepEqual(resolverRuta(hashDe(sinTutor)), sinTutor, h);
  }
});

test("GRUPOS: los cinco grupos en orden, con sus ítems", () => {
  assert.deepEqual(GRUPOS.map((g) => [g.id, g.etiqueta]), [
    ["hoy", "Hoy"], ["destrezas", "Destrezas"], ["practica", "Práctica y exámenes"], ["progreso", "Mi progreso"], ["res", "Recursos"],
  ]);
  const items = (id: string) => GRUPOS.find((g) => g.id === id)!.items?.map((i) => [i.id, i.etiqueta]);
  assert.equal(items("hoy"), undefined, "Hoy es entrada directa");
  assert.equal(items("res"), undefined, "Recursos es entrada directa");
  assert.deepEqual(items("destrezas"), [
    ["gram", "Gramática"], ["vocab", "Vocabulario"], ["input", "Reading & Listening"], ["writing", "Writing"], ["speak", "Speaking"],
  ]);
  assert.deepEqual(items("practica"), [["diag", "Diagnóstico"], ["quiz", "Prueba rápida"], ["mock", "Simulacro"], ["examenes", "Qué examen"]]);
  assert.deepEqual(items("progreso"), [["seguimiento", "Mi seguimiento"], ["errors", "Errores"]]);
  for (const g of GRUPOS) {
    assert.match(g.icono, /^i-[a-z]+$/, g.id);
    g.items?.forEach((i) => assert.match(i.icono, /^i-[a-z]+$/, i.id));
  }
});

test("grupoDe: cada vista sabe en qué grupo vive", () => {
  const esperado: Record<string, string | null> = {
    hoy: "hoy", res: "res",
    gram: "destrezas", vocab: "destrezas", input: "destrezas", writing: "destrezas", speak: "destrezas",
    diag: "practica", quiz: "practica", mock: "practica", examenes: "practica",
    seguimiento: "progreso", errors: "progreso",
    ajustes: null, cuenta: null, perfil: null, nada: null,
  };
  for (const [vista, grupo] of Object.entries(esperado)) assert.equal(grupoDe(vista), grupo, vista);
});

test("cada vista del lateral tiene su <section id=\"v-…\"> (salvo seguimiento mientras no exista)", () => {
  const dir = new URL("../src/components/views/", import.meta.url);
  const marcado = [
    readFileSync(new URL("../src/pages/index.astro", import.meta.url), "utf8"),
    ...readdirSync(dir).map((f) => readFileSync(new URL(f, dir), "utf8")),
  ].join("\n");
  const secciones = new Set([...marcado.matchAll(/<section[^>]*\bclass="view[^"]*"[^>]*\bid="v-([a-z]+)"|<section[^>]*\bid="v-([a-z]+)"[^>]*\bclass="view/g)].map((m) => m[1] ?? m[2]));
  const vistas = GRUPOS.flatMap((g) => (g.items ? g.items.map((i) => i.id) : [g.id]));
  for (const v of vistas) if (v !== "seguimiento") assert.ok(secciones.has(v), `falta <section class="view" id="v-${v}">`);
  for (const v of ["ajustes", "cuenta", "perfil"]) assert.ok(secciones.has(v), v);
});

test("el pulso acepta en los dos servidores cada vista que el cliente anota", () => {
  const vistas = [...GRUPOS.flatMap((g) => (g.items ? g.items.map((i) => i.id) : [g.id])), "ajustes", "cuenta", "perfil"];
  const listas: Array<[string, RegExp]> = [
    ["../netlify/functions/pulse.mts", /const MODULOS = new Set\(\[([^\]]*)\]/],
    ["../backend/src/Pulse/Domain/Beat.php", /const MODULES = \[([^\]]*)\]/],
  ];
  for (const [archivo, re] of listas) {
    const bloque = readFileSync(new URL(archivo, import.meta.url), "utf8").match(re)![1];
    const aceptadas = new Set([...bloque.matchAll(/["']([a-z]+)["']/g)].map((m) => m[1]));
    assert.deepEqual(vistas.filter((v) => !aceptadas.has(v)), [], archivo);
  }
});

test("migaDe da el grupo y la vista, o solo la vista si es entrada directa o del menú de la cuenta", () => {
  assert.deepEqual(migaDe("vocab"), ["Destrezas", "Vocabulario"]);
  assert.deepEqual(migaDe("hoy"), ["Hoy"]);
  assert.deepEqual(migaDe("perfil"), ["Mi perfil"]);
  assert.deepEqual(migaDe("ajustes"), ["Ajustes"]);
  assert.deepEqual(migaDe("cuenta"), ["Cuenta"]);
});
