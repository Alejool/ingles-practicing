import { readFileSync } from "node:fs";

import type { Page } from "@playwright/test";

import { test, expect, FIXTURE_PROGRESO, HOY_FIXTURE } from "./fixtures.ts";
import { VISTAS, abrirApp, irAVista } from "./util/vistas.ts";
import { TRACK } from "../../src/data/b1b2/index.ts";
import { buildDays } from "../../src/data/schedule.ts";
import { hashDe, resolverRuta } from "../../src/scripts/rutas.ts";

/**
 * Caracterización (rediseno-limpio 1.7): fija lo que hace la app ANTES del
 * rediseño. Pasa en verde desde el principio. Durante el rediseño solo se
 * cambian selectores, y cada cambio se anota en specs/rediseno-limpio/progress.md.
 *
 * - Cada vista del menú se abre y muestra su encabezado (util/vistas.ts; desde 4.5
 *   las partes fusionadas, por el título de su panel),
 *   con progreso vacío y con el alumno ficticio (sin errores de consola: lo
 *   vigila fixtures.ts).
 * - Con el alumno, las cifras del Panel salen del fixture.
 * - Con el alumno, a dónde lleva el botón de cada paso del día abierto (5.7 lo
 *   compara con la tarjeta "Ahora").
 */

async function recorrerVistas(page: Page): Promise<void> {
  for (const [ruta, sel, titulo] of VISTAS) {
    await irAVista(page, ruta);
    await expect(page.locator(sel), ruta).toHaveText(titulo);
    await expect(page.locator(sel), ruta).toBeVisible();
  }
}

test.describe("progreso vacío", () => {
  test.use({ cuentaLocal: true });

  test("la bienvenida tapa la app; tras saltarla cada vista del menú abre con su h1", async ({ page }) => {
    await abrirApp(page);
    const bienvenida = page.locator(".onb[role=dialog]");
    await expect(bienvenida.locator("h1")).toHaveText("¿Por dónde empiezas?");
    await expect(page.locator(".app")).toHaveAttribute("inert", "");
    await bienvenida.getByRole("button", { name: "Saltar y explorar por mi cuenta" }).click();
    await expect(bienvenida).toHaveCount(0);
    await recorrerVistas(page);
  });
});

test.describe("alumno ficticio", () => {
  test.use({ progresoReal: true });

  const estado = JSON.parse(readFileSync(FIXTURE_PROGRESO, "utf8"));
  const t = estado.tracks.b1b2;
  const ahora = Date.parse(HOY_FIXTURE);
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const dias = buildDays(TRACK.weeks, TRACK.decks, (id) => {
    const u = TRACK.grammar.find((g) => g.id === id);
    return u ? `${u.n} · ${u.t}` : id;
  }, {
    writingIds: TRACK.writing.map((w) => w.id),
    speakingIds: TRACK.speaking.map((s) => s.id),
    readings: TRACK.readingCount,
    listening: TRACK.listening.length,
  });

  test("cada vista del menú abre con su h1", async ({ page }) => {
    await abrirApp(page);
    await recorrerVistas(page);
  });

  test("las cifras del Panel coinciden con el fixture", async ({ page }) => {
    await abrirApp(page);
    await irAVista(page, "hoy");

    const hechos = Object.values(t.days).filter(Boolean).length;
    let total = 0;
    let due = 0;
    let nuevas = 0;
    TRACK.decks.forEach((dk) => dk.cards.forEach((_c, i) => {
      total++;
      const r = t.srs[`${dk.id}:${i}`];
      if (!r) nuevas++;
      else if (r.due <= ahora) due++;
    }));

    const tile = (etiqueta: string) => page.locator("#tiles .tile").filter({ has: page.locator(".l", { hasText: etiqueta }) });
    await expect(tile("Días hechos").locator(".v")).toHaveText(`${hechos}/${dias.length}`);
    await expect(tile("Tarjetas por repasar").locator(".v")).toHaveText(String(due));
    await expect(tile("Tarjetas por repasar").locator(".tiny")).toHaveText(`${nuevas} sin estrenar de ${total}`);

    const destrezas: Array<[string, string]> = [
      ["gram", "Gramática"], ["vocab", "Vocabulario"], ["mine", "Mis palabras"], ["uoe", "Use of English"],
      ["read", "Reading"], ["listen", "Listening"], ["diag", "Diagnóstico"], ["mock", "Simulacro"],
    ];
    for (const [k, nombre] of destrezas) {
      const s = t.stats[k];
      const medidor = page.locator("#meters .meter").filter({ has: page.locator(".mn", { hasText: new RegExp(`^${nombre}$`) }) });
      await expect(medidor.locator(".mv"), nombre).toHaveText(s?.n ? `${pct(s.ok, s.n)} %${pct(s.ok, s.n) < 70 ? ", floja" : ""}` : "Sin datos");
    }
  });

  test("a dónde lleva el botón de cada paso del día abierto", async ({ page }) => {
    const dia = dias[t.current - 1];
    const conBoton = dia.blocks.map((b, i) => ({ b, i })).filter(({ b }) => !b.inline && b.goto);
    expect(conBoton.length, "el día abierto tiene pasos con botón").toBeGreaterThan(0);

    const anotados: string[] = [];
    for (const { b, i } of conBoton) {
      await abrirApp(page);
      await irAVista(page, "hoy");
      if (i > 0) await page.locator("#v-plan").getByRole("button", { name: "Hacer ahora " + b.name, exact: true }).click();
      const boton = page.locator("#v-plan .stepcard").getByRole("button", { name: b.goto!.label || "Abrir el módulo" });
      await boton.click();
      // Navegación nueva (4.5): el módulo viejo se resuelve con el mapa de rutas del spec.
      const destino = resolverRuta(b.goto!.module)!;
      await expect(page.locator(`#v-${destino.vista}`)).toHaveClass(/\bon\b/);
      await expect(page).toHaveURL(new RegExp(`#${hashDe(destino)}$`));
      anotados.push(`día ${dia.n} · paso ${i + 1} "${b.name}" → ${JSON.stringify(b.goto)}`);
    }
    await test.info().attach("destinos-del-dia.txt", { body: anotados.join("\n"), contentType: "text/plain" });
  });
});
