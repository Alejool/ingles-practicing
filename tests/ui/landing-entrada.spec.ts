import type { Page, Request } from "@playwright/test";

import { test, expect } from "./fixtures.ts";
import type { Manejadores, Respuesta } from "./fake-api.ts";

/**
 * Entrar desde `/entrar/` (antes en la landing; landing-y-acceso AC-30, 2026-12-09) (landing-y-acceso 3.14; AC-8, AC-10, AC-11): un solo
 * flujo para cuenta nueva y existente; cada error con su mensaje, sin perder lo
 * escrito; sin identificador de dispositivo.
 */

const CORREO = "ana.garcia@correo.com";

const sesionConCuentas = (): Respuesta => ({ status: 200, body: { user: null, quota: null, accounts: true } });
const error = (status: number, code: string, message: string) => (): Respuesta =>
  ({ status, body: { error: { code, message } } });

function con(pedirEnlace: (r: Request) => Respuesta): Manejadores {
  return { "GET /api/auth/session": sesionConCuentas, "POST /api/auth/request": pedirEnlace };
}

/** Ninguna petición lleva X-Device-Id y la landing no crea `ruta-b1b2-device`. */
function vigilarDispositivo(page: Page): string[] {
  const con: string[] = [];
  page.on("request", (r) => { if (r.headers()["x-device-id"]) con.push(r.url()); });
  return con;
}

/** El enlace mágico es el modo «Entrar sin contraseña» (landing-y-acceso AC-30, 2026-12-09). */
async function modoEnlace(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Entrar sin contraseña" }).click();
}

async function enviar(page: Page, correo = CORREO): Promise<void> {
  await modoEnlace(page);
  await page.getByLabel("Correo", { exact: true }).fill(correo);
  await page.getByRole("button", { name: "Enviarme el enlace" }).click();
}

async function errorEnCampo(page: Page, texto: RegExp | string): Promise<void> {
  const campo = page.getByLabel("Correo", { exact: true });
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(campo).toHaveAttribute("aria-describedby", /lmailErr/);
  await expect(page.locator("#lmailErr")).toBeVisible();
  await expect(page.locator("#lmailErr")).toContainText(texto);
  await expect(page.locator("#lmailErr")).not.toHaveAttribute("role", /./);
}

test.describe("con cuentas", () => {
  let pedidas: unknown[] = [];
  test.use({
    manejadores: con((r) => { pedidas.push(r.postDataJSON()); return { status: 200, body: { ok: true, minutes: 15, delivery: "email" } }; }),
  });
  test.beforeEach(() => { pedidas = []; });

  test("correo inválido: aviso en el cliente, sin petición y sin vaciar el campo", async ({ page }) => {
    await page.goto("/entrar/");
    await enviar(page, "ana@correo");
    await errorEnCampo(page, "Falta el dominio completo");
    await expect(page.getByLabel("Correo", { exact: true })).toHaveValue("ana@correo");
    await expect(page.getByLabel("Correo", { exact: true })).toBeFocused();
    expect(pedidas).toEqual([]);
    await page.getByLabel("Correo", { exact: true }).fill("ana@correo.com");
    await expect(page.getByLabel("Correo", { exact: true })).not.toHaveAttribute("aria-invalid", "true");
  });

  test("vacío: pide el correo", async ({ page }) => {
    await page.goto("/entrar/");
    await modoEnlace(page);
    await page.getByRole("button", { name: "Enviarme el enlace" }).click();
    await errorEnCampo(page, "Escribe tu correo");
  });

  test("éxito: «Revisa tu correo» con la dirección; mismo flujo para cuenta nueva o existente; sin dispositivo", async ({ page }) => {
    const conDispositivo = vigilarDispositivo(page);
    await page.goto("/entrar/");
    await enviar(page);
    await expect(page.getByRole("heading", { name: "Revisa tu correo" })).toBeVisible();
    await expect(page.locator("#enviado")).toContainText(CORREO);
    await expect(page.locator("#enviado")).toContainText("15 minutos");
    expect(pedidas).toEqual([{ email: CORREO }]);
    await page.getByRole("button", { name: "Usar otro correo" }).click();
    await expect(page.getByLabel("Correo", { exact: true })).toHaveValue(CORREO);
    expect(conDispositivo).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem("ruta-b1b2-device"))).toBeNull();
  });

  test("reenviar pide otro enlace y lo anuncia", async ({ page }) => {
    await page.goto("/entrar/");
    await enviar(page);
    await page.getByRole("button", { name: "Reenviar el enlace" }).click();
    await expect(page.locator("#anuncio")).toContainText("otro enlace");
    expect(pedidas).toHaveLength(2);
  });

  test("#acceso=caducado → aviso de enlace caducado", async ({ page }) => {
    await page.goto("/entrar/#acceso=caducado");
    await expect(page.getByText("Ese enlace caducó o ya se usó.")).toBeVisible();
  });

  test("#acceso=error → aviso de entrada no completada", async ({ page }) => {
    await page.goto("/entrar/#acceso=error");
    await expect(page.getByText("No se pudo completar la entrada.")).toBeVisible();
  });

  test("al cambiar de modo el aviso del enlace se va", async ({ page }) => {
    await page.goto("/entrar/#acceso=caducado");
    await expect(page.locator("#avisoCaducado")).toBeVisible();
    await modoEnlace(page);
    await expect(page.locator("#avisoCaducado")).toBeHidden();
  });
});

