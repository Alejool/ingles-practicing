import type { Page } from "@playwright/test";

import { test, expect } from "./fixtures.ts";

/**
 * Componentes base (rediseno-limpio fases 2 y 3). Se montan con su marcado en
 * una página de prueba del mismo origen que carga la hoja del build (la de
 * `global.css`); no se publica. Las vistas comprueban después que los usan.
 */

const PAGINA = "/__componentes__";

/** Monta `marcado` con las hojas que sirve la app (las del propio sitio). */
async function montar(page: Page, marcado: string): Promise<void> {
  const html = await (await page.request.get("/")).text();
  const hojas = [...html.matchAll(/href="(\/[^"]+\.css)"/g)].map((m) => `<link rel="stylesheet" href="${m[1]}">`);
  expect(hojas.length, "hojas del build en /").toBeGreaterThan(0);
  await page.route(`**${PAGINA}`, (r) => r.fulfill({ status: 200, contentType: "text/html", body: `<!doctype html><html lang="es"><head>${hojas.join("")}</head><body>${marcado}</body></html>` }));
  await page.goto(PAGINA);
}

const duraciones = (page: Page, sel: string) =>
  page.locator(sel).evaluate((n) => {
    const s = getComputedStyle(n);
    return { transicion: s.transitionDuration, animacion: s.animationDuration, propiedades: s.transitionProperty, nombre: s.animationName };
  });

const segundos = (lista: string) => lista.split(",").map((d) => Number.parseFloat(d));

/** Duración de cada propiedad en transición (la lista de duraciones se repite si es más corta). */
const porPropiedad = ({ transicion, propiedades }: { transicion: string; propiedades: string }) => {
  const d = segundos(transicion);
  return propiedades.split(",").map((_, i) => d[i % d.length]);
};

// La hoja inferior de la navegación móvil es un `dialog` modal (plan, navegación): la fase 4 amplía este bloque con su clase.
const MARCADO = `
  <button class="btn" type="button">Guardar</button>
  <span class="spin" aria-hidden="true"></span>
  <dialog class="dlg" id="dialogo"><h2>Diálogo</h2></dialog>
  <dialog id="hoja"><p>Hoja</p></dialog>`;

test.describe("movimiento", () => {
  test.describe("con movimiento reducido", () => {
    test.use({ reducedMotion: "reduce" });

    test("botón, diálogo y hoja sin duración; spinner sin rotación (AC-20)", async ({ page }) => {
      await montar(page, MARCADO);
      await page.locator("#dialogo").evaluate((d) => (d as HTMLDialogElement).show());
      for (const sel of [".btn", "#dialogo", "#hoja", ".spin"]) {
        const d = await duraciones(page, sel);
        expect(segundos(d.transicion), `${sel} transition-duration`).toEqual(segundos(d.transicion).map(() => 0));
        expect(segundos(d.animacion), `${sel} animation-duration`).toEqual(segundos(d.animacion).map(() => 0));
      }
      expect((await duraciones(page, ".spin")).nombre).toBe("none");
    });
  });

  test.describe("sin reducción", () => {
    test.use({ reducedMotion: "no-preference" });

    test("el botón anima color y pulsado; el spinner gira", async ({ page }) => {
      await montar(page, MARCADO);
      const btn = await duraciones(page, ".btn");
      expect(btn.propiedades).not.toMatch(/\ball\b/);
      expect(Math.max(...segundos(btn.transicion))).toBeGreaterThan(0);
      expect((await duraciones(page, ".spin")).nombre).toBe("spin");
    });

    test("diálogo y hoja: entrada 200 ms (--d-slow) y salida 140 ms (--d-exit) (AC-31)", async ({ page }) => {
      await montar(page, MARCADO);
      for (const sel of ["#dialogo", "#hoja"]) {
        const cerrado = await duraciones(page, sel);
        expect(cerrado.propiedades, sel).not.toMatch(/\ball\b/);
        const n = porPropiedad(cerrado).length;
        expect(porPropiedad(cerrado), `${sel} salida`).toEqual(Array(n).fill(0.14));
        await page.locator(sel).evaluate((d) => (d as HTMLDialogElement).showModal());
        expect(porPropiedad(await duraciones(page, sel)), `${sel} entrada`).toEqual(Array(n).fill(0.2));
        await page.locator(sel).evaluate((d) => (d as HTMLDialogElement).close());
        expect(porPropiedad(await duraciones(page, sel)), `${sel} salida tras cerrar`).toEqual(Array(n).fill(0.14));
      }
    });
  });
});
