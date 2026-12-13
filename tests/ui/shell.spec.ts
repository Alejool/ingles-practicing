import type { Page } from "@playwright/test";

import { test, expect, TEMAS } from "./fixtures.ts";
import { contrasteDeNodo } from "./util/contraste.ts";
import { focoEnH1 } from "./util/foco.ts";
import { dianas44, sinScrollHorizontal } from "./util/layout.ts";

/**
 * Barra superior, menú de la cuenta, panel del Tutor y barra inferior del móvil
 * (rediseno-limpio 4.8, 4.10, 4.12 y 4.14; AC-N9, AC-N11 a AC-N15, AC-N18 a AC-N22).
 */

const CORREO = "lucia.gomez.con.un.correo.larguisimo@instituto-de-ejemplo.com";
const PERFIL = {
  displayName: "Lucía", goal: "b2_first", examDate: null, targetLevel: "B2",
  minutesPerDay: 30, daysPerWeek: 5, updatedAt: "2026-12-08T09:00:00.000Z",
};
let sesion: { email: string } | null = { email: CORREO };
let perfil: typeof PERFIL | null = PERFIL;

test.beforeEach(() => { sesion = { email: CORREO }; perfil = PERFIL; });
test.use({
  progresoReal: true,
  manejadores: {
    "GET /api/auth/session": () => ({ status: 200, body: { user: sesion, quota: null, accounts: true } }),
    "POST /api/auth/session": () => { sesion = null; return { status: 200, body: { ok: true } }; },
    "PUT /api/progress": () => ({ status: 200, body: { version: 1, updatedAt: "2026-12-08T09:00:00.000Z" } }),
    "GET /api/profile": () => ({ status: 200, body: { profile: perfil } }),
  },
});

async function abrir(page: Page, hash = "#hoy"): Promise<void> {
  await page.addInitScript(() => { if (location.protocol === "http:") localStorage.setItem("ruta-b1b2-session", "tok-shell"); });
  await page.goto("about:blank");
  await page.goto("/" + hash);
  await expect(page.locator("body.listo")).toHaveCount(1);
}

const cabecera = (page: Page) => page.getByRole("banner");
const avatar = (page: Page) => page.getByRole("button", { name: /^Menú de la cuenta/ });
const menu = (page: Page) => page.getByRole("menu", { name: "Cuenta" });
const opcion = (page: Page, n: string | RegExp) => menu(page).getByRole("menuitem", { name: n });
const tutorBtn = (page: Page) => cabecera(page).getByRole("button", { name: "Tutor", exact: true });

