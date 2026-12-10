import type { Page } from "@playwright/test";

import { test, expect, TEMAS } from "./fixtures.ts";
import { focoEnH1 } from "./util/foco.ts";

/**
 * Lateral de escritorio (rediseno-limpio 4.3; spec "Navegación", AC-N1 a AC-N6,
 * AC-N16 a AC-N18, AC-6, AC-17, AC-19). Con el alumno ficticio, a 1440 px, en
 * claro y en oscuro. La barra superior, el Tutor y el móvil van en 4.8–4.13.
 */

test.use({ progresoReal: true });
test.beforeEach(({}, info) => test.skip(info.project.name !== "escritorio", "lateral de escritorio"));

async function abrir(page: Page, hash = ""): Promise<void> {
  // Largo del historial al empezar el documento: lo que añada el enrutado se nota.
  await page.addInitScript(() => { (window as unknown as { __hist0: number }).__hist0 = history.length; });
  // Documento nuevo siempre: un goto que solo cambia el hash no recarga.
  await page.goto("about:blank");
  await page.goto("/" + hash);
  await expect(page.locator("body.listo")).toHaveCount(1);
}

const lateral = (page: Page) => page.getByRole("navigation", { name: "Menú principal" });
const grupo = (page: Page, nombre: string | RegExp) => lateral(page).getByRole("button", { name: nombre });
const crecioHistorial = (page: Page) => page.evaluate(() => history.length - (window as unknown as { __hist0: number }).__hist0);

