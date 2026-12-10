import type { Page } from "@playwright/test";

import { test, expect, TEMAS } from "./fixtures.ts";

/**
 * Vocabulario, dos fallos vistos a 1440 px con la piel v4 (rediseno-limpio 4b.4;
 * spec AC-45 y AC-55). Con el alumno ficticio, en oscuro y en claro.
 */

test.use({ progresoReal: true });
test.beforeEach(({}, info) => test.skip(info.project.name !== "escritorio", "filas a 1440 px"));

async function abrir(page: Page): Promise<void> {
  await page.goto("/#vocab");
  await expect(page.locator("body.listo")).toHaveCount(1);
  await expect(page.locator("#v-vocab .fila").first()).toBeVisible();
}

/** Color calculado de una ficha, para comparar con `getComputedStyle`. */
const ficha = (page: Page, nombre: string) =>
  page.evaluate((n) => {
    const i = document.createElement("i");
    i.style.color = `var(${n})`;
    document.body.append(i);
    const c = getComputedStyle(i).color;
    i.remove();
    return c;
  }, nombre);

for (const tema of TEMAS) {
  test.describe(`tema ${tema}`, () => {
    test.use({ tema });

    test("fila de mazo: nombre a la izquierda y chip «N hoy»/«al día» a la derecha, sin estirarse (AC-45, AC-55)", async ({ page }) => {
      await abrir(page);
      const filas = page.locator("#v-vocab .listilla .fila[aria-pressed]");
      expect(await filas.count()).toBeGreaterThan(1);
      for (const fila of await filas.all()) {
        const [caja, nombre, chip] = await Promise.all([fila.boundingBox(), fila.locator(".fila-t").boundingBox(), fila.locator(".chip").boundingBox()]);
        expect(nombre!.x - caja!.x, "el nombre empieza en el borde izquierdo de la fila").toBeLessThan(24);
        expect(chip!.x, "el chip va después del nombre").toBeGreaterThan(nombre!.x + nombre!.width);
        expect(chip!.width, "el chip no se estira").toBeLessThan(caja!.width / 3);
      }
    });

    test("filtro de familia elegido («Todas»): estilo de lo actual, nunca el relleno principal (AC-55)", async ({ page }) => {
      await abrir(page);
      const todas = page.locator("#v-vocab").getByRole("button", { name: /^Todas/ });
      await expect(todas).toHaveAttribute("aria-pressed", "true");
      const estilo = await todas.evaluate((n) => {
        const s = getComputedStyle(n);
        return { fondo: s.backgroundColor, borde: s.borderTopColor, texto: s.color };
      });
      expect(estilo.fondo).not.toBe(await ficha(page, "--fill"));
      expect(estilo.fondo).toBe(await ficha(page, "--accent-soft"));
      expect(estilo.borde).toBe(await ficha(page, "--accent"));
      expect(estilo.texto).toBe(await ficha(page, "--accent-ink"));

      const otra = page.locator("#v-vocab .row button[aria-pressed]").nth(1);
      await expect(otra).toHaveAttribute("aria-pressed", "false");
      await otra.click();
      const elegida = page.locator("#v-vocab .row button[aria-pressed]").nth(1);
      await expect(elegida).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#v-vocab").getByRole("button", { name: /^Todas/ })).toHaveAttribute("aria-pressed", "false");
      expect(await elegida.evaluate((n) => getComputedStyle(n).backgroundColor)).toBe(await ficha(page, "--accent-soft"));
    });
  });
}