test.describe("barra superior (las tres anchuras)", () => {
  test("una línea: nombre de la vista y Tutor, tema y cuenta en ese orden", async ({ page }) => {
    await abrir(page, "#vocab");
    await expect(cabecera(page).locator(".miga")).toContainText("Vocabulario");
    const nombres = await cabecera(page).locator("button:visible").evaluateAll((bs) =>
      bs.map((b) => b.getAttribute("aria-label") ?? b.textContent!.trim()));
    expect(nombres).toHaveLength(3);
    expect(nombres.slice(0, 2)).toEqual(["Tutor", "Tema"]);
    expect(nombres[2]).toBe("Menú de la cuenta, " + CORREO);
    expect((await cabecera(page).boundingBox())!.height).toBeLessThanOrEqual(72);
    await dianas44(page, "header.sup button");
    await sinScrollHorizontal(page);
    await page.evaluate(() => { location.hash = "perfil"; });
    await expect(cabecera(page).locator(".miga")).toHaveText("Mi perfil");
  });

  test("cuenta: inicial, cabecera con nombre y correo, teclado completo y cierre", async ({ page }) => {
    await abrir(page);
    const b = avatar(page);
    await expect(b).toHaveAttribute("aria-haspopup", "menu");
    await expect(b).toHaveText("L");
    await b.focus();
    await page.keyboard.press("Enter");
    await expect(b).toHaveAttribute("aria-expanded", "true");
    await expect(menu(page)).toContainText("Lucía");
    await expect(menu(page)).toContainText(CORREO);
    await expect(menu(page)).toBeInViewport({ ratio: 1 });
    await sinScrollHorizontal(page);
    await dianas44(page, "#menuCuenta [role=menuitem]");

    const items = menu(page).getByRole("menuitem");
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(opcion(page, "Cerrar sesión")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("End");
    await expect(opcion(page, "Cerrar sesión")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu(page)).toBeHidden();
    await expect(b).toBeFocused();

    await b.click();
    await opcion(page, "Ajustes").click();
    await expect(menu(page)).toBeHidden();
    await expect(page).toHaveURL(/#ajustes$/);
    await focoEnH1(page);

    await b.click();
    await page.mouse.click(4, page.viewportSize()!.height / 2);
    await expect(menu(page)).toBeHidden();
  });

  test("Cerrar sesión cierra de verdad y la cuenta queda sin inicial ni correo", async ({ page }) => {
    await abrir(page);
    await expect(avatar(page)).toHaveText("L");
    await avatar(page).click();
    await opcion(page, "Cerrar sesión").click();
    await expect(page.locator("#anuncio")).toHaveText("Sesión cerrada");
    expect(await page.evaluate(() => localStorage.getItem("ruta-b1b2-session"))).toBeNull();
    await page.addInitScript(() => localStorage.removeItem("ruta-b1b2-session"));
    await expect(avatar(page)).toHaveAccessibleName("Menú de la cuenta");
    await expect(avatar(page).locator("svg")).toBeVisible();
    await avatar(page).click();
    await expect(opcion(page, "Cerrar sesión")).toHaveCount(0);
  });

  test("sin perfil la inicial sale del correo", async ({ page }) => {
    perfil = null;
    sesion = { email: "ana@correo.com" };
    await abrir(page);
    await expect(avatar(page)).toHaveText("A");
  });
});

test.describe("escritorio", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "escritorio", "solo escritorio"));

  test("miga con grupo; sin barra inferior ni entradas de móvil en el menú", async ({ page }) => {
    await abrir(page, "#vocab");
    await expect(cabecera(page).locator(".miga")).toHaveText("Destrezas / Vocabulario");
    await expect(page.getByRole("navigation", { name: "Secciones" })).toBeHidden();
    await avatar(page).click();
    await expect(menu(page).getByRole("menuitem")).toHaveText(["Mi perfil", "Cuenta", "Ajustes", "Cerrar sesión"]);
  });

  test("Tutor: panel no modal en cualquier vista; foco al campo, Escape y Cerrar devuelven el foco", async ({ page }) => {
    await abrir(page, "#writing");
    const b = tutorBtn(page);
    await expect(b).toHaveAttribute("aria-expanded", "false");
    await b.click();
    const panel = page.getByRole("complementary", { name: "Tutor" });
    await expect(panel).toBeVisible();
    await expect(b).toHaveAttribute("aria-expanded", "true");
    await expect(b).toHaveAttribute("aria-controls", (await panel.getAttribute("id"))!);
    await expect(page.locator("#chatIn")).toBeFocused();
    await expect(page).toHaveURL(/#writing$/);
    const ancho = (await panel.boundingBox())!.width;
    expect(ancho).toBeGreaterThanOrEqual(360);
    expect(ancho).toBeLessThanOrEqual(400);
    // A 1440 px empuja: el contenido no queda debajo.
    const [main, caja] = [await page.locator("#main").boundingBox(), await panel.boundingBox()];
    expect(main!.x + main!.width).toBeLessThanOrEqual(caja!.x + 1);
    await sinScrollHorizontal(page);
    // No modal: se navega con el panel abierto y lo escrito sigue ahí.
    await page.locator("#chatIn").fill("I have been waiting");
    await page.locator('#nav a[data-go="hoy"]').click();
    await expect(panel).toBeVisible();
    await expect(page.locator("#chatIn")).toHaveValue("I have been waiting");

    await page.locator("#chatIn").focus();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(b).toBeFocused();
    await b.click();
    await page.getByRole("button", { name: "Cerrar tutor" }).click();
    await expect(panel).toBeHidden();
    await expect(b).toBeFocused();
  });

  test("/#tutor abre Hoy con el panel; al estrechar la ventana pasa a modal sin perder lo escrito", async ({ page }) => {
    await abrir(page, "#tutor");
    await expect(page).toHaveURL(/#hoy$/);
    await expect(page.getByRole("complementary", { name: "Tutor" })).toBeVisible();
    await page.locator("#chatIn").fill("hello");
    await page.setViewportSize({ width: 700, height: 800 });
    await expect(page.getByRole("dialog", { name: "Tutor" })).toBeVisible();
    await expect(page.locator("#chatIn")).toHaveValue("hello");
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.getByRole("complementary", { name: "Tutor" })).toBeVisible();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });
});

