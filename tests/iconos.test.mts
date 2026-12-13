/**
 * Iconos (rediseno-limpio 4i.2, AC-64 y AC-65): un solo sprite y un ayudante.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const SPRITE = join(RAIZ, "src", "components", "Iconos.astro");

/** Lo justo de DOM para `icono()`: elementos con atributos e hijos. */
type Nodo = { tag: string; ns: string; attrs: Map<string, string>; kids: Nodo[]; setAttribute(k: string, v: string): void; getAttribute(k: string): string | null; append(...n: Nodo[]): void };
function nodo(ns: string, tag: string): Nodo {
  const n: Nodo = {
    tag, ns, attrs: new Map(), kids: [],
    setAttribute(k, v) { n.attrs.set(k, v); },
    getAttribute(k) { return n.attrs.get(k) ?? null; },
    append(...k) { n.kids.push(...k); },
  };
  return n;
}
(globalThis as unknown as { document: unknown }).document = { createElementNS: nodo };

const { icono } = await import("../src/scripts/dom.ts");

test("icono() da un svg decorativo con su use (AC-65)", () => {
  const s = icono("play") as unknown as Nodo;
  assert.equal(s.tag, "svg");
  assert.equal(s.ns, "http://www.w3.org/2000/svg");
  assert.equal(s.getAttribute("class"), "i");
  assert.equal(s.getAttribute("aria-hidden"), "true");
  assert.equal(s.getAttribute("focusable"), "false");
  assert.equal(s.kids.length, 1);
  assert.equal(s.kids[0].tag, "use");
  assert.equal(s.kids[0].getAttribute("href"), "#i-play");
});

test("icono() acepta otra clase", () => {
  const s = icono("vacio", "i i-xl") as unknown as Nodo;
  assert.equal(s.getAttribute("class"), "i i-xl");
  assert.equal(s.kids[0].getAttribute("href"), "#i-vacio");
});

async function archivos(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await archivos(p));
    else if (/\.(ts|astro)$/.test(e.name)) out.push(p);
  }
  return out;
}

test("cada icono pedido en src/ existe en el sprite único (AC-64)", async () => {
  const sprite = await readFile(SPRITE, "utf8");
  const ids = new Set([...sprite.matchAll(/<symbol id="i-([a-z0-9-]+)"/g)].map((m) => m[1]));
  assert.ok(ids.size > 20, "el sprite tiene los iconos del lateral y los nuevos");
  const faltan: string[] = [];
  let pedidos = 0;
  for (const f of await archivos(join(RAIZ, "src"))) {
    const src = await readFile(f, "utf8");
    for (const m of src.matchAll(/\bicono\(\s*"([a-z0-9-]+)"|<Icono\s+n="([a-z0-9-]+)"|href="#i-([a-z0-9-]+)"/g)) {
      pedidos++;
      const n = m[1] ?? m[2] ?? m[3];
      if (!ids.has(n)) faltan.push(`${f.slice(RAIZ.length)}: ${n}`);
    }
  }
  assert.ok(pedidos > 40, `se usan iconos por la app (${pedidos})`);
  assert.deepEqual(faltan, []);
});

test("las páginas públicas no llevan sprite propio y montan el único (AC-64)", async () => {
  for (const p of ["bienvenida.astro", "entrar.astro"]) {
    const src = await readFile(join(RAIZ, "src", "pages", p), "utf8");
    assert.doesNotMatch(src, /<symbol\b/, p);
    assert.match(src, /<Iconos\s*\/>/, p);
  }
  const rail = await readFile(join(RAIZ, "src", "components", "Rail.astro"), "utf8");
  assert.doesNotMatch(rail, /<symbol\b/);
  assert.match(rail, /<Iconos\s*\/>/);
});
