import type { Page, Request } from "@playwright/test";

import { test, expect } from "./fixtures.ts";
import type { Manejadores, Respuesta } from "./fake-api.ts";
import { sinScrollHorizontal } from "./util/layout.ts";

/**
 * Entrar y crear cuenta con contraseña desde la landing (cuenta-y-perfil 4.3;
 * AC-10, AC-11): tres modos, errores bajo su campo sin vaciar, y la sesión entra
 * en la app por `/#auth=<token>`. Desde 2026-12-09 los modos se cambian con
 * «Crear cuenta» / «Entrar sin contraseña» / «Entrar» (landing-y-acceso AC-30).
 */

const CORREO = "ana.garcia@correo.com";
const CLAVE = "tres cafés antes del examen";
const TOKEN = "tok_" + "a".repeat(39);

const sesionConCuentas = (): Respuesta => ({ status: 200, body: { user: null, quota: null, accounts: true } });
const ok = (): Respuesta => ({ status: 200, body: { token: TOKEN, user: { email: CORREO } } });
const error = (status: number, code: string, message = "x") => (): Respuesta => ({ status, body: { error: { code, message } } });

let enviadas: Array<{ ruta: string; cuerpo: unknown; dispositivo: string | undefined }> = [];
function registrar(ruta: string, respuesta: () => Respuesta) {
  return (r: Request): Respuesta => {
    enviadas.push({ ruta, cuerpo: r.postDataJSON(), dispositivo: r.headers()["x-device-id"] });
    return respuesta();
  };
}
function con(login: () => Respuesta = ok, registro: () => Respuesta = ok): Manejadores {
  return {
    "GET /api/auth/session": sesionConCuentas,
    "POST /api/auth/login": registrar("login", login),
    "POST /api/auth/register": registrar("register", registro),
  };
}

