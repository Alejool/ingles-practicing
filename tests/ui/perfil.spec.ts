import type { Page } from "@playwright/test";

import { test, expect } from "./fixtures.ts";
import type { Manejador, Manejadores, Respuesta } from "./fake-api.ts";
import { sinScrollHorizontal } from "./util/layout.ts";

/**
 * Mi perfil (cuenta-y-perfil 5.3; AC-16 a AC-18): ver y editar con todos sus
 * estados, cada campo explicado, resumen local rotulado y la primera entrada sin
 * perfil abre la vista.
 */

const CORREO = "ana@correo.com";
const PERFIL = {
  displayName: "Ana", goal: "b2_first", examDate: "2027-06-12", targetLevel: "B2",
  minutesPerDay: 45, daysPerWeek: 5, updatedAt: "2026-11-18T09:00:00.000Z",
};

/** Estado local de alguien que ya estudia aquí (sin onboarding) con estadísticas. */
const ESTADO = {
  onboarded: true,
  track: "b1b2",
  tracks: { b1b2: { stats: { gram: { ok: 8, n: 10 }, vocab: { ok: 4, n: 10 }, uoe: { ok: 3, n: 10 }, read: { ok: 6, n: 10 } } } },
};

let guardados: unknown[] = [];

function conPerfil(leer: Manejador, guardar: Manejador = (r) => { guardados.push(r.postDataJSON()); return { status: 200, body: { profile: { ...r.postDataJSON(), updatedAt: "2026-11-18T10:30:00.000Z" } } }; }): Manejadores {
  return {
    "GET /api/auth/session": () => ({ status: 200, body: { user: { email: CORREO }, quota: null, accounts: true } }),
    "PUT /api/progress": () => ({ status: 200, body: { version: 1, updatedAt: "2026-11-18T09:00:00.000Z" } }),
    "POST /api/pulse": () => ({ status: 200, body: { ok: true } }),
    "GET /api/profile": leer,
    "PUT /api/profile": guardar,
  };
}

const sinPerfil: Manejador = () => ({ status: 200, body: { profile: null } });
const conUno: Manejador = () => ({ status: 200, body: { profile: PERFIL } });

async function entrar(page: Page, estado: unknown = ESTADO, hash = "#perfil"): Promise<void> {
  await page.addInitScript(([e]) => {
    if (!sessionStorage.getItem("semilla-perfil")) {
      localStorage.setItem("ruta-b1b2-session", "tok-perfil");
      localStorage.setItem("ruta-b1b2-v1", e);
      sessionStorage.setItem("semilla-perfil", "1");
    }
  }, [JSON.stringify(estado)] as const);
  await page.goto("/" + hash);
  await expect(page.locator("body.listo")).toHaveCount(1);
}

const vista = (page: Page) => page.locator("#v-perfil");

test.beforeEach(() => { guardados = []; });

