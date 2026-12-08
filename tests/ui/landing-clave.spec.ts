import type { Page, Request } from "@playwright/test";

import { test, expect } from "./fixtures.ts";
import type { Manejadores, Respuesta } from "./fake-api.ts";
import { sinScrollHorizontal } from "./util/layout.ts";

/**
 * Entrar y crear cuenta con contraseña desde la landing (cuenta-y-perfil 4.3;
 * AC-10, AC-11): tres modos, cada campo explicado, errores bajo su campo sin
 * vaciar, y la sesión entra en la app por `/#auth=<token>`.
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

async function modo(page: Page, nombre: "Entrar" | "Crear cuenta" | "Enlace por correo"): Promise<void> {
  await page.getByRole("radio", { name: nombre }).check();
}

async function errorBajo(page: Page, etiqueta: string, idError: string, texto: string | RegExp): Promise<void> {
  const campo = page.getByLabel(etiqueta, { exact: true });
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(campo).toHaveAttribute("aria-describedby", new RegExp(idError));
  await expect(page.locator("#" + idError)).toBeVisible();
  await expect(page.locator("#" + idError)).toHaveAttribute("role", "alert");
  await expect(page.locator("#" + idError)).toContainText(texto);
  await expect(campo).toBeFocused();
}

test.beforeEach(() => { enviadas = []; });

test.describe("con cuentas", () => {
  test.use({ manejadores: con() });

  test("por defecto «Entrar»: correo, contraseña y un único botón principal", async ({ page }) => {
    await page.goto("/bienvenida/");
    await expect(page.getByRole("radio", { name: "Entrar" })).toBeChecked();
    await expect(page.getByLabel("Contraseña", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("autocomplete", "current-password");
    await expect(page.getByRole("button", { name: "Entrar", exact: true })).toBeVisible();
    await expect(page.locator("#lclaveHint")).toContainText("La que elegiste al crear la cuenta");
  });

  test("entrar: manda correo y contraseña sin dispositivo y abre la app con la sesión", async ({ page }) => {
    await appDeMentira(page);
    await page.goto("/bienvenida/");
    await page.getByLabel("Tu correo").fill(CORREO);
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.waitForURL((u) => u.pathname === "/" && u.hash === "#auth=" + TOKEN);
    expect(enviadas).toEqual([{ ruta: "login", cuerpo: { email: CORREO, password: CLAVE }, dispositivo: undefined }]);
    expect(await page.evaluate(() => localStorage.getItem("ruta-b1b2-device"))).toBeNull();
  });

  test("crear cuenta: explica cada campo, pide 10 caracteres en el cliente y luego crea", async ({ page }) => {
    await appDeMentira(page);
    await page.goto("/bienvenida/");
    await modo(page, "Crear cuenta");
    await expect(page.locator("#modoTx")).toContainText("objetivo y tu ritmo");
    await expect(page.locator("#lmailHint")).toContainText("usuario para entrar");
    await expect(page.locator("#lclaveHint")).toContainText("Mínimo 10 caracteres");
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("autocomplete", "new-password");

    await page.getByLabel("Tu correo").fill(CORREO);
    await page.getByLabel("Contraseña", { exact: true }).fill("corta");
    await page.getByRole("button", { name: "Crear mi cuenta" }).click();
    await errorBajo(page, "Contraseña", "lclaveErr", "Usa al menos 10 caracteres");
    expect(enviadas).toEqual([]);

    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await expect(page.getByLabel("Contraseña", { exact: true })).not.toHaveAttribute("aria-invalid", "true");
    await page.getByRole("button", { name: "Crear mi cuenta" }).click();
    await page.waitForURL((u) => u.hash === "#auth=" + TOKEN);
    expect(enviadas).toEqual([{ ruta: "register", cuerpo: { email: CORREO, password: CLAVE }, dispositivo: undefined }]);
  });

  test("sin contraseña: la pide sin llamar al servidor", async ({ page }) => {
    await page.goto("/bienvenida/");
    await page.getByLabel("Tu correo").fill(CORREO);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await errorBajo(page, "Contraseña", "lclaveErr", "Escribe tu contraseña.");
    expect(enviadas).toEqual([]);
  });

  test("correo sin dominio: error bajo el correo", async ({ page }) => {
    await page.goto("/bienvenida/");
    await page.getByLabel("Tu correo").fill("ana@correo");
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await errorBajo(page, "Tu correo", "lmailErr", "Falta el dominio completo");
    await expect(page.getByLabel("Tu correo")).toHaveValue("ana@correo");
  });

  test("mostrar y ocultar la contraseña", async ({ page }) => {
    await page.goto("/bienvenida/");
    const clave = page.getByLabel("Contraseña", { exact: true });
    const ver = page.getByRole("button", { name: "Mostrar" });
    await clave.fill(CLAVE);
    await expect(clave).toHaveAttribute("type", "password");
    await ver.click();
    await expect(clave).toHaveAttribute("type", "text");
    await expect(page.getByRole("button", { name: "Ocultar" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Ocultar" }).click();
    await expect(clave).toHaveAttribute("type", "password");
  });

  test("enlace por correo: sin campo de contraseña y con el aviso de qué pasa con ella", async ({ page }) => {
    await page.goto("/bienvenida/");
    await modo(page, "Enlace por correo");
    await expect(page.getByLabel("Contraseña", { exact: true })).toBeHidden();
    await expect(page.locator("#modoTx")).toContainText("esa contraseña deja de valer");
    await expect(page.getByRole("button", { name: "Enviarme el enlace" })).toBeVisible();
  });

  test("cambiar de modo borra los errores pero no lo escrito", async ({ page }) => {
    await page.goto("/bienvenida/");
    await page.getByLabel("Tu correo").fill(CORREO);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.locator("#lclaveErr")).toBeVisible();
    await modo(page, "Crear cuenta");
    await expect(page.locator("#lclaveErr")).toBeHidden();
    await expect(page.getByLabel("Tu correo")).toHaveValue(CORREO);
  });

  test("320 px: sin scroll horizontal y controles de 44 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/bienvenida/");
    await sinScrollHorizontal(page);
    for (const n of [page.getByRole("radio", { name: "Crear cuenta" }).locator(".."), page.getByRole("button", { name: "Mostrar" }), page.getByLabel("Contraseña", { exact: true })]) {
      const caja = await n.boundingBox();
      expect(caja!.height).toBeGreaterThanOrEqual(44);
    }
  });
});

for (const [nombre, ruta, respuesta, etiqueta, idError, texto] of [
  ["401 invalid_credentials", "login", error(401, "invalid_credentials"), "Contraseña", "lclaveErr", "Correo o contraseña incorrectos"],
  ["429 too_many_attempts", "login", error(429, "too_many_attempts"), "Contraseña", "lclaveErr", "Demasiados intentos"],
  ["403 account_blocked", "login", error(403, "account_blocked"), "Contraseña", "lclaveErr", "bloqueada"],
  ["409 email_taken", "register", error(409, "email_taken"), "Tu correo", "lmailErr", "Ya hay una cuenta con ese correo"],
  ["422 bad_password", "register", error(422, "bad_password", "Usa como mucho 128 caracteres."), "Contraseña", "lclaveErr", "Usa como mucho 128 caracteres."],
] as const) {
  test.describe(nombre, () => {
    test.use({ manejadores: ruta === "login" ? con(respuesta) : con(ok, respuesta) });
    test(`${nombre}: mensaje bajo su campo, nada se vacía y el botón vuelve`, async ({ page }) => {
      await page.goto("/bienvenida/");
      if (ruta === "register") await modo(page, "Crear cuenta");
      await page.getByLabel("Tu correo").fill(CORREO);
      await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
      await page.locator("#lgo").click();
      await errorBajo(page, etiqueta, idError, texto);
      await expect(page.getByLabel("Tu correo")).toHaveValue(CORREO);
      await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue(CLAVE);
      await expect(page.locator("#lgo")).toBeEnabled();
      await expect(page.locator("#lgo")).not.toHaveAttribute("aria-busy", "true");
    });
  });
}

test.describe("sin red al entrar", () => {
  test.use({ manejadores: { "GET /api/auth/session": sesionConCuentas } });
  test("dice que hace falta conexión", async ({ page }) => {
    await page.goto("/bienvenida/");
    await page.route("**/api/auth/login", (r) => r.abort("internetdisconnected"));
    await page.getByLabel("Tu correo").fill(CORREO);
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await errorBajo(page, "Tu correo", "lmailErr", "Sin conexión");
  });
});

test.describe("cuentas apagadas", () => {
  test("todo el formulario desactivado", async ({ page }) => {
    await page.goto("/bienvenida/");
    await expect(page.getByText("La entrada no está disponible ahora.")).toBeVisible();
    for (const n of [page.getByLabel("Tu correo"), page.getByLabel("Contraseña", { exact: true }), page.locator("#lgo"), page.getByRole("radio", { name: "Crear cuenta" })]) {
      await expect(n).toBeDisabled();
    }
  });
});