test.describe("buzón con dirección que no es http(s)", () => {
  test.use({ manejadores: con(() => ({ status: 200, body: { ok: true, minutes: 15, delivery: "mailbox", mailboxUrl: "javascript:alert(1)" } })) });
  test("se ignora y enlaza el buzón por defecto", async ({ page }) => {
    await page.goto("/entrar/");
    await enviar(page);
    await expect(page.getByRole("link", { name: "Abrir el buzón" })).toHaveAttribute("href", "http://localhost:8025");
  });
});

test.describe("buzón local de desarrollo", () => {
  test.use({ manejadores: con(() => ({ status: 200, body: { ok: true, minutes: 15, delivery: "mailbox", mailboxUrl: "http://localhost:8025" } })) });
  test("lo dice y enlaza el buzón", async ({ page }) => {
    await page.goto("/entrar/");
    await enviar(page);
    await expect(page.getByRole("link", { name: "Abrir el buzón" })).toHaveAttribute("href", "http://localhost:8025");
  });
});

for (const [nombre, status, code, msg, esperado] of [
  ["422 bad_email", 422, "bad_email", "Ese correo no parece válido.", "Ese correo no parece válido"],
  ["502 mail_failed", 502, "mail_failed", "No se pudo enviar.", "No pudimos enviar el correo"],
  ["429 too_many_links", 429, "too_many_links", "Demasiados enlaces.", "Has pedido demasiados enlaces"],
  ["404 accounts_off", 404, "accounts_off", "Cuentas apagadas.", "La entrada no está disponible ahora"],
] as const) {
  test.describe(nombre, () => {
    test.use({ manejadores: con(error(status, code, msg)) });
    test(`${nombre}: mensaje claro, el correo sigue escrito`, async ({ page }) => {
      await page.goto("/entrar/");
      await enviar(page);
      await errorEnCampo(page, esperado);
      await expect(page.getByLabel("Correo", { exact: true })).toHaveValue(CORREO);
    });
  });
}

test.describe("sin red al enviar", () => {
  test.use({ manejadores: { "GET /api/auth/session": sesionConCuentas } });
  test("dice que hace falta conexión y conserva el correo", async ({ page }) => {
    await page.goto("/entrar/");
    await page.route("**/api/auth/request", (r) => r.abort("internetdisconnected"));
    await enviar(page);
    await errorEnCampo(page, "Sin conexión");
    await expect(page.getByLabel("Correo", { exact: true })).toHaveValue(CORREO);
  });
});

test.describe("cuentas apagadas al cargar", () => {
  // La API simulada por defecto responde accounts:false.
  test("aviso «La entrada no está disponible ahora» y formulario desactivado", async ({ page }) => {
    await page.goto("/entrar/");
    await expect(page.getByText("La entrada no está disponible ahora.")).toBeVisible();
    await expect(page.getByLabel("Correo", { exact: true })).toBeDisabled();
    await expect(page.locator("#lgo")).toBeDisabled();
  });
});

test.describe("copia sin API", () => {
  test.use({ manejadores: { "GET /api/auth/session": () => ({ status: 404 }) } });
  test("la sesión responde 404 sin JSON → mismo aviso", async ({ page }) => {
    await page.route("**/api/auth/session", (r) => r.fulfill({ status: 404, contentType: "text/html", body: "<!doctype html><title>404</title>" }));
    await page.goto("/entrar/");
    await expect(page.getByText("La entrada no está disponible ahora.")).toBeVisible();
    await expect(page.getByLabel("Correo", { exact: true })).toBeDisabled();
  });
});

test.describe("reenviar falla", () => {
  let n = 0;
  test.use({
    manejadores: con(() => (++n % 2 ? { status: 200, body: { ok: true, minutes: 15 } } : { status: 502, body: { error: { code: "mail_failed", message: "x" } } })),
  });
  test.beforeEach(() => { n = 0; });
  test("vuelve el formulario con el error y el foco en el campo", async ({ page }) => {
    await page.goto("/entrar/");
    await enviar(page);
    await page.getByRole("button", { name: "Reenviar el enlace" }).click();
    await expect(page.locator("#entrada")).toBeVisible();
    await errorEnCampo(page, "No pudimos enviar el correo");
    await expect(page.getByLabel("Correo", { exact: true })).toBeFocused();
    await expect(page.getByLabel("Correo", { exact: true })).toHaveValue(CORREO);
  });
});

test.describe("dominios punycode", () => {
  let pedidas: unknown[] = [];
  test.use({ manejadores: con((r) => { pedidas.push(r.postDataJSON()); return { status: 200, body: { ok: true, minutes: 15 } }; }) });
  test.beforeEach(() => { pedidas = []; });
  test("un correo con dominio xn-- se envía", async ({ page }) => {
    await page.goto("/entrar/");
    await enviar(page, "ana@correo.xn--p1ai");
    await expect(page.getByRole("heading", { name: "Revisa tu correo" })).toBeVisible();
    expect(pedidas).toEqual([{ email: "ana@correo.xn--p1ai" }]);
  });
});
