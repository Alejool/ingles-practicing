/**
 * Fichas de src/styles/global.css contra specs/rediseno-limpio/spec.md
 * (tablas "Color (papeles)" y "Tabla de contraste") y los valores v3 del plan.
 * AC-7, AC-8, AC-25, AC-26, AC-31.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";

import { ratio } from "./ui/util/contraste.ts";

const CSS = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
const SPEC = await readFile(new URL("../specs/rediseno-limpio/spec.md", import.meta.url), "utf8");

/** Cuerpo `{…}` del primer bloque que empieza donde casa `inicio` (llaves equilibradas). */
function cuerpo(inicio: RegExp): string {
  const m = inicio.exec(CSS);
  assert.ok(m, `no encuentro el bloque ${inicio} en global.css`);
  const abre = CSS.indexOf("{", m.index);
  let nivel = 0;
  for (let i = abre; i < CSS.length; i++) {
    if (CSS[i] === "{") nivel++;
    else if (CSS[i] === "}" && --nivel === 0) return CSS.slice(abre + 1, i);
  }
  throw new Error(`bloque sin cerrar: ${inicio}`);
}

function fichas(bloque: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, k, v] of bloque.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[k] = v.trim();
  return out;
}

const CLARO = fichas(cuerpo(/^:root\s*\{/m));
const OSCURO_SISTEMA = fichas(cuerpo(/:root:not\(\[data-theme="light"\]\)\s*\{/));
const OSCURO_ELEGIDO = fichas(cuerpo(/:root\[data-theme="dark"\]\s*\{/));
const TEMAS = { claro: CLARO, oscuro: { ...CLARO, ...OSCURO_ELEGIDO } } as const;

const normal = (v: string) => v.replace(/\s+/g, "").toLowerCase();

/** Filas `| … |` de la tabla que sigue al encabezado `titulo` del spec. */
function filas(titulo: string): string[][] {
  const desde = SPEC.indexOf(titulo);
  assert.ok(desde >= 0, `no encuentro "${titulo}" en el spec`);
  const out: string[][] = [];
  for (const linea of SPEC.slice(desde).split(/\r?\n/).slice(1)) {
    if (linea.startsWith("#")) break;
    if (!linea.startsWith("|") || !linea.includes("`--")) continue;
    out.push(linea.split("|").slice(1, -1).map((c) => c.trim()));
  }
  return out;
}

const fichaDe = (celda: string) => [...celda.matchAll(/`(--[\w-]+)`/g)].map((m) => m[1]);

test("los colores de la tabla 'Color (papeles)' del spec, en claro y oscuro", () => {
  const tabla = filas("### Color (papeles)");
  assert.ok(tabla.length >= 20, `tabla de color incompleta: ${tabla.length} filas`);
  for (const [, celda, claro, oscuro] of tabla) {
    const nombres = fichaDe(celda);
    const vClaro = claro.split(" / ");
    const vOscuro = oscuro.split(" / ");
    nombres.forEach((n, i) => {
      assert.equal(normal(TEMAS.claro[n] ?? "falta"), normal(vClaro[i]), `${n} en claro`);
      assert.equal(normal(TEMAS.oscuro[n] ?? "falta"), normal(vOscuro[i]), `${n} en oscuro`);
    });
  }
});

test("terracota: --fill #C2703F, --fill-hover #B3652F y --on-fill #000000 en los dos temas", () => {
  for (const [tema, t] of Object.entries(TEMAS)) {
    assert.equal(t["--fill"], "#C2703F", tema);
    assert.equal(t["--fill-hover"], "#B3652F", tema);
    assert.equal(t["--on-fill"], "#000000", tema);
  }
});

test("radios v3: 12 / 8 / 6 / píldora y sin --r-xs", () => {
  assert.equal(CLARO["--r-lg"], "12px");
  assert.equal(CLARO["--r-md"], "8px");
  assert.equal(CLARO["--r-sm"], "6px");
  assert.equal(CLARO["--r-pill"], "999px");
  assert.ok(!/--r-xs\b/.test(CSS), "--r-xs no debe existir");
});

test("cifra de tile --t-stat = 600 28px/32px", () => {
  assert.equal(CLARO["--t-stat"], "600 28px/32px");
});

test("movimiento: --d-fast 120, --d-base 160, --d-slow 200 y --d-exit 140 ms", () => {
  assert.equal(CLARO["--d-fast"], "120ms");
  assert.equal(CLARO["--d-base"], "160ms");
  assert.equal(CLARO["--d-slow"], "200ms");
  assert.equal(CLARO["--d-exit"], "140ms");
});

test("las 41 parejas de la tabla de contraste del spec pasan su mínimo en los dos temas", () => {
  const tabla = filas("## Tabla de contraste (medida)");
  assert.equal(tabla.length, 41);
  for (const [texto, fondo, uso, min] of tabla) {
    const [a] = fichaDe(texto);
    const [b] = fichaDe(fondo);
    const minimo = Number.parseFloat(min);
    for (const [tema, t] of Object.entries(TEMAS)) {
      assert.ok(t[a] && t[b], `${a} o ${b} no existe (${tema})`);
      const r = ratio(t[a], t[b]);
      assert.ok(r >= minimo, `${a} sobre ${b} (${uso}) en ${tema}: ${r.toFixed(2)} < ${minimo}`);
    }
  }
});

test("los dos bloques oscuros (sistema y elegido) son idénticos", () => {
  assert.deepEqual(OSCURO_SISTEMA, OSCURO_ELEGIDO);
});

// ── 2.3: reglas globales (principio 10, AC-4, AC-12, AC-25, AC-31) ──

const FIN_FICHAS = (() => {
  const m = /:root\[data-theme="dark"\]\s*\{/.exec(CSS)!;
  return CSS.indexOf("}", m.index) + 1;
})();
const CSS_SIN_FICHAS = CSS.slice(FIN_FICHAS);

async function archivos(dir: string): Promise<{ ruta: string; texto: string }[]> {
  const base = new URL(`../${dir}/`, import.meta.url);
  const out: { ruta: string; texto: string }[] = [];
  for (const e of await readdir(base, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || !/\.(ts|mts|astro|css)$/.test(e.name)) continue;
    const ruta = `${e.parentPath}/${e.name}`.replace(/\\/g, "/");
    out.push({ ruta, texto: await readFile(ruta, "utf8") });
  }
  return out;
}

const MODULOS = [
  ...(await archivos("src/components")),
  ...(await archivos("src/layouts")),
  ...(await archivos("src/scripts")),
];
const PAGINAS = await archivos("src/pages");
const HEX = /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\brgba?\(/gi;

test("ningún hex ni rgb() fuera de los bloques de fichas (global.css, components, layouts, scripts)", () => {
  assert.ok(MODULOS.length > 10, `solo ${MODULOS.length} archivos leídos`);
  const hallados: string[] = [];
  for (const m of CSS_SIN_FICHAS.matchAll(HEX)) hallados.push(`global.css: ${m[0]}`);
  for (const { ruta, texto } of MODULOS) {
    for (const linea of texto.split(/\r?\n/)) {
      // <meta name="theme-color"> no admite var(): es la única excepción (color del navegador).
      if (/name="theme-color"/.test(linea)) continue;
      for (const m of linea.matchAll(HEX)) hallados.push(`${ruta.split("/src/")[1]}: ${m[0]}`);
    }
  }
  assert.deepEqual(hallados, []);
});

test("sin Newsreader, Azeret, --f-display ni --f-mono", () => {
  const hallados: string[] = [];
  for (const { ruta, texto } of [{ ruta: "/src/styles/global.css", texto: CSS }, ...MODULOS, ...PAGINAS]) {
    for (const m of texto.matchAll(/Newsreader|Azeret|--f-display|--f-mono/g)) hallados.push(`${ruta.split("/src/")[1]}: ${m[0]}`);
  }
  assert.deepEqual(hallados, []);
});

test("sin fuentes de Google (fonts.googleapis / fonts.gstatic)", () => {
  const hallados = [{ ruta: "/src/styles/global.css", texto: CSS }, ...MODULOS, ...PAGINAS]
    .filter(({ texto }) => /fonts\.(googleapis|gstatic)/.test(texto))
    .map(({ ruta }) => ruta.split("/src/")[1]);
  assert.deepEqual(hallados, []);
});

test("cero alert( en src/scripts", () => {
  const hallados = MODULOS.filter(({ ruta, texto }) => ruta.includes("/src/scripts/") && /\balert\(/.test(texto)).map(({ ruta }) => ruta);
  assert.deepEqual(hallados, []);
});

test("todo border-radius de global.css es 0 o var(--r-*)", () => {
  const malos: string[] = [];
  for (const [, valor] of CSS_SIN_FICHAS.matchAll(/border-radius\s*:\s*([^;}]+)/g)) {
    const partes = valor.replace(/!important/, "").trim().split(/[\s/]+/);
    if (!partes.every((p) => p === "0" || /^var\(--r-(lg|md|sm|pill)\)$/.test(p))) malos.push(valor.trim());
  }
  assert.deepEqual(malos, []);
});

test("ninguna transition: all ni transición de width/height en global.css", () => {
  const malas = [...CSS_SIN_FICHAS.matchAll(/transition(?:-property)?\s*:[^;}]*/g)]
    .map((m) => m[0])
    .filter((t) => /\b(all|width|height)\b/.test(t));
  assert.deepEqual(malas, []);
});
