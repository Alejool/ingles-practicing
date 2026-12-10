/**
 * Fichas de src/styles/global.css contra specs/rediseno-limpio/spec.md
 * (tablas "Color (papeles)" y "Tabla de contraste") y los valores v4
 * (docs/diseno/direccion-v4.md, decisión del dueño 2026-12-08).
 * AC-7, AC-8, AC-25, AC-31, AC-51 a AC-54 y la paleta A/B (AC-56, decisión del dueño 2026-12-09).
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

// v4: el oscuro es el predeterminado (`:root`); el claro solo por elección (`[data-theme="light"]`).
const OSCURO = fichas(cuerpo(/^:root\s*\{/m));
const BLOQUE_CLARO = /:root\[data-theme="light"\]\s*\{/;
// Sin bloque claro los tests de valores fallan uno a uno (en vez de romper la carga del archivo).
const CLARO = { ...OSCURO, ...(BLOQUE_CLARO.test(CSS) ? fichas(cuerpo(BLOQUE_CLARO)) : {}) };
// Lectura cálida (AC-57, decisión del dueño 2026-12-09): tercer papel, por elección.
const BLOQUE_SEPIA = /:root\[data-theme="sepia"\]\s*\{/;
const SEPIA = { ...OSCURO, ...(BLOQUE_SEPIA.test(CSS) ? fichas(cuerpo(BLOQUE_SEPIA)) : {}) };
const TEMAS = { claro: CLARO, oscuro: OSCURO, sepia: SEPIA } as const;

/** Valor de la ficha siguiendo los alias `var(--…)` (v4 §2.2). */
function valor(t: Record<string, string>, nombre: string): string | undefined {
  let v: string | undefined = t[nombre];
  let m: RegExpExecArray | null;
  while (v && (m = /^var\((--[\w-]+)\)$/.exec(v))) v = t[m[1]];
  return v;
}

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

test("los colores de la tabla 'Color (papeles)' del spec, en claro, oscuro y sepia", () => {
  const tabla = filas("### Color (papeles)");
  assert.ok(tabla.length >= 28, `tabla de color incompleta: ${tabla.length} filas`);
  for (const [, celda, claro, oscuro, sepia] of tabla) {
    const nombres = fichaDe(celda);
    const vClaro = claro.split(" / ");
    const vOscuro = oscuro.split(" / ");
    const vSepia = sepia.split(" / ");
    nombres.forEach((n, i) => {
      assert.equal(normal(valor(TEMAS.claro, n) ?? "falta"), normal(vClaro[i]), `${n} en claro`);
      assert.equal(normal(valor(TEMAS.oscuro, n) ?? "falta"), normal(vOscuro[i]), `${n} en oscuro`);
      assert.equal(normal(valor(TEMAS.sepia, n) ?? "falta"), normal(vSepia[i]), `${n} en sepia`);
    });
  }
});

