import type { Page } from "@playwright/test";

import { test, expect } from "./fixtures.ts";

/**
 * Selector de ruta con teclado (selector-de-ruta 6.1): nombre del indicador
 * (AC-3), foco al abrir y al cerrar (AC-29), avisos antes del botón (AC-31) y
 * anuncio del cambio en la región viva (AC-10). Más el caso que destapó la
 * revisión: confirmar un cambio con el resultado de una prueba rápida en
 * pantalla no escribe esa prueba en la ruta de destino.
 */

const ESTADO = { onboarded: true, track: "b1b2", tracks: { b1b2: {}, a2b1: {} } };

test.use({
  manejadores: {
    "GET /api/auth/session": () => ({ status: 200, body: { user: { email: "ana@correo.com" }, quota: null, accounts: true } }),
    "PUT /api/progress": () => ({ status: 200, body: { version: 1, updatedAt: "2026-12-08T09:00:00.000Z" } }),
    "POST /api/pulse": () => ({ status: 200, body: { ok: true } }),
    "GET /api/profile": () => ({ status: 200, body: { profile: { displayName: "Ana", goal: "b2_first", examDate: null, targetLevel: "B2", minutesPerDay: 30, daysPerWeek: 5, updatedAt: "2026-12-08T09:00:00.000Z" } } }),
  },
});

async function entrar(page: Page, hash: string): Promise<void> {
  await page.addInitScript(([e]) => {
    if (!sessionStorage.getItem("semilla-sel")) {
      localStorage.setItem("ruta-b1b2-session", "tok-sel");
      localStorage.setItem("ruta-b1b2-v1", e);
      sessionStorage.setItem("semilla-sel", "1");
    }
  }, [JSON.stringify(ESTADO)] as const);
  await page.goto("/" + hash);
  await expect(page.locator("body.listo")).toHaveCount(1);
}

const historial = (page: Page, ruta: string) => page.evaluate(
  (r) => (JSON.parse(localStorage.getItem("ruta-b1b2-v1") ?? "{}").tracks?.[r]?.quiz?.history ?? []).length, ruta);

/** En el móvil no hay lateral: la ruta se cambia desde el menú de la cuenta (D-N4). */
async function abrirSelector(page: Page): Promise<void> {
  const ind = page.locator("#rutaBtn");
  if (await ind.isVisible()) return ind.click();
  await page.getByRole("button", { name: /^Menú de la cuenta/ }).click();
  await page.getByRole("menuitem", { name: /^Cambiar de ruta/ }).click();
}

test("con teclado: abrir, cancelar con Escape, confirmar y anunciar", async ({ page }, info) => {
  test.skip(info.project.name !== "escritorio", "el indicador es del lateral; el móvil, en shell.spec");
  await entrar(page, "#plan");
  const ind = page.locator("#rutaBtn");
  await expect(ind).toHaveAccessibleName("Ruta actual: B1 → B2. Cambiar de ruta");

  await ind.focus();
  await page.keyboard.press("Enter");
  const dlg = page.getByRole("dialog", { name: "Elige tu ruta" });
  await expect(dlg).toBeVisible();
  await expect(page.locator("#rutaT")).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dlg).toHaveCount(0);
  await expect(ind).toBeFocused();

  await page.keyboard.press("Enter");
  await page.locator('.ruta-op[data-ruta="a2b1"]').focus();
  await page.keyboard.press("Enter");
  const confirmar = page.getByRole("dialog", { name: "Cambiar a A2 → B1" });
  await expect(confirmar).toBeVisible();
  await expect(page.locator("#rutaT")).toBeFocused();
  // Los avisos van antes del botón en el orden de lectura y describen el diálogo.
  await expect(confirmar).toHaveAttribute("aria-describedby", "rutaAvisos");
  const antes = await page.locator("#rutaAvisos").evaluate((a) =>
    Boolean(a.compareDocumentPosition(document.getElementById("rutaOk")!) & Node.DOCUMENT_POSITION_FOLLOWING));
  expect(antes).toBe(true);

  await page.locator("#rutaOk").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(page.locator("#anuncio")).toHaveText("Ruta: A2 → B1");
  await expect(ind).toHaveAccessibleName("Ruta actual: A2 → B1. Cambiar de ruta");
  await expect(ind).toBeFocused();
});

test("cambiar de ruta con el resultado de una prueba en pantalla no la apunta en la de destino", async ({ page }) => {
  await entrar(page, "#quiz");
  const vista = page.locator("#quizOut");
  await vista.getByRole("button", { name: "Vocabulario" }).click();
  await vista.getByRole("button", { name: "Use of English" }).click();
  await vista.getByRole("button", { name: "5 preguntas" }).click();
  await vista.getByRole("button", { name: "Empezar" }).click();
  for (let k = 0; k < 5; k++) {
    await vista.locator(".opt").first().click();
    await vista.getByRole("button", { name: k < 4 ? "Siguiente" : "Ver el resultado" }).click();
  }
  await expect(vista.getByText("Resultado")).toBeVisible();

  await abrirSelector(page);
  await page.locator('.ruta-op[data-ruta="a2b1"]').click();
  await page.locator("#rutaOk").click();
  await expect(page.locator("#anuncio")).toHaveText("Ruta: A2 → B1");

  await page.waitForTimeout(300);
  expect(await historial(page, "b1b2")).toBe(1);
  expect(await historial(page, "a2b1")).toBe(0);
});
