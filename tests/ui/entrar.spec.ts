import type { Page } from "@playwright/test";

import { test, expect, TEMAS } from "./fixtures.ts";
import { contrasteDeNodo } from "./util/contraste.ts";
import { recorridoTab } from "./util/foco.ts";
import { dianas44, sinScrollHorizontal } from "./util/layout.ts";

/**
 * `/entrar/`, la página de acceso aparte de la landing (landing-y-acceso AC-30,
 * AC-31, AC-23; decisión del dueño 2026-12-09).
 */

test.use({ manejadores: { "GET /api/auth/session": () => ({ status: 200, body: { user: null, quota: null, accounts: true } }) } });

async function abrir(page: Page, ruta = "/entrar/"): Promise<void> {
  await page.goto(ruta);
  await expect(page.locator("h1")).toBeVisible();
}

/** Controles visibles cuyo fondo es el relleno principal (`--fill`). */
async function conRelleno(page: Page): Promise<string[]> {
  const relleno = await page.evaluate(() => {
    const i = document.createElement("i");
    i.style.backgroundColor = "var(--fill)";
    document.body.append(i);
    const c = getComputedStyle(i).backgroundColor;
    i.remove();
    return c;
  });
  return page.locator("button, a, input[type=submit]").evaluateAll((ns, color) =>
    ns.filter((n) => {
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(n).backgroundColor === color;
    }).map((n) => (n.textContent ?? "").trim()), relleno);
}