test("paleta v5 lila: relleno, acento y foco por tema, sin lima (AC-56, landing-y-acceso AC-33)", () => {
  // A «grafito + lila»: el lila de marca rellena, marca y enfoca, con texto casi negro violeta.
  for (const n of ["--fill", "--accent", "--focus"]) assert.equal(OSCURO[n], "#B9A4FF", `${n} en oscuro`);
  assert.equal(OSCURO["--on-fill"], "#16112B");
  // B «crema + lila»: un lila más oscuro para llegar a 4.5:1 con blanco y sobre crema.
  for (const n of ["--fill", "--accent", "--focus"]) assert.equal(CLARO[n], "#6A4FD8", `${n} en claro`);
  assert.equal(CLARO["--on-fill"], "#FFFFFF");
  // Lectura cálida: un lila aún más oscuro, para el papel sepia (AC-57).
  for (const n of ["--fill", "--accent", "--focus"]) assert.equal(SEPIA[n], "#5E44C4", `${n} en sepia`);
  assert.equal(SEPIA["--on-fill"], "#FFFFFF");
  assert.equal(SEPIA["--paper"], "#F4ECDD");
  assert.equal(SEPIA["--ink"], "#3B2F24");
  for (const t of Object.values(TEMAS)) assert.equal(t["--art-1"], "#B9A4FF");
  assert.doesNotMatch(CSS, /#D4F25C|#E1F785|#E6F7A0|#2C3313/i, "la lima ya no está");
});

test("oscuro por defecto: sin prefers-color-scheme ni bloque [data-theme=\"dark\"] en global.css (AC-51, AC-56)", () => {
  assert.ok(!/prefers-color-scheme/.test(CSS), "el sistema no decide el tema");
  assert.ok(!/data-theme="dark"/.test(CSS), "el oscuro es :root, no necesita bloque propio");
  assert.ok(!/data-theme="auto"/.test(CSS), "Automático se resuelve en script a un papel (AC-57, AC-59)");
  assert.equal(OSCURO["--paper"], "#18181B");
  assert.equal(CLARO["--paper"], "#F3F0E8");
});

test("barra del navegador y manifiesto con el fondo A #18181B (AC-56)", async () => {
  const base = await readFile(new URL("../src/layouts/Base.astro", import.meta.url), "utf8");
  assert.match(base, /<meta name="theme-color" content="#18181B"/);
  const manifiesto = JSON.parse(await readFile(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(manifiesto.theme_color, "#18181B");
  assert.equal(manifiesto.background_color, "#18181B");
});

test("marca Hito: manifiesto, iconos nuevos e id sin cambios (landing-y-acceso AC-33)", async () => {
  const manifiesto = JSON.parse(await readFile(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(manifiesto.short_name, "Hito");
  assert.match(manifiesto.name, /^Hito/);
  assert.doesNotMatch(JSON.stringify(manifiesto), /academia|clases|profesor/i);
  assert.equal(manifiesto.id, "/ruta-b1b2/", "el id no cambia: la PWA instalada sigue siendo la misma");
  for (const i of manifiesto.icons) {
    assert.match(i.src, /^\.\/icons\/hito-/);
    await readFile(new URL("../public/" + i.src.slice(2), import.meta.url));
  }
  const base = await readFile(new URL("../src/layouts/Base.astro", import.meta.url), "utf8");
  assert.match(base, /"icons\/hito\.svg"/);
  assert.match(base, /apple-mobile-web-app-title" content="Hito"/);
  await readFile(new URL("../public/icons/hito.svg", import.meta.url));
  for (const t of Object.values(TEMAS)) {
    assert.equal(t["--marca"], "#B9A4FF", "el cuadrado del logo es lila en todos los temas");
    assert.equal(t["--marca-tinta"], "#16112B");
  }
});

test("los campos usan --field (AC-56)", () => {
  assert.match(cuerpo(/^input\[type=text\],input\[type=password\],textarea,select\s*\{/m), /background:\s*var\(--field\)/);
});

test("radios v4: 16 / 10 / 6 / píldora y sin --r-xs", () => {
  assert.equal(OSCURO["--r-lg"], "16px");
  assert.equal(OSCURO["--r-md"], "10px");
  assert.equal(OSCURO["--r-sm"], "6px");
  assert.equal(OSCURO["--r-pill"], "999px");
  assert.ok(!/--r-xs\b/.test(CSS), "--r-xs no debe existir");
});

test("escala tipográfica v4 (v4 §5, AC-54)", () => {
  assert.deepEqual(
    ["--t-display", "--t-stat", "--t-h2", "--t-h3", "--t-body", "--t-small", "--t-micro"].map((n) => OSCURO[n]),
    ["650 40px/46px", "600 34px/38px", "600 22px/30px", "600 19px/28px", "400 17px/28px", "400 15px/24px", "500 13px/20px"],
  );
  const movil = fichas(cuerpo(/@media\s*\(max-width:\s*959px\)\s*\{\s*:root\s*\{/));
  assert.equal(movil["--t-display"], "650 30px/36px");
  assert.equal(movil["--t-stat"], "600 30px/34px");
});

test("sombras v4: --shadow en tarjetas y --shadow-dialog en el diálogo, por tema (v4 §3, AC-53)", () => {
  assert.equal(normal(OSCURO["--shadow"]), normal("0 1px 0 rgba(0,0,0,.5), 0 12px 28px -16px rgba(0,0,0,.9)"));
  assert.equal(normal(OSCURO["--shadow-dialog"]), normal("0 28px 56px -16px rgba(0,0,0,.85), 0 2px 8px rgba(0,0,0,.6)"));
  assert.equal(normal(CLARO["--shadow"]), normal("0 1px 2px rgba(20,21,18,.06), 0 10px 24px -14px rgba(20,21,18,.22)"));
  assert.equal(normal(CLARO["--shadow-dialog"]), normal("0 28px 56px -16px rgba(20,21,18,.30), 0 2px 8px rgba(20,21,18,.10)"));
  assert.match(cuerpo(/^\.card\s*\{/m), /box-shadow:\s*var\(--shadow\)/);
  assert.match(cuerpo(/^\.dlg\s*\{/m), /box-shadow:\s*var\(--shadow-dialog\)/);
});

test("movimiento: --d-fast 120, --d-base 160, --d-slow 200 y --d-exit 140 ms", () => {
  assert.equal(CLARO["--d-fast"], "120ms");
  assert.equal(CLARO["--d-base"], "160ms");
  assert.equal(CLARO["--d-slow"], "200ms");
  assert.equal(CLARO["--d-exit"], "140ms");
});

test("las 77 parejas de la tabla de contraste del spec pasan su mínimo en los tres papeles", () => {
  const tabla = filas("## Tabla de contraste (medida)");
  assert.equal(tabla.length, 77);
  for (const [texto, fondo, uso, min] of tabla) {
    const [a] = fichaDe(texto);
    const [b] = fichaDe(fondo);
    const minimo = Number.parseFloat(min);
    for (const [tema, t] of Object.entries(TEMAS)) {
      const va = valor(t, a);
      const vb = valor(t, b);
      assert.ok(va && vb, `${a} o ${b} no existe (${tema})`);
      const r = ratio(va, vb);
      assert.ok(r >= minimo, `${a} sobre ${b} (${uso}) en ${tema}: ${r.toFixed(2)} < ${minimo}`);
    }
  }
});

// ── 2.3: reglas globales (principio 10, AC-4, AC-12, AC-25, AC-31) ──

const FIN_FICHAS = (() => {
  // Los bloques de fichas van seguidos (claro y luego sepia): se corta tras el último que exista.
  const m = BLOQUE_SEPIA.exec(CSS) ?? BLOQUE_CLARO.exec(CSS) ?? /:root\[data-theme="dark"\]\s*\{/.exec(CSS)!;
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

test("todo `font:` con una ficha --t-* nombra también la familia (v4 §5, AC-54)", () => {
  const malos: string[] = [];
  for (const { ruta, texto } of [{ ruta: "/src/styles/global.css", texto: CSS }, ...MODULOS, ...PAGINAS]) {
    for (const m of texto.matchAll(/font\s*:\s*var\(--t-[\w-]+\)\s*([^;}"'`]*)/g)) {
      if (!/^var\(--f-body\)/.test(m[1].trim())) malos.push(`${ruta.split("/src/")[1]}: ${m[0].trim()}`);
    }
  }
  assert.deepEqual(malos, []);
});
