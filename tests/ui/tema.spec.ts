import type { Page } from "@playwright/test";

import { test, expect, CLAVE_ESTADO } from "./fixtures.ts";
import { sinScrollHorizontal } from "./util/layout.ts";

/**
 * Botón de tema y cuatro temas (rediseno-limpio 4t.4, AC-58 a AC-63; decisión
 * del dueño 2026-12-09). En la app (alumno ficticio), /bienvenida/ y /entrar/.
 * Sin la opción `tema` del fixture: aquí el tema lo elige el propio test.
 */

const CLAVE_TEMA = "ruta-b1b2-tema";
const OPCIONES = ["Oscuro", "Claro", "Automático", "Lectura cálida"] as const;
/** Papel que debe quedar en `data-theme` con el sistema en claro (así Automático ≠ Oscuro). */
const PAPEL: Record<(typeof OPCIONES)[number], string> = {
  Oscuro: "dark", Claro: "light", Automático: "light", "Lectura cálida": "sepia",
};

type Pagina = { nombre: string; ruta: string; listo: (page: Page) => Promise<void> };
const APP: Pagina = { nombre: "app", ruta: "/#hoy", listo: (page) => expect(page.locator("body.listo")).toHaveCount(1) };
const PUBLICAS: Pagina[] = [
  { nombre: "bienvenida", ruta: "/bienvenida/", listo: (page) => expect(page.locator("h1")).toBeVisible() },
  { nombre: "entrar", ruta: "/entrar/", listo: (page) => expect(page.locator("h1")).toBeVisible() },
];

const boton = (page: Page) => page.getByRole("button", { name: "Tema", exact: true });
const menu = (page: Page) => page.getByRole("menu", { name: "Tema" });
const opcion = (page: Page, nombre: string) => menu(page).getByRole("menuitemradio", { name: nombre, exact: true });

/** `data-theme` en el momento en que el parser crea <body>: antes de cualquier módulo (AC-59). */
async function vigilarPrimerPintado(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __temaAlBody?: string | null };
    new MutationObserver((_, o) => {
      if (!document.body) return;
      w.__temaAlBody = document.documentElement.getAttribute("data-theme");
      o.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
}
const temaAlBody = (page: Page) => page.evaluate(() => (window as unknown as { __temaAlBody?: string | null }).__temaAlBody);

async function abrir(page: Page, p: Pagina): Promise<void> {
  await page.goto("about:blank");
  await page.goto(p.ruta);
  await p.listo(page);
}

async function elegir(page: Page, nombre: string): Promise<void> {
  await boton(page).click();
  await expect(menu(page)).toBeVisible();
  await opcion(page, nombre).click();
  await expect(menu(page)).toBeHidden();
}

/** `theme-color` sigue al papel efectivo (AC-63). */
async function barraSigueAlPapel(page: Page): Promise<void> {
  const { meta, papel } = await page.evaluate(() => ({
    meta: [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => (m as HTMLMetaElement).content),
    papel: getComputedStyle(document.documentElement).getPropertyValue("--paper").trim(),
  }));
  expect(meta).toEqual([papel]);
}

function casos(p: Pagina): void {
  test("botón de 44 px con menú de cuatro opciones; abre con el foco en la marcada", async ({ page }) => {
    await abrir(page, p);
    const b = boton(page);
    await expect(b).toBeVisible();
    await expect(b).toHaveAttribute("aria-haspopup", "menu");
    await expect(b).toHaveAttribute("aria-expanded", "false");
    const caja = await b.boundingBox();
    expect(caja!.width).toBeGreaterThanOrEqual(44);
    expect(caja!.height).toBeGreaterThanOrEqual(44);
    await expect(menu(page)).toBeHidden();

    await b.click();
    await expect(b).toHaveAttribute("aria-expanded", "true");
    await expect(menu(page)).toBeVisible();
    await expect(b).toHaveAttribute("aria-controls", (await menu(page).getAttribute("id"))!);
    await expect(menu(page).getByRole("menuitemradio")).toHaveText([...OPCIONES]);
    // Sin elección se marca Oscuro, el predeterminado (AC-51).
    await expect(opcion(page, "Oscuro")).toHaveAttribute("aria-checked", "true");
    await expect(menu(page).locator('[aria-checked="true"]')).toHaveCount(1);
    await expect(opcion(page, "Oscuro")).toBeFocused();
  });

  test("teclado: flechas con vuelta, Inicio/Fin, Escape devuelve el foco; Tab y clic fuera cierran", async ({ page }) => {
    await abrir(page, p);
    await boton(page).focus();
    await page.keyboard.press("Enter");
    await expect(opcion(page, "Oscuro")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(opcion(page, "Lectura cálida")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(opcion(page, "Oscuro")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(opcion(page, "Claro")).toBeFocused();
    await page.keyboard.press("End");
    await expect(opcion(page, "Lectura cálida")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(opcion(page, "Oscuro")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu(page)).toBeHidden();
    await expect(boton(page)).toBeFocused();
    await expect(boton(page)).toHaveAttribute("aria-expanded", "false");

    // Espacio sobre una opción elige, cierra y devuelve el foco.
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press(" ");
    await expect(menu(page)).toBeHidden();
    await expect(boton(page)).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("#anuncio")).toHaveText("Tema: Claro");

    await page.keyboard.press("Enter");
    await expect(menu(page)).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menu(page)).toBeHidden();

    await boton(page).click();
    await expect(menu(page)).toBeVisible();
    await page.locator("h1:visible").first().click();
    await expect(menu(page)).toBeHidden();
  });

  test("cada tema pone data-theme antes del primer pintado y sobrevive a recargar", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await vigilarPrimerPintado(page);
    await abrir(page, p);
    for (const nombre of OPCIONES) {
      await elegir(page, nombre);
      await expect(page.locator("html")).toHaveAttribute("data-theme", PAPEL[nombre]);
      await barraSigueAlPapel(page);

      await page.reload();
      await p.listo(page);
      expect(await temaAlBody(page), `${nombre}: data-theme al crear <body>`).toBe(PAPEL[nombre]);
      await expect(page.locator("html")).toHaveAttribute("data-theme", PAPEL[nombre]);
      await barraSigueAlPapel(page);
      await boton(page).click();
      await expect(opcion(page, nombre)).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("Escape");
    }
  });

  test("Automático sigue al sistema en vivo", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await abrir(page, p);
    await elegir(page, "Automático");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await barraSigueAlPapel(page);
    // Con otra elección, el sistema ya no manda.
    await elegir(page, "Lectura cálida");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "sepia");
  });
}

