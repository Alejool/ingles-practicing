import { test, expect } from "./fixtures.ts";

/**
 * La landing funciona sin conexión una vez cargada (landing-y-acceso 3.16, AC-7):
 * service worker activo, red cortada, recarga y las cuatro actividades. Desde
 * 2026-12-09 el formulario vive en /entrar/, que también abre sin red (AC-32).
 */

test.use({
  serviceWorkers: "allow",
  manejadores: { "GET /api/auth/session": () => ({ status: 200, body: { user: null, quota: null, accounts: true } }) },
});

test("cargada una vez, sin red se recarga y se juega entera; /entrar/ abre y dice que hace falta red", async ({ page, context }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speaking: false, pending: false, getVoices: () => [], addEventListener: () => {}, removeEventListener: () => {}, cancel: () => {},
        speak: (u: SpeechSynthesisUtterance) => setTimeout(() => u.onend?.(new Event("end") as SpeechSynthesisEvent), 5),
      },
    });
  });

  await page.goto("/bienvenida/");
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    // Espera a que el esqueleto esté en la caché (la instalación lo descarga entero).
    for (let i = 0; i < 100 && !(await caches.keys()).some(k => k.endsWith("-shell")); i++) await new Promise(r => setTimeout(r, 100));
    return reg.active?.state;
  });
  await expect.poll(() => page.evaluate(async () => {
    const k = (await caches.keys()).find(n => n.endsWith("-shell"));
    return k ? !!(await (await caches.open(k)).match("/bienvenida/index.html", { ignoreSearch: true })) : false;
  })).toBe(true);

  await context.setOffline(true);
  // Sin red, la API tampoco responde.
  await page.route("**/api/**", (r) => r.abort("internetdisconnected"));
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Aprende inglés con 45 minutos al día");

  const cuerpo = page.locator("#pruebaCuerpo");
  // Diagnóstico
  await cuerpo.locator(".l-ans").first().click();
  await expect(cuerpo.locator(".l-fb")).toBeVisible();
  // Tarjetas
  await page.getByRole("button", { name: "Empezar las tarjetas de vocabulario" }).click();
  await cuerpo.getByRole("button", { name: "Lo sé", exact: true }).click();
  await expect(cuerpo.locator(".l-fb")).toContainText("=");
  // Escucha
  await page.getByRole("button", { name: "Empezar la escucha en tres pases" }).click();
  await cuerpo.getByRole("button", { name: "Escuchar: idea general" }).click();
  await expect(cuerpo.locator(".l-qs")).toBeVisible();
  // Use of English
  await page.getByRole("button", { name: "Empezar Use of English" }).click();
  await cuerpo.getByRole("textbox").fill("last time I saw");
  await cuerpo.getByRole("button", { name: "Comprobar" }).click();
  await expect(cuerpo.locator(".l-fb")).toContainText("Correcta");

  await expect.poll(() => page.evaluate(async () => {
    const k = (await caches.keys()).find(n => n.endsWith("-shell"));
    return k ? !!(await (await caches.open(k)).match("/entrar/index.html", { ignoreSearch: true })) : false;
  })).toBe(true);
  await page.goto("/entrar/");
  await expect(page.locator("h1")).toHaveText("Entra a tu cuenta");
  await expect(page.getByText("Sin conexión: para entrar necesitas internet.")).toBeVisible();

  await context.setOffline(false);
});