for (const tema of TEMAS) {
  test.describe(`tema ${tema}`, () => {
    test.use({ tema });

    test("solo acceso: título, dos campos, ojo dentro del campo, enlace, botón y pie (AC-29)", async ({ page }) => {
      await abrir(page);
      await expect(page.locator("h1")).toHaveText("Entra a tu cuenta");
      await expect(page.getByLabel("Correo", { exact: true })).toBeVisible();
      const clave = page.getByLabel("Contraseña", { exact: true });
      await expect(clave).toBeVisible();
      const ojo = page.getByRole("button", { name: "Mostrar contraseña" });
      await expect(ojo).toHaveAttribute("aria-pressed", "false");
      await expect(ojo).toHaveText("");
      // El ojo queda dentro de la caja del campo.
      const [c, o] = [await clave.boundingBox(), await ojo.boundingBox()];
      expect(o!.x).toBeGreaterThanOrEqual(c!.x);
      expect(o!.x + o!.width).toBeLessThanOrEqual(c!.x + c!.width + 0.5);
      expect(o!.y).toBeGreaterThanOrEqual(c!.y - 0.5);
      expect(o!.y + o!.height).toBeLessThanOrEqual(c!.y + c!.height + 0.5);
      // «Entrar sin contraseña» bajo la contraseña y alineado a su derecha.
      const enlace = await page.getByRole("button", { name: "Entrar sin contraseña" }).boundingBox();
      expect(enlace!.y).toBeGreaterThan(c!.y + c!.height - 1);
      expect(Math.abs(enlace!.x + enlace!.width - (c!.x + c!.width))).toBeLessThan(2);
      // Botón principal a todo el ancho del campo.
      const boton = await page.locator("#lgo").boundingBox();
      expect(Math.abs(boton!.width - c!.width)).toBeLessThan(2);
      await expect(page.locator("#pie")).toHaveText(/¿No tienes cuenta\?\s*Crear cuenta/);
    });

    test("solo acceso: ni portada, ni «Pruébalo ahora», ni plan, ni radios de modo", async ({ page }) => {
      await abrir(page);
      for (const sel of ["#prueba", ".l-band", ".l-sec", ".l-hero", "#modoEntrada", "#modoTx"]) await expect(page.locator(sel)).toHaveCount(0);
      for (const t of ["Pruébalo ahora", "24 semanas", "Prueba sin cuenta"]) await expect(page.getByText(t)).toHaveCount(0);
      await expect(page.getByRole("radio")).toHaveCount(0);
    });

    test("exactamente un control con el relleno principal (--fill): «Entrar»", async ({ page }) => {
      await abrir(page);
      // El tema del alumno se pone al cargar y el fondo del botón transiciona 120 ms: se espera a que asiente.
      await expect.poll(() => conRelleno(page)).toEqual(["Entrar"]);
    });

    test("Instrument Sans en cuerpo, titular y botones", async ({ page }) => {
      await abrir(page);
      for (const sel of ["body", "h1", "button"]) {
        const familia = await page.locator(sel).first().evaluate((n) => getComputedStyle(n).fontFamily);
        expect(familia, sel).toMatch(/^"?Instrument Sans/);
      }
    });

    test("contraste AA del texto que se ve y de los controles", async ({ page }) => {
      await abrir(page);
      const nodos = [
        page.locator("h1"),
        page.locator(".l-nombre"),
        page.getByText("Correo", { exact: true }),
        page.getByText("Contraseña", { exact: true }),
        page.getByRole("button", { name: "Entrar sin contraseña" }),
        page.locator("#lgo"),
        page.locator("#pieTx"),
        page.locator("#cambiarModo"),
      ];
      for (const n of nodos) {
        const m = await contrasteDeNodo(n);
        expect(m.ratio, `${await n.evaluate((e) => e.outerHTML.slice(0, 80))}: ${m.texto} sobre ${m.fondo}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    test("foco visible en el botón principal, los campos y el ojo", async ({ page }) => {
      await abrir(page);
      for (const n of [page.locator("#lgo"), page.getByLabel("Correo", { exact: true }), page.getByLabel("Contraseña", { exact: true }), page.locator("#verClave")]) {
        await n.focus();
        const estilo = await n.evaluate((e) => {
          const s = getComputedStyle(e);
          return { estilo: s.outlineStyle, ancho: parseFloat(s.outlineWidth) };
        });
        expect(estilo.estilo).not.toBe("none");
        expect(estilo.ancho).toBeGreaterThanOrEqual(2);
      }
    });
  });
}

test("recorrido con teclado: correo, contraseña, ojo, enlace, Entrar y Crear cuenta, en orden", async ({ page }) => {
  await abrir(page);
  const paradas = (await recorridoTab(page, 20)).join("\n");
  const orden = ["input#lmail", "input#lclave", "#verClave", '"Entrar sin contraseña"', '"Entrar"', '"Crear cuenta"'].map((p) => paradas.indexOf(p));
  expect(orden.every((i) => i >= 0), paradas).toBe(true);
  expect([...orden].sort((a, b) => a - b)).toEqual(orden);
});

test("el ojo se maneja con teclado", async ({ page }) => {
  await abrir(page);
  await page.locator("#verClave").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "text");
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "password");
});

test("sin scroll horizontal y dianas de 44 px en los controles", async ({ page }) => {
  await abrir(page);
  await sinScrollHorizontal(page);
  await dianas44(page, "main button, main input");
});

test("ilustración decorativa: aria-hidden; a la derecha en escritorio y franja pequeña en móvil (AC-31)", async ({ page }) => {
  await abrir(page);
  const arte = page.locator(".l-arte");
  const franja = page.locator(".l-franja");
  for (const n of [arte, franja]) await expect(n).toHaveAttribute("aria-hidden", "true");
  const ancho = page.viewportSize()!.width;
  if (ancho >= 900) {
    await expect(arte).toBeVisible();
    await expect(franja).toBeHidden();
    const [a, f] = [await arte.boundingBox(), await page.locator("#entrada").boundingBox()];
    expect(a!.x).toBeGreaterThan(f!.x + f!.width);
  } else {
    await expect(arte).toBeHidden();
    await expect(franja).toBeVisible();
    const f = await franja.boundingBox();
    expect(f!.height).toBeLessThanOrEqual(160);
    expect(f!.y).toBeLessThan((await page.locator("h1").boundingBox())!.y);
  }
});

test.describe("ilustración sin recortes", () => {
  // Sin movimiento las formas quedan en su sitio; las frases ocultas también tienen caja (opacidad 0).
  test.use({ reducedMotion: "reduce" });
  test("cada bocadillo, cada frase (las cuatro) y cada forma caben enteros en su caja (AC-31)", async ({ page }) => {
    await abrir(page);
    expect(await fueraDeCaja(page)).toEqual([]);
  });

  test("tampoco a 390, 768, 1024, 1280×720 ni 1920×1080 (AC-31)", async ({ page }, info) => {
    test.skip(info.project.name !== "escritorio", "anchos recorridos una sola vez");
    await abrir(page);
    for (const [w, h] of [[390, 844], [768, 1024], [1024, 768], [1280, 720], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h });
      expect(await fueraDeCaja(page), `${w}×${h}`).toEqual([]);
    }
  });
});

/** Formas y frases de la escena visible que se salen de su caja (o, las frases, de su bocadillo). */
async function fueraDeCaja(page: Page): Promise<string[]> {
    const caja = page.viewportSize()!.width >= 900 ? ".l-arte" : ".l-franja";
    return page.locator(caja).evaluate((c) => {
      const marco = c.getBoundingClientRect();
      const dentro = (r: DOMRect, m: DOMRect) => r.left >= m.left - 0.5 && r.right <= m.right + 0.5 && r.top >= m.top - 0.5 && r.bottom <= m.bottom + 0.5;
      const malos: string[] = [];
      const formas = c.querySelectorAll<SVGGraphicsElement>(".esc-sol, .esc-anillos circle, .esc-flota, .esc-pop rect, .esc-pop path, .esc-punto");
      formas.forEach((n) => { if (!dentro(n.getBoundingClientRect(), marco)) malos.push(`${n.getAttribute("class") ?? n.tagName} fuera de la caja`); });
      const bocadillo = c.querySelector(".esc-pop-1 .esc-bocadillo")!.getBoundingClientRect();
      c.querySelectorAll(".esc-frase").forEach((t) => {
        const r = t.getBoundingClientRect();
        if (!dentro(r, bocadillo)) malos.push(`«${t.textContent}» se sale del bocadillo`);
        if (!dentro(r, marco)) malos.push(`«${t.textContent}» se sale de la caja`);
      });
      if (formas.length < 8) malos.push(`solo ${formas.length} formas`);
      return malos;
    });
}

test("con movimiento: la escena y el formulario se animan (AC-31)", async ({ page }) => {
  await abrir(page);
  const corriendo = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  expect(corriendo).toBeGreaterThan(0);
});

test.describe("movimiento reducido", () => {
  test.use({ reducedMotion: "reduce" });
  test("nada se mueve y se ve la primera frase (AC-31)", async ({ page }) => {
    await abrir(page);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => (a as CSSAnimation).animationName ?? "transición"))).toEqual([]);
    const visibles = await page.locator(".esc-frase").evaluateAll((ns) =>
      ns.filter((n) => n.getBoundingClientRect().width > 0 && getComputedStyle(n).opacity !== "0").map((n) => [...n.querySelectorAll("tspan")].map((t) => t.textContent).join(" ")));
    expect(visibles.length).toBeGreaterThan(0);
    expect(new Set(visibles)).toEqual(new Set(["Your route to B2 starts today"]));
    // Ocho frases de la marca por escena (AC-33).
    for (const esc of await page.locator("svg.esc").all()) await expect(esc.locator(".esc-frase")).toHaveCount(8);
  });
});

test("?modo=crear abre en crear cuenta y ?modo=enlace sin contraseña (AC-30)", async ({ page }) => {
  await abrir(page, "/entrar/?modo=crear");
  await expect(page.locator("h1")).toHaveText("Crea tu cuenta");
  await expect(page.locator("#lgo")).toHaveText("Crear cuenta");
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("autocomplete", "new-password");
  await abrir(page, "/entrar/?modo=enlace");
  await expect(page.locator("h1")).toHaveText("Entra con un enlace");
  await expect(page.getByLabel("Contraseña", { exact: true })).toBeHidden();
  await abrir(page, "/entrar/?modo=otro");
  await expect(page.locator("h1")).toHaveText("Entra a tu cuenta");
});

test("sin progreso en el navegador no habla de él", async ({ page }) => {
  await abrir(page);
  await expect(page.getByText("Tu progreso sigue en este navegador")).toBeHidden();
});

test("con progreso en el navegador lo dice, y la landing no lo toca", async ({ page }) => {
  const progreso = JSON.stringify({ track: "b1b2", tracks: { b1b2: { days: { "1": true } } } });
  await page.addInitScript((p) => localStorage.setItem("ruta-b1b2-v1", p), progreso);
  await abrir(page);
  await expect(page.getByText("Tu progreso sigue en este navegador")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("ruta-b1b2-v1"))).toBe(progreso);
});

test("marca Hito: logo y nombre, título, y nada de academia, clases ni profesor (AC-33)", async ({ page }) => {
  await abrir(page);
  const marca = page.locator(".l-marca").first();
  await expect(marca).toHaveAccessibleName("Hito");
  await expect(marca.locator("svg.logo")).toHaveAttribute("aria-hidden", "true");
  await expect(page).toHaveTitle(/Hito/);
  expect(await page.locator("body").innerText()).not.toMatch(/academia|clases|profesor|Ruta de inglés|Sendero/i);
});