test.describe("sin perfil todavía", () => {
  test.use({ manejadores: conPerfil(sinPerfil) });

  test("estado vacío explicado, campos con su ayuda y guardar → guardando → guardado", async ({ page }) => {
    await entrar(page);
    await expect(vista(page).getByRole("heading", { name: "Mi perfil", level: 1 })).toBeVisible();
    await expect(vista(page).locator("#perfilVacio")).toContainText("Aún no has completado tu perfil");
    await expect(page.locator("#pfObjetivoAyuda")).toContainText("ordena tu plan");
    for (const etiqueta of ["Cómo quieres que te llamemos", "Tu objetivo", "Fecha de examen (opcional)", "Minutos al día", "Días por semana"]) {
      const campo = vista(page).getByLabel(etiqueta, { exact: true });
      await expect(campo, etiqueta).toBeVisible();
      await expect(campo, etiqueta).toHaveAttribute("aria-describedby", /Ayuda/);
    }
    await expect(vista(page).getByRole("radio", { name: "B2" })).toBeVisible();

    await vista(page).getByLabel("Cómo quieres que te llamemos", { exact: true }).fill("Ana");
    await vista(page).getByLabel("Tu objetivo", { exact: true }).selectOption("b2_first");
    await vista(page).getByLabel("Fecha de examen (opcional)", { exact: true }).fill("2027-06-12");
    await vista(page).getByRole("radio", { name: "B2" }).check();
    await vista(page).getByLabel("Minutos al día", { exact: true }).fill("45");
    await vista(page).getByLabel("Días por semana", { exact: true }).fill("5");
    await vista(page).getByRole("button", { name: "Guardar mi perfil" }).click();

    await expect(page.locator("#perfilGuardado")).toContainText("Guardado");
    expect(guardados).toEqual([{ displayName: "Ana", goal: "b2_first", examDate: "2027-06-12", targetLevel: "B2", minutesPerDay: 45, daysPerWeek: 5 }]);
    await expect(vista(page).locator("#perfilVacio")).toBeHidden();
  });

  test("errores del cliente: bajo su campo, foco en el primero y sin petición", async ({ page }) => {
    await entrar(page);
    await vista(page).getByLabel("Minutos al día", { exact: true }).fill("500");
    await vista(page).getByRole("button", { name: "Guardar mi perfil" }).click();
    const nombre = vista(page).getByLabel("Cómo quieres que te llamemos", { exact: true });
    await expect(nombre).toHaveAttribute("aria-invalid", "true");
    await expect(nombre).toHaveAttribute("aria-describedby", /pfNombreErr/);
    await expect(nombre).toBeFocused();
    await expect(page.locator("#pfNombreErr")).toContainText("Escribe cómo quieres que te llamemos.");
    await expect(page.locator("#pfMinutosErr")).toContainText("Los minutos al día van de 10 a 180.");
    expect(guardados).toEqual([]);
  });

  test("la fecha de examen de «Qué examen» se propone como valor inicial", async ({ page }) => {
    await entrar(page, { ...ESTADO, examDate: "2027-05-20" });
    await expect(vista(page).getByLabel("Fecha de examen (opcional)", { exact: true })).toHaveValue("2027-05-20");
  });

  test("primera entrada sin perfil: abre Mi perfil con la invitación y «Más tarde» lleva al panel", async ({ page }) => {
    await entrar(page, ESTADO, "");
    await expect(vista(page)).toBeVisible();
    await expect(page.locator("#perfilAviso")).toContainText("Completa tu perfil");
    await page.getByRole("button", { name: "Más tarde" }).click();
    await expect(page.locator("#v-panel")).toBeVisible();
  });

  test("320 px sin scroll horizontal y controles de 44 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await entrar(page);
    await sinScrollHorizontal(page);
    for (const n of [vista(page).getByRole("button", { name: "Guardar mi perfil" }), vista(page).getByLabel("Días por semana", { exact: true }), vista(page).getByRole("radio", { name: "C1" }).locator("..")]) {
      expect((await n.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("con perfil", () => {
  test.use({ manejadores: conPerfil(conUno) });

  test("carga lo guardado y no invita a completarlo", async ({ page }) => {
    await entrar(page);
    await expect(vista(page).getByLabel("Cómo quieres que te llamemos", { exact: true })).toHaveValue("Ana");
    await expect(vista(page).getByLabel("Tu objetivo", { exact: true })).toHaveValue("b2_first");
    await expect(vista(page).getByRole("radio", { name: "B2" })).toBeChecked();
    await expect(vista(page).getByLabel("Minutos al día", { exact: true })).toHaveValue("45");
    await expect(page.locator("#perfilAviso")).toBeHidden();
    await expect(vista(page).locator("#perfilVacio")).toBeHidden();
  });

  test("resumen local rotulado: nivel, días, racha y las tres áreas más débiles", async ({ page }) => {
    await entrar(page);
    const resumen = page.locator("#perfilResumen");
    await expect(resumen.getByRole("heading", { name: "Lo que la app sabe de ti" })).toBeVisible();
    await expect(resumen).toContainText("Calculado en este dispositivo");
    await expect(resumen).toContainText("Sin estimar");
    await expect(resumen).toContainText("0 de 120");
    const debiles = resumen.locator("#perfilDebiles li");
    await expect(debiles).toHaveCount(3);
    await expect(debiles.nth(0)).toContainText("Use of English");
    await expect(debiles.nth(0)).toContainText("30 %");
    await expect(debiles.nth(1)).toContainText("Vocabulario");
  });

  test("abrir la app en otra vista no lleva a Mi perfil", async ({ page }) => {
    await entrar(page, ESTADO, "#plan");
    await expect(page.locator("#v-plan")).toBeVisible();
  });
});

test.describe("error del servidor al guardar un campo", () => {
  test.use({
    manejadores: conPerfil(conUno, (): Respuesta => ({ status: 422, body: { error: { code: "bad_profile", message: "La fecha de examen tiene que estar entre 2000 y 2100.", field: "examDate" } } })),
  });
  test("marca ese campo y conserva lo escrito", async ({ page }) => {
    await entrar(page);
    await vista(page).getByRole("button", { name: "Guardar mi perfil" }).click();
    const fecha = vista(page).getByLabel("Fecha de examen (opcional)", { exact: true });
    await expect(fecha).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#pfFechaErr")).toContainText("entre 2000 y 2100");
    await expect(fecha).toHaveValue("2027-06-12");
    await expect(page.locator("#perfilGuardado")).not.toContainText("Guardado");
  });
});

test.describe("error de red al guardar", () => {
  test.use({ manejadores: conPerfil(conUno) });
  test("dice que no se guardó y deja reintentar", async ({ page }) => {
    await entrar(page);
    await page.route("**/api/profile", (r) => (r.request().method() === "PUT" ? r.abort("internetdisconnected") : r.fallback()));
    await vista(page).getByRole("button", { name: "Guardar mi perfil" }).click();
    await expect(page.locator("#perfilGuardado")).toContainText("No se pudo guardar");
    await expect(vista(page).getByRole("button", { name: "Guardar mi perfil" })).toBeEnabled();
  });
});

test.describe("error al cargar", () => {
  let falla = true;
  test.use({ manejadores: conPerfil((): Respuesta => (falla ? { status: 500, body: { error: { code: "server_error", message: "Error interno" } } } : { status: 200, body: { profile: PERFIL } })) });
  test.beforeEach(() => { falla = true; });
  test("mensaje con «Reintentar» que vuelve a pedirlo", async ({ page }) => {
    await entrar(page);
    await expect(page.locator("#perfilError")).toContainText("No se pudo cargar tu perfil");
    await expect(vista(page).locator("#perfilForm")).toBeHidden();
    falla = false;
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(vista(page).getByLabel("Cómo quieres que te llamemos", { exact: true })).toHaveValue("Ana");
    await expect(page.locator("#perfilError")).toBeHidden();
  });
});

test.describe("cargando", () => {
  test.use({ manejadores: conPerfil(conUno) });
  test("mientras llega, lo dice", async ({ page }) => {
    let soltar: () => void = () => {};
    const espera = new Promise<void>((r) => { soltar = r; });
    await page.route("**/api/profile", async (r) => { await espera; await r.fallback(); });
    await entrar(page);
    await expect(page.locator("#perfilCargando")).toContainText("Cargando tu perfil");
    soltar();
    await expect(page.locator("#perfilCargando")).toBeHidden();
    await expect(vista(page).getByLabel("Cómo quieres que te llamemos", { exact: true })).toHaveValue("Ana");
  });
});

test.describe("cambio de sesión (revisión 2026-11-19)", () => {
  test.use({
    manejadores: {
      ...conPerfil(conUno),
      "POST /api/auth/session": () => ({ status: 200, body: { ok: true } }),
    },
  });
  test("tras cerrar sesión, Mi perfil no enseña el perfil de antes", async ({ page }) => {
    await entrar(page);
    await expect(vista(page).getByLabel("Cómo quieres que te llamemos", { exact: true })).toHaveValue("Ana");
    await page.evaluate(() => { location.hash = "cuenta"; });
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page.getByText("Sesión cerrada").first()).toBeVisible();
    await page.evaluate(() => { location.hash = "perfil"; });
    await expect(page.locator("#perfilSinSesion")).toBeVisible();
    await expect(vista(page).locator("#perfilForm")).toBeHidden();
  });
});

test.describe("la comprobación de entrada no se traga los errores", () => {
  test.use({ manejadores: conPerfil((): Respuesta => ({ status: 500, body: { error: { code: "server_error", message: "Error interno" } } })) });
  test("un 500 deja aviso en la consola y no cambia de vista", async ({ page }) => {
    const avisos: string[] = [];
    page.on("console", (m) => { if (m.type() === "warning") avisos.push(m.text()); });
    await entrar(page, ESTADO, "#plan");
    await expect.poll(() => avisos.join("\n")).toContain("[perfil] no se pudo comprobar el perfil: server_error");
    await expect(page.locator("#v-plan")).toBeVisible();
  });
});