/** La app no arranca en estos tests: solo importa a dónde se va. */
async function appDeMentira(page: Page): Promise<void> {
  await page.route((url) => url.pathname === "/" || url.pathname === "/index.html", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>app</title><p>app</p>" }));
}

/** Cambia de modo con los controles de la pantalla (el pie o «Entrar sin contraseña»). */
async function modo(page: Page, nombre: "Crear cuenta" | "Entrar sin contraseña"): Promise<void> {
  await page.locator(nombre === "Crear cuenta" ? "#cambiarModo" : "#aEnlace").click();
}

async function errorBajo(page: Page, etiqueta: string, idError: string, texto: string | RegExp): Promise<void> {
  const campo = page.getByLabel(etiqueta, { exact: true });
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(campo).toHaveAttribute("aria-describedby", new RegExp(idError));
  await expect(page.locator("#" + idError)).toBeVisible();
  // Sin role=alert: el foco va al campo y aria-describedby lee el error una sola vez.
  await expect(page.locator("#" + idError)).not.toHaveAttribute("role", /./);
  await expect(page.locator("#" + idError)).toContainText(texto);
  await expect(campo).toBeFocused();
}

test.beforeEach(() => { enviadas = []; });

test.describe("con cuentas", () => {
  test.use({ manejadores: con() });

  test("por defecto «Entrar»: correo, contraseña y un único botón principal", async ({ page }) => {
    await page.goto("/entrar/");
    await expect(page.locator("h1")).toHaveText("Entra a tu cuenta");
    await expect(page.getByLabel("Contraseña", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("autocomplete", "current-password");
    await expect(page.getByRole("button", { name: "Entrar", exact: true })).toBeVisible();
    // Sin ayudas largas visibles por defecto (AC-29).
    await expect(page.locator("#lmailHint")).toBeHidden();
    await expect(page.locator("#lclaveHint")).toBeHidden();
  });

  test("entrar: manda correo y contraseña sin dispositivo y abre la app con la sesión", async ({ page }) => {
    await appDeMentira(page);
    await page.goto("/entrar/");
    await page.getByLabel("Correo", { exact: true }).fill(CORREO);
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    const entradas = await page.evaluate(() => history.length);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.waitForURL((u) => u.pathname === "/" && u.hash === "#auth=" + TOKEN);
    // Sustituye a /entrar/ en el historial: «atrás» no vuelve al formulario «Entrando…».
    expect(await page.evaluate(() => history.length)).toBe(entradas);
    expect(enviadas).toEqual([{ ruta: "login", cuerpo: { email: CORREO, password: CLAVE }, dispositivo: undefined }]);
    expect(await page.evaluate(() => localStorage.getItem("ruta-b1b2-device"))).toBeNull();
  });

  test("cambiar de modo vuelve a ocultar una contraseña que se estaba viendo", async ({ page }) => {
    await page.goto("/entrar/");
    const ojo = page.locator("#verClave");
    await ojo.click();
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "text");
    await modo(page, "Crear cuenta");
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "password");
    await expect(ojo).toHaveAccessibleName("Mostrar contraseña");
    await expect(ojo).toHaveAttribute("aria-pressed", "false");
  });

  test("crear cuenta: título y pie propios, pide 10 caracteres en el cliente y luego crea", async ({ page }) => {
    await appDeMentira(page);
    await page.goto("/entrar/");
    await modo(page, "Crear cuenta");
    await expect(page.locator("h1")).toHaveText("Crea tu cuenta");
    await expect(page.locator("h1")).toBeFocused();
    await expect(page.locator("#lgo")).toHaveText("Crear cuenta");
    await expect(page.locator("#pie")).toHaveText(/¿Ya tienes cuenta\?\s*Entrar/);
    await expect(page.locator("#lclaveHint")).toContainText("Mínimo 10 caracteres");
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("autocomplete", "new-password");

    await page.getByLabel("Correo", { exact: true }).fill(CORREO);
    await page.getByLabel("Contraseña", { exact: true }).fill("corta");
    await page.locator("#lgo").click();
    await errorBajo(page, "Contraseña", "lclaveErr", "Usa al menos 10 caracteres");
    expect(enviadas).toEqual([]);

    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await expect(page.getByLabel("Contraseña", { exact: true })).not.toHaveAttribute("aria-invalid", "true");
    await page.locator("#lgo").click();
    await page.waitForURL((u) => u.hash === "#auth=" + TOKEN);
    expect(enviadas).toEqual([{ ruta: "register", cuerpo: { email: CORREO, password: CLAVE }, dispositivo: undefined }]);
  });

  test("sin contraseña: la pide sin llamar al servidor", async ({ page }) => {
    await page.goto("/entrar/");
    await page.getByLabel("Correo", { exact: true }).fill(CORREO);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await errorBajo(page, "Contraseña", "lclaveErr", "Escribe tu contraseña.");
    expect(enviadas).toEqual([]);
  });

  test("correo sin dominio: error bajo el correo", async ({ page }) => {
    await page.goto("/entrar/");
    await page.getByLabel("Correo", { exact: true }).fill("ana@correo");
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await errorBajo(page, "Correo", "lmailErr", "Falta el dominio completo");
    await expect(page.getByLabel("Correo", { exact: true })).toHaveValue("ana@correo");
  });

  test("mostrar y ocultar la contraseña", async ({ page }) => {
    await page.goto("/entrar/");
    const clave = page.getByLabel("Contraseña", { exact: true });
    const ver = page.getByRole("button", { name: "Mostrar contraseña" });
    await clave.fill(CLAVE);
    await expect(clave).toHaveAttribute("type", "password");
    await ver.click();
    await expect(clave).toHaveAttribute("type", "text");
    await expect(page.getByRole("button", { name: "Ocultar contraseña" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Ocultar contraseña" }).click();
    await expect(clave).toHaveAttribute("type", "password");
    await expect(page.getByRole("button", { name: "Mostrar contraseña" })).toHaveAttribute("aria-pressed", "false");
  });

  test("entrar sin contraseña: sin campo de contraseña, con el aviso de qué pasa con ella y vuelta atrás", async ({ page }) => {
    await page.goto("/entrar/");
    await modo(page, "Entrar sin contraseña");
    await expect(page.locator("h1")).toBeFocused();
    await expect(page.getByLabel("Contraseña", { exact: true })).toBeHidden();
    await expect(page.locator("#lmailHint")).toContainText("deja de valer");
    await expect(page.getByRole("button", { name: "Enviarme el enlace" })).toBeVisible();
    await page.locator("#cambiarModo").click();
    await expect(page.locator("h1")).toHaveText("Entra a tu cuenta");
    await expect(page.getByLabel("Contraseña", { exact: true })).toBeVisible();
  });

  test("cambiar de modo borra los errores pero no lo escrito", async ({ page }) => {
    await page.goto("/entrar/");
    await page.getByLabel("Correo", { exact: true }).fill(CORREO);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.locator("#lclaveErr")).toBeVisible();
    await modo(page, "Crear cuenta");
    await expect(page.locator("#lclaveErr")).toBeHidden();
    await expect(page.getByLabel("Correo", { exact: true })).toHaveValue(CORREO);
  });

  test("320 px: sin scroll horizontal y controles de 44 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/entrar/");
    await sinScrollHorizontal(page);
    for (const n of [page.locator("#cambiarModo"), page.locator("#aEnlace"), page.getByRole("button", { name: "Mostrar contraseña" }), page.getByLabel("Contraseña", { exact: true })]) {
      const caja = await n.boundingBox();
      expect(caja!.height).toBeGreaterThanOrEqual(44);
      expect(caja!.width).toBeGreaterThanOrEqual(44);
    }
  });
});

for (const [nombre, ruta, respuesta, etiqueta, idError, texto] of [
  ["401 invalid_credentials", "login", error(401, "invalid_credentials"), "Contraseña", "lclaveErr", "Correo o contraseña incorrectos"],
  ["429 too_many_attempts", "login", error(429, "too_many_attempts"), "Contraseña", "lclaveErr", "Demasiados intentos"],
  ["403 account_blocked", "login", error(403, "account_blocked"), "Contraseña", "lclaveErr", "bloqueada"],
  ["409 email_taken", "register", error(409, "email_taken"), "Correo", "lmailErr", "Ya hay una cuenta con ese correo"],
  ["422 bad_password", "register", error(422, "bad_password", "Usa como mucho 128 caracteres."), "Contraseña", "lclaveErr", "Usa como mucho 128 caracteres."],
] as const) {
  test.describe(nombre, () => {
    test.use({ manejadores: ruta === "login" ? con(respuesta) : con(ok, respuesta) });
    test(`${nombre}: mensaje bajo su campo, nada se vacía y el botón vuelve`, async ({ page }) => {
      await page.goto("/entrar/");
      if (ruta === "register") await modo(page, "Crear cuenta");
      await page.getByLabel("Correo", { exact: true }).fill(CORREO);
      await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
      await page.locator("#lgo").click();
      await errorBajo(page, etiqueta, idError, texto);
      await expect(page.getByLabel("Correo", { exact: true })).toHaveValue(CORREO);
      await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue(CLAVE);
      await expect(page.locator("#lgo")).toBeEnabled();
      await expect(page.locator("#lgo")).not.toHaveAttribute("aria-busy", "true");
    });
  });
}

test.describe("sin red al entrar", () => {
  test.use({ manejadores: { "GET /api/auth/session": sesionConCuentas } });
  test("dice que hace falta conexión", async ({ page }) => {
    await page.goto("/entrar/");
    await page.route("**/api/auth/login", (r) => r.abort("internetdisconnected"));
    await page.getByLabel("Correo", { exact: true }).fill(CORREO);
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await errorBajo(page, "Correo", "lmailErr", "Sin conexión");
  });
});

test.describe("cuentas apagadas", () => {
  test("todo el formulario desactivado", async ({ page }) => {
    await page.goto("/entrar/");
    await expect(page.getByText("La entrada no está disponible ahora.")).toBeVisible();
    for (const n of [page.getByLabel("Correo", { exact: true }), page.getByLabel("Contraseña", { exact: true }), page.locator("#lgo"), page.locator("#cambiarModo"), page.locator("#aEnlace")]) {
      await expect(n).toBeDisabled();
    }
  });
});