test.describe("móvil", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "escritorio", "anchuras de móvil"));
  const barra = (page: Page) => page.getByRole("navigation", { name: "Secciones" });
  const hoja = (page: Page, n: string) => page.getByRole("dialog", { name: n });

  for (const tema of TEMAS) test.describe(`tema ${tema}`, () => {
    test.use({ tema });

    test("sin lateral; cuatro secciones en una línea, la actual marcada con forma", async ({ page }) => {
      await abrir(page, "#vocab");
      await expect(page.locator("#rail")).toBeHidden();
      const bs = barra(page).locator("a, button");
      await expect(bs.locator(".lbl")).toHaveText(["Hoy", "Destrezas", "Práctica", "Progreso"]);
      await dianas44(page, "nav.barra :is(a, button)");
      for (const t of await bs.locator(".lbl").all()) {
        expect(await t.evaluate((n) => [n.scrollWidth <= n.clientWidth, n.getClientRects().length])).toEqual([true, 1]);
      }
      const actual = barra(page).locator('[aria-current="page"]');
      await expect(actual.locator(".lbl")).toHaveText("Destrezas");
      expect(await actual.evaluate((n) => getComputedStyle(n, "::before").height)).toBe("2px");
      expect((await contrasteDeNodo(actual.locator(".lbl"))).ratio).toBeGreaterThanOrEqual(4.5);
      expect((await contrasteDeNodo(bs.first().locator(".lbl"))).ratio).toBeGreaterThanOrEqual(4.5);
      await sinScrollHorizontal(page);
    });

    test("hoja de grupo: foco en el ítem actual; Escape y velo devuelven el foco; elegir navega", async ({ page }) => {
      await abrir(page, "#vocab");
      const b = barra(page).getByRole("button", { name: "Destrezas" });
      await b.click();
      const h = hoja(page, "Destrezas");
      await expect(h).toBeVisible();
      await expect(h.getByRole("link", { name: "Vocabulario" })).toBeFocused();
      await expect(h.getByRole("link", { name: "Vocabulario" })).toHaveAttribute("aria-current", "page");
      await expect(h.getByRole("link")).toHaveCount(5);
      expect(await h.evaluate((n) => n.getBoundingClientRect().width)).toBe(page.viewportSize()!.width);
      await dianas44(page, "dialog[open] :is(a, button)");
      await sinScrollHorizontal(page);
      await page.keyboard.press("Escape");
      await expect(h).toHaveCount(0);
      await expect(b).toBeFocused();

      await b.click();
      await page.mouse.click(100, 20);
      await expect(h).toHaveCount(0);
      await expect(b).toBeFocused();

      await b.click();
      await h.getByRole("link", { name: "Writing" }).click();
      await expect(h).toHaveCount(0);
      await expect(page).toHaveURL(/#writing$/);
      await focoEnH1(page);
    });

    test("el menú de la cuenta añade la ruta y Recursos; el selector devuelve el foco", async ({ page }) => {
      await abrir(page);
      await avatar(page).click();
      await expect(menu(page).getByRole("menuitem")).toHaveText([/^Cambiar de ruta\s*B1 → B2$/, "Recursos", "Mi perfil", "Cuenta", "Ajustes", "Cerrar sesión"]);
      await opcion(page, /^Cambiar de ruta/).click();
      const dlg = page.getByRole("dialog", { name: "Elige tu ruta" });
      await expect(dlg).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dlg).toHaveCount(0);
      await expect(avatar(page)).toBeFocused();
    });

    test("Tutor: modal a pantalla completa con foco en el campo; Escape lo cierra", async ({ page }) => {
      await abrir(page, "#vocab");
      await tutorBtn(page).click();
      const d = page.getByRole("dialog", { name: "Tutor" });
      await expect(d).toBeVisible();
      const [caja, vista] = [(await d.boundingBox())!, page.viewportSize()!];
      expect([Math.round(caja.width), Math.round(caja.height)]).toEqual([vista.width, vista.height]);
      await expect(page.locator("#chatIn")).toBeFocused();
      await dianas44(page, "dialog[open] button");
      await sinScrollHorizontal(page);
      await page.keyboard.press("Escape");
      await expect(d).toBeHidden();
      await expect(tutorBtn(page)).toBeFocused();
    });
  });

  test("lo último de la vista no queda bajo la barra, y durante una tanda la barra se quita", async ({ page }) => {
    await abrir(page, "#hoy");
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const [fin, tope] = await page.evaluate(() => [
      document.querySelector(".view.on")!.getBoundingClientRect().bottom,
      document.querySelector("nav.barra")!.getBoundingClientRect().top,
    ]);
    expect(fin).toBeLessThanOrEqual(tope);
    await page.evaluate(() => document.body.classList.add("sesion-activa"));
    await expect(barra(page)).toBeHidden();
    await expect(cabecera(page)).toBeHidden();
  });

  test("el título de Hoy se ve nada más entrar", async ({ page }) => {
    await abrir(page, "#hoy");
    expect((await page.locator("#t-hoy").boundingBox())!.y).toBeLessThan(160);
  });
});

test("con movimiento reducido nada se anima (AC-N21)", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrir(page);
  const duracion = (sel: string) => page.locator(sel).evaluate((n) => getComputedStyle(n).animationDuration);
  await avatar(page).click();
  expect(await duracion("#menuCuenta")).toBe("0s");
  await page.keyboard.press("Escape");
  if (info.project.name === "escritorio") return;
  await page.getByRole("navigation", { name: "Secciones" }).getByRole("button", { name: "Destrezas" }).click();
  expect(await duracion("dialog.dlg-abajo")).toBe("0s");
});