for (const tema of TEMAS) {
  test.describe(`tema ${tema}`, () => {
    test.use({ tema });

    test("hitos y grupos: cinco, en orden, con etiqueta y separados ≥ 24 px", async ({ page }) => {
      await abrir(page, "#hoy");
      await expect(lateral(page)).toBeVisible();
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.locator("#rutaBtn")).toBeVisible();

      const grupos = lateral(page).locator(".grp");
      await expect(grupos).toHaveCount(5);
      await expect(grupos.nth(0).getByRole("link")).toHaveAccessibleName("Hoy");
      await expect(grupos.nth(1).locator(".grp-btn")).toHaveAccessibleName("Destrezas");
      await expect(grupos.nth(2).locator(".grp-btn")).toHaveAccessibleName("Práctica y exámenes");
      await expect(grupos.nth(3).locator(".grp-btn")).toHaveAccessibleName("Mi progreso");
      await expect(grupos.nth(4).getByRole("link")).toHaveAccessibleName("Recursos");

      const cajas = await grupos.evaluateAll((gs) => gs.map((g) => g.getBoundingClientRect()));
      for (let i = 1; i < cajas.length; i++) {
        expect(cajas[i].top - cajas[i - 1].bottom, `separación antes del grupo ${i + 1}`).toBeGreaterThanOrEqual(24);
      }
    });

    test("solo el grupo de la vista actual está desplegado; el ítem lleva aria-current=page", async ({ page }) => {
      await abrir(page, "#vocab");
      await expect(grupo(page, "Destrezas")).toHaveAttribute("aria-expanded", "true");
      await expect(grupo(page, "Práctica y exámenes")).toHaveAttribute("aria-expanded", "false");
      await expect(grupo(page, "Mi progreso")).toHaveAttribute("aria-expanded", "false");
      await expect(lateral(page).getByRole("link", { name: "Vocabulario" })).toHaveAttribute("aria-current", "page");
      await expect(lateral(page).locator('[aria-current="page"]')).toHaveCount(1);

      await abrir(page, "#hoy");
      for (const g of ["Destrezas", "Práctica y exámenes", "Mi progreso"]) await expect(grupo(page, g)).toHaveAttribute("aria-expanded", "false");
      await expect(lateral(page).getByRole("link", { name: "Hoy" })).toHaveAttribute("aria-current", "page");
    });

    test("botón de grupo: aria-controls, Enter y Espacio pliegan y despliegan, el foco se queda", async ({ page }) => {
      await abrir(page, "#hoy");
      const b = grupo(page, "Práctica y exámenes");
      const lista = page.locator("#" + (await b.getAttribute("aria-controls")));
      await expect(lista).toBeHidden();
      await expect(lista.getByRole("link", { name: "Simulacro" })).toBeHidden();

      await b.focus();
      await page.keyboard.press("Enter");
      await expect(b).toHaveAttribute("aria-expanded", "true");
      await expect(lista.getByRole("link", { name: "Simulacro" })).toBeVisible();
      await expect(b).toBeFocused();

      await page.keyboard.press("Space");
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(b).toBeFocused();

      // Plegado: sus ítems no reciben foco con Tab.
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).not.toHaveText("Diagnóstico");
      await expect(grupo(page, "Mi progreso")).toBeFocused();
    });

    test("grupo plegado con la vista actual: marca visible y nombre ', contiene la vista actual'", async ({ page }) => {
      await abrir(page, "#mock");
      const b = grupo(page, /^Práctica y exámenes/);
      await expect(b).toHaveAccessibleName("Práctica y exámenes");
      await b.click();
      await expect(b).toHaveAttribute("aria-expanded", "false");
      await expect(b).toHaveAccessibleName("Práctica y exámenes, contiene la vista actual");
      await expect(b.locator(".mark")).toBeVisible();
      const color = await b.evaluate((n) => {
        const prueba = document.createElement("i");
        prueba.style.color = "var(--nav-active-ink)";
        n.append(prueba);
        const c = getComputedStyle(prueba).color;
        prueba.remove();
        return [getComputedStyle(n).color, c];
      });
      expect(color[0]).toBe(color[1]);
    });

    test("pulsar un ítem abre su vista, pone aria-current y lleva el foco al h1", async ({ page }) => {
      await abrir(page, "#hoy");
      await grupo(page, "Destrezas").click();
      await lateral(page).getByRole("link", { name: "Writing" }).click();
      await expect(page.locator("#v-writing")).toHaveClass(/\bon\b/);
      await expect(page).toHaveURL(/#writing$/);
      await expect(lateral(page).getByRole("link", { name: "Writing" })).toHaveAttribute("aria-current", "page");
      await focoEnH1(page);
    });

    test("iconos del sprite y sin emoji; sin pie, sin 'Reiniciar' y sin contador de cuota", async ({ page }) => {
      await abrir(page, "#hoy");
      for (const g of ["Destrezas", "Práctica y exámenes", "Mi progreso"]) await grupo(page, g).click();
      const enlaces = lateral(page).getByRole("link");
      // 12: Mi seguimiento entra con su vista (landing-y-acceso fase 8).
      await expect(enlaces).toHaveCount(12);
      for (const a of await enlaces.all()) {
        await expect(a.locator('svg use[href^="#i-"]')).toHaveCount(1);
        const id = (await a.locator("svg use").getAttribute("href"))!;
        await expect(page.locator(`svg symbol${id}`)).toHaveCount(1);
      }
      const texto = (await page.locator(".rail").innerText()).trim();
      expect(texto).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(texto).not.toMatch(/IA:|créditos|Reiniciar|Tema/i);
      await expect(page.locator(".railfoot")).toHaveCount(0);
      // Marca Hito arriba del lateral (landing-y-acceso AC-33): logo decorativo y nombre.
      // Desde 2026-12-09 la fila de la marca lleva también el botón de tema (AC-61).
      await expect(page.locator(".rail .rail-marca .lbl")).toHaveText("Hito");
      await expect(page.locator(".rail .rail-marca").getByRole("button", { name: "Tema", exact: true })).toHaveCount(1);
      await expect(page.locator(".rail .rail-marca svg.logo")).toHaveAttribute("aria-hidden", "true");
      await expect(page.getByRole("button", { name: /reiniciar/i })).toHaveCount(0);
    });

    test("/#uoe y /#mine abren su sitio nuevo y corrigen la dirección sin entrada nueva", async ({ page }) => {
      await abrir(page, "#uoe");
      await expect(page.locator("#v-gram")).toHaveClass(/\bon\b/);
      await expect(page).toHaveURL(/#gram\/uoe$/);
      expect(await crecioHistorial(page)).toBe(0);

      await abrir(page, "#hoy");
      await page.evaluate(() => { location.hash = "mine"; });
      await expect(page).toHaveURL(/#vocab\/mias$/);
      await expect(page.locator("#v-vocab")).toHaveClass(/\bon\b/);
      // Solo la entrada que añade el propio cambio de hash; el alias no suma otra.
      expect(await crecioHistorial(page)).toBe(1);

      await page.evaluate(() => { location.hash = "panel"; });
      await expect(page).toHaveURL(/#hoy$/);
      await expect(page.locator("#v-hoy")).toHaveClass(/\bon\b/);
    });
  });
}

/* Fusiones (4.5; AC-N3, AC-21): Hoy, Gramática y Vocabulario son una vista cada una. */
test.describe("fusiones", () => {
  test("cada vista tiene un solo h1", async ({ page }) => {
    await abrir(page, "#hoy");
    const cuentas = await page.locator("main .view").evaluateAll((vs) => vs.map((v) => [v.id, v.querySelectorAll("h1").length]));
    for (const [id, n] of cuentas) expect(n, `${id}`).toBe(1);
    for (const viejo of ["v-panel", "v-plan", "v-uoe", "v-mine"]) expect(cuentas.map(([id]) => id), viejo).not.toContain(viejo);
  });

  test("Hoy: región principal (plan), contexto y 'Tu progreso completo' (panel)", async ({ page }) => {
    await abrir(page, "#hoy");
    const hoy = page.locator("#v-hoy");
    await expect(hoy.getByRole("heading", { level: 1 })).toBeVisible();
    const principal = hoy.getByRole("region", { name: "La sesión de hoy" });
    const contexto = hoy.getByRole("region", { name: "Contexto" });
    const completo = hoy.getByRole("region", { name: "Tu progreso completo" });
    await expect(principal.locator("#planOut .stepcard").first()).toBeVisible();
    await expect(contexto.locator("#nextup")).toBeVisible();
    await expect(contexto.locator("#meters .meter").first()).toBeVisible();
    for (const id of ["#tiles", "#retoCard", "#rachaCard", "#logros", "#progline"]) await expect(completo.locator(id)).toHaveCount(1);
  });

  for (const [vista, tabs, pestaña] of [
    ["gram", ["Unidades", "Use of English"], "uoe"],
    ["vocab", ["Tarjetas", "Mis palabras"], "mias"],
  ] as const) {
    test(`${vista}: pestañas con tablist, flechas, aria-selected y la pestaña en la ruta`, async ({ page }) => {
      await abrir(page, "#" + vista);
      const v = page.locator("#v-" + vista);
      const lista = v.getByRole("tablist");
      await expect(lista.getByRole("tab")).toHaveText([...tabs]);
      const [t1, t2] = [lista.getByRole("tab", { name: tabs[0] }), lista.getByRole("tab", { name: tabs[1] })];
      const panel = async (t: typeof t1) => page.locator("#" + (await t.getAttribute("aria-controls")));
      await expect(t1).toHaveAttribute("aria-selected", "true");
      await expect(await panel(t1)).toBeVisible();
      await expect(await panel(t1)).toHaveRole("tabpanel");
      await expect(await panel(t2)).toBeHidden();

      await t2.click();
      await expect(page).toHaveURL(new RegExp(`#${vista}/${pestaña}$`));
      await expect(t2).toHaveAttribute("aria-selected", "true");
      await expect(t1).toHaveAttribute("aria-selected", "false");
      await expect(await panel(t2)).toBeVisible();
      await expect(await panel(t1)).toBeHidden();
      await expect(t2).toBeFocused();

      await page.keyboard.press("ArrowLeft");
      await expect(t1).toBeFocused();
      await expect(t1).toHaveAttribute("aria-selected", "true");
      await expect(page).toHaveURL(new RegExp(`#${vista}$`));
      await page.keyboard.press("ArrowRight");
      await expect(t2).toBeFocused();
      await expect(page).toHaveURL(new RegExp(`#${vista}/${pestaña}$`));
      // Solo la pestaña elegida es parada de Tab.
      await expect(t1).toHaveAttribute("tabindex", "-1");
    });
  }
});

/* Lateral contraído y ancho útil (4.6; AC-N7, AC-N8, D-N3). */
test.describe("lateral contraído", () => {
  const color = (page: Page, token: string) => page.evaluate((t) => {
    const i = document.createElement("i");
    i.style.color = `var(${t})`;
    document.body.append(i);
    const c = getComputedStyle(i).color;
    i.remove();
    return c;
  }, token);
  const columnas = (page: Page) => page.locator("#v-hoy .dos").evaluate((n) => getComputedStyle(n).gridTemplateColumns.split(" ").length);

  for (const tema of TEMAS) test.describe(`tema ${tema}`, () => {
    test.use({ tema });
    test(`contraer: 72 px, solo iconos con nombre y rótulo, filetes, aria-current (${tema})`, async ({ page }) => {
      await abrir(page, "#vocab");
      const boton = page.getByRole("button", { name: "Contraer menú" });
      await expect(boton).toHaveAttribute("aria-expanded", "true");
      await expect(boton).toHaveAttribute("aria-controls", "rail");
      await boton.click();

      const otra = page.getByRole("button", { name: "Expandir menú" });
      await expect(otra).toHaveAttribute("aria-expanded", "false");
      await expect(otra).toBeFocused();
      await expect.poll(() => page.locator("#rail").evaluate((n) => n.getBoundingClientRect().width)).toBe(72);

      // Sin submenús: todos los ítems a la vista como iconos, cada uno con su nombre.
      await expect(lateral(page).locator(".grp-btn").first()).toBeHidden();
      const enlaces = lateral(page).getByRole("link");
      await expect(enlaces).toHaveCount(12);
      for (const a of await enlaces.all()) {
        await expect(a).toBeVisible();
        const caja = await a.boundingBox();
        expect(caja!.width).toBeLessThanOrEqual(56);
      }
      await expect(lateral(page).getByRole("link", { name: "Vocabulario", exact: true })).toHaveAttribute("aria-current", "page");
      const actual = lateral(page).locator('[aria-current="page"]');
      expect(await actual.evaluate((n) => getComputedStyle(n).backgroundColor)).toBe(await page.evaluate(() => {
        const i = document.createElement("i");
        i.style.backgroundColor = "var(--bg-active)";
        document.body.append(i);
        const c = getComputedStyle(i).backgroundColor;
        i.remove();
        return c;
      }));

      // Rótulo con el nombre al recibir foco.
      const writing = lateral(page).getByRole("link", { name: "Writing" });
      await writing.focus();
      const tip = writing.locator(".tip");
      await expect(tip).toHaveText("Writing");
      await expect.poll(() => tip.evaluate((n) => getComputedStyle(n).opacity)).toBe("1");

      // Filete entre grupos.
      const filete = await lateral(page).locator(".grp").nth(1).evaluate((n) => [getComputedStyle(n).borderTopWidth, getComputedStyle(n).borderTopColor]);
      expect(filete[0]).toBe("1px");
      expect(filete[1]).toBe(await color(page, "--border-control"));
    });
  });

  test("la preferencia dura al recargar y se guarda en ruta-ui-lateral, fuera del progreso", async ({ page }) => {
    await abrir(page, "#hoy");
    const progreso = await page.evaluate(() => localStorage.getItem("ruta-b1b2-v1"));
    await page.getByRole("button", { name: "Contraer menú" }).click();
    expect(await page.evaluate(() => localStorage.getItem("ruta-ui-lateral"))).toBe("contraido");
    await page.reload();
    await expect(page.locator("body.listo")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Expandir menú" })).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(".app")).toHaveAttribute("data-lateral", "contraido");
    expect(await page.evaluate(() => localStorage.getItem("ruta-b1b2-v1"))).toBe(progreso);
  });

  test("sin almacenamiento disponible el botón funciona igual y no hay errores", async ({ page }) => {
    await page.addInitScript(() => {
      const get = Storage.prototype.getItem;
      const set = Storage.prototype.setItem;
      Storage.prototype.getItem = function (k: string) { if (k === "ruta-ui-lateral") throw new Error("bloqueado"); return get.call(this, k); };
      Storage.prototype.setItem = function (k: string, v: string) { if (k === "ruta-ui-lateral") throw new Error("bloqueado"); return set.call(this, k, v); };
    });
    await abrir(page, "#hoy");
    await page.getByRole("button", { name: "Contraer menú" }).click();
    await expect(page.locator(".app")).toHaveAttribute("data-lateral", "contraido");
  });

  test("contraído en una pantalla baja (1280×680) todo el lateral se alcanza", async ({ page }) => {
    // Hallazgo de la revisión de accesibilidad de 4.7: sin scroll, Recursos y "Expandir menú" quedaban fuera.
    await page.setViewportSize({ width: 1280, height: 680 });
    await abrir(page, "#hoy");
    await page.getByRole("button", { name: "Contraer menú" }).click();
    const expandir = page.getByRole("button", { name: "Expandir menú" });
    await expandir.scrollIntoViewIfNeeded();
    await expect(expandir).toBeInViewport();
    await expandir.click();
    await expect(page.locator(".app")).toHaveAttribute("data-lateral", "expandido");
  });

  test("Hoy: dos columnas con ≥ 1000 px de contenido, una por debajo", async ({ page }) => {
    await abrir(page, "#hoy");
    expect(await columnas(page)).toBe(2);
    await page.getByRole("button", { name: "Contraer menú" }).click();
    expect(await columnas(page)).toBe(2);
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.getByRole("button", { name: "Expandir menú" }).click();
    await expect.poll(() => columnas(page)).toBe(1);
    // El tope de 1040 px se fue: la vista ocupa el ancho del contenido.
    await page.setViewportSize({ width: 1440, height: 900 });
    const [vista, main] = await page.evaluate(() => [document.querySelector("#v-hoy")!.getBoundingClientRect().width, document.querySelector("#main")!.clientWidth]);
    expect(vista).toBeGreaterThan(main - 100);
  });
});