test.describe("escritorio", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "escritorio", "comportamiento: una sola anchura"));

  test.describe("app", () => {
    test.use({ progresoReal: true });
    casos(APP);

    test("se guarda en S.theme y en la clave del aparato; Ajustes y el botón van sincronizados", async ({ page }) => {
      await abrir(page, { ...APP, ruta: "/#ajustes" });
      const grupo = page.getByRole("radiogroup", { name: "Tema de la aplicación" });
      await expect(grupo.getByRole("radio")).toHaveCount(4);
      await grupo.getByRole("radio", { name: /Lectura cálida/ }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "sepia");
      await boton(page).click();
      await expect(opcion(page, "Lectura cálida")).toHaveAttribute("aria-checked", "true");
      await opcion(page, "Claro").click();
      await expect(grupo.getByRole("radio", { name: /Claro/ })).toHaveAttribute("aria-checked", "true");
      await expect(grupo.getByRole("radio", { name: /Lectura cálida/ })).toHaveAttribute("aria-checked", "false");
      const guardado = await page.evaluate(([a, b]) => ({
        theme: JSON.parse(localStorage.getItem(a) ?? "{}").theme, clave: localStorage.getItem(b),
      }), [CLAVE_ESTADO, CLAVE_TEMA]);
      expect(guardado).toEqual({ theme: "light", clave: "light" });
    });

    test("un theme viejo del progreso sigue valiendo sin reescribirse", async ({ page }) => {
      await page.addInitScript((k) => {
        if (location.protocol !== "http:") return; // about:blank no tiene almacenamiento
        const p = JSON.parse(localStorage.getItem(k) ?? "{}");
        if (p.theme !== "light") localStorage.setItem(k, JSON.stringify({ ...p, theme: "light" }));
      }, CLAVE_ESTADO);
      await abrir(page, APP);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
      expect(await page.evaluate((k) => localStorage.getItem(k), CLAVE_TEMA)).toBeNull();
    });
  });

  for (const p of PUBLICAS) {
    test.describe(p.nombre, () => {
      test.use({ manejadores: { "GET /api/auth/session": () => ({ status: 200, body: { user: null, quota: null, accounts: true } }) } });
      casos(p);

      test("con el almacenamiento bloqueado el tema se aplica y el menú marca lo elegido", async ({ page }) => {
        await page.addInitScript(() => {
          Storage.prototype.setItem = () => { throw new DOMException("bloqueado", "SecurityError"); };
        });
        await abrir(page, p);
        await elegir(page, "Lectura cálida");
        await expect(page.locator("html")).toHaveAttribute("data-theme", "sepia");
        await boton(page).click();
        await expect(opcion(page, "Lectura cálida")).toHaveAttribute("aria-checked", "true");
        await expect(opcion(page, "Oscuro")).toHaveAttribute("aria-checked", "false");
      });

      test("solo escribe la clave del tema, nunca el progreso", async ({ page }) => {
        await abrir(page, p);
        await elegir(page, "Lectura cálida");
        const claves = await page.evaluate(() => Object.keys(localStorage).sort());
        expect(claves).toEqual([CLAVE_TEMA]);
      });
    });
  }
});

test.describe("móvil", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "escritorio", "anchuras de móvil"));
  test.use({ manejadores: { "GET /api/auth/session": () => ({ status: 200, body: { user: null, quota: null, accounts: true } }) } });

  for (const p of PUBLICAS) {
    test(`${p.nombre}: el botón está a la vista y el menú cabe, sin scroll horizontal`, async ({ page }) => {
      await abrir(page, p);
      await menuCabe(page);
    });
  }

  test.describe("app", () => {
    test.use({ progresoReal: true });
    test("el botón está a la vista y el menú cabe, sin scroll horizontal", async ({ page }) => {
      await abrir(page, APP);
      await menuCabe(page);
    });
  });
});

async function menuCabe(page: Page): Promise<void> {
  await expect(boton(page)).toBeInViewport();
  await sinScrollHorizontal(page);
  await boton(page).click();
  await expect(menu(page)).toBeInViewport({ ratio: 1 });
  await sinScrollHorizontal(page);
}
