import { test, expect } from "./fixtures.ts";

/**
 * Prueba rápida: una prueba terminada entra una sola vez en el historial,
 * aunque la pantalla de resultado se vuelva a pintar (volver al módulo,
 * repintado general tras un cambio de ruta). Decisión del dueño 2026-12-08.
 */

const ESTADO = { onboarded: true, track: "b1b2", tracks: { b1b2: {} } };

test.use({
  manejadores: {
    "GET /api/auth/session": () => ({ status: 200, body: { user: { email: "ana@correo.com" }, quota: null, accounts: true } }),
    "PUT /api/progress": () => ({ status: 200, body: { version: 1, updatedAt: "2026-12-08T09:00:00.000Z" } }),
    "POST /api/pulse": () => ({ status: 200, body: { ok: true } }),
    "GET /api/profile": () => ({ status: 200, body: { profile: { displayName: "Ana", goal: "b2_first", examDate: null, targetLevel: "B2", minutesPerDay: 30, daysPerWeek: 5, updatedAt: "2026-12-08T09:00:00.000Z" } } }),
  },
});

test("terminar una prueba y volver a su resultado la guarda una sola vez", async ({ page }) => {
  await page.addInitScript(([e]) => {
    if (!sessionStorage.getItem("semilla-quiz")) {
      localStorage.setItem("ruta-b1b2-session", "tok-quiz");
      localStorage.setItem("ruta-b1b2-v1", e);
      sessionStorage.setItem("semilla-quiz", "1");
    }
  }, [JSON.stringify(ESTADO)] as const);
  await page.goto("/#quiz");
  await expect(page.locator("body.listo")).toHaveCount(1);

  const vista = page.locator("#quizOut");
  // Solo gramática (todas de elegir) y 5 preguntas.
  await vista.getByRole("button", { name: "Vocabulario" }).click();
  await vista.getByRole("button", { name: "Use of English" }).click();
  await vista.getByRole("button", { name: "5 preguntas" }).click();
  await vista.getByRole("button", { name: "Empezar" }).click();

  for (let k = 0; k < 5; k++) {
    await vista.locator(".opt").first().click();
    await vista.getByRole("button", { name: k < 4 ? "Siguiente" : "Ver el resultado" }).click();
  }
  await expect(vista.getByText("Resultado")).toBeVisible();

  // Salir y volver repinta la pantalla de resultado.
  await page.locator('#nav button[data-go="plan"]').dispatchEvent("click");
  await page.locator('#nav button[data-go="quiz"]').dispatchEvent("click");
  await expect(vista.getByText("Resultado")).toBeVisible();

  // El guardado local va con 120 ms de retardo: se espera a que llegue y se da margen a uno tardío.
  const historial = () => page.evaluate(() => (JSON.parse(localStorage.getItem("ruta-b1b2-v1") ?? "{}").tracks?.b1b2?.quiz?.history ?? []).length);
  await expect.poll(historial).toBeGreaterThan(0);
  await page.waitForTimeout(300);
  expect(await historial()).toBe(1);
});
