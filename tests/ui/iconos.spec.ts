import type { Page } from "@playwright/test";

import { test, expect } from "./fixtures.ts";
import { VISTAS, abrirApp, irAVista } from "./util/vistas.ts";
import { resolverRuta } from "../../src/scripts/rutas.ts";

/**
 * Iconos (rediseno-limpio 4i.4, AC-64 a AC-67; decisión del dueño 2026-12-09):
 * decorativos, del sprite único, y sin quitar nombre a ningún botón.
 */

/** Fallos de accesibilidad de los iconos y botones de lo que se ve ahora. */
async function revisar(page: Page, raiz: string): Promise<string[]> {
  return page.evaluate((sel) => {
    const fallos: string[] = [];
    const r = document.querySelector(sel)!;
    r.querySelectorAll("svg.i, svg.l-icon").forEach((s, k) => {
      if (s.getAttribute("aria-hidden") !== "true") fallos.push(`svg ${k} sin aria-hidden`);
      if (s.getAttribute("focusable") !== "false") fallos.push(`svg ${k} sin focusable=false (${s.querySelector("use")?.getAttribute("href")})`);
    });
    r.querySelectorAll('use[href^="#i-"]').forEach((u) => {
      const id = u.getAttribute("href")!.slice(1);
      if (!document.querySelector(`symbol[id="${id}"]`)) fallos.push(`no existe el símbolo ${id}`);
    });
    r.querySelectorAll("button, a.btn").forEach((b) => {
      const el = b as HTMLElement;
      if (!el.offsetParent) return;
      const nombre = (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.textContent || "").trim();
      if (!nombre) fallos.push(`botón sin nombre: ${el.outerHTML.slice(0, 80)}`);
    });
    return fallos;
  }, raiz);
}

const conIcono = (page: Page, sel: string) => page.locator(`${sel} svg.i use[href^="#i-"]`);

test.describe("app", () => {
  test.use({ progresoReal: true });

  test("cada vista: iconos decorativos del sprite, botones con nombre y cabecera con icono (AC-66, AC-67)", async ({ page }) => {
    await abrirApp(page);
    for (const [ruta, sel] of VISTAS) {
      await irAVista(page, ruta);
      const r = resolverRuta(ruta)!;
      const vista = r.tutor ? "#tutorCaja" : `#v-${r.vista}`;
      expect(await revisar(page, vista), ruta).toEqual([]);
      // Antetítulo del panel o, si no lo tiene, su encabezado.
      const panel = page.locator(sel).locator("xpath=..");
      await expect(panel.locator(":scope > .eyebrow svg.i, :scope > .hoy-sem svg.i, :scope > h1 svg.i, :scope > h2 svg.i").first(), ruta).toBeVisible();
    }
  });

  test("el lateral también cumple (AC-67)", async ({ page }) => {
    await abrirApp(page);
    expect(await revisar(page, "#rail")).toEqual([]);
  });

  test("Hoy: pestañas, fichas, antetítulos de tarjetas y botones clave con icono (AC-66)", async ({ page }) => {
    await abrirApp(page);
    await expect(page.locator("#tiles .tile")).not.toHaveCount(0);
    for (const t of await page.locator("#tiles .tile").all()) await expect(t.locator(".l svg.i")).toHaveCount(1);
    for (const e of await page.locator("#v-hoy .card > .eyebrow, #v-hoy .card .row > .eyebrow").all()) {
      await expect(e.locator("svg.i")).toHaveCount(1);
    }
    await expect(conIcono(page, "#v-plan .stepcard .btn").first()).toBeVisible();
    await expect(conIcono(page, "#planToday")).toHaveCount(1);
    await irAVista(page, "gram");
    await expect(page.locator("#v-gram [role=tab] svg.i")).toHaveCount(2);
    await irAVista(page, "vocab");
    await expect(page.locator("#v-vocab [role=tab] svg.i")).toHaveCount(2);
  });

  test("como mucho un icono por botón y sin glifos de flecha en los tocados (AC-66)", async ({ page }) => {
    await abrirApp(page);
    for (const ruta of ["hoy", "vocab", "input", "errors", "tutor"]) {
      await irAVista(page, ruta);
      const r = resolverRuta(ruta)!;
      const varios = await page.locator(`#v-${r.vista} .btn`).evaluateAll((bs) =>
        bs.filter((b) => b.querySelectorAll("svg.i").length > 1).map((b) => b.textContent));
      expect(varios, ruta).toEqual([]);
      const glifos = await page.locator(`#v-${r.vista} .btn:has(svg.i)`).evaluateAll((bs) =>
        bs.map((b) => b.textContent!.trim()).filter((t) => /[‹›▶♪✓]/.test(t)));
      expect(glifos, ruta).toEqual([]);
    }
  });
});

test.describe("páginas públicas", () => {
  for (const ruta of ["/bienvenida/", "/entrar/"]) {
    test(`${ruta}: iconos decorativos del sprite único y botones con nombre (AC-64, AC-67)`, async ({ page }) => {
      await page.goto(ruta);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("symbol#i-hoy")).toHaveCount(1);
      expect(await revisar(page, "body")).toEqual([]);
    });
  }

  test("/bienvenida/: ventajas de la cuenta con icono (AC-66)", async ({ page }) => {
    await page.goto("/bienvenida/");
    for (const d of await page.locator(".l-gains dt").all()) await expect(d.locator("svg.l-icon")).toHaveCount(1);
  });
});
