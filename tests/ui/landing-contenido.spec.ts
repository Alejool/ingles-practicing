import type { Page } from "@playwright/test";

import { test, expect, TEMAS } from "./fixtures.ts";
import { contrasteDeNodo } from "./util/contraste.ts";
import { recorridoTab } from "./util/foco.ts";
import { dianas44, sinScrollHorizontal } from "./util/layout.ts";

/**
 * Landing informativa /bienvenida/ (landing-y-acceso AC-2, AC-23, AC-29, AC-31;
 * decisión del dueño 2026-12-09: landing que vende el servicio y acceso en /entrar/).
 */

test.use({ manejadores: { "GET /api/auth/session": () => ({ status: 200, body: { user: null, quota: null, accounts: true } }) } });

async function abrir(page: Page): Promise<void> {
  await page.goto("/bienvenida/");
  await expect(page.locator("h1")).toBeVisible();
}

/** Controles visibles con el relleno principal (`--fill`) y a dónde llevan. */
async function conRelleno(page: Page): Promise<Array<{ texto: string; href: string | null }>> {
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
    }).map((n) => ({ texto: (n.textContent ?? "").trim(), href: n.getAttribute("href") })), relleno);
}

for (const tema of TEMAS) {
  test.describe(`tema ${tema}`, () => {
    test.use({ tema, reducedMotion: "reduce" });

    test("explica la ruta con texto real: rutas, 24 semanas, 45 minutos y qué se practica", async ({ page }) => {
      await abrir(page);
      const texto = await page.locator("main").innerText();
      for (const r of ["A2 → B1", "B1 → B2"]) expect(texto).toContain(r);
      expect(texto).toContain("24 semanas");
      expect(texto).toContain("45 minutos");
      for (const p of ["vocabulario", "gramática", "Use of English", "escucha", "lectura", "writing", "speaking"]) {
        expect(texto.toLowerCase()).toContain(p.toLowerCase());
      }
    });

    test("barra: «Entrar» discreto a /entrar/ y «Crear cuenta» a /entrar/?modo=crear (AC-29)", async ({ page }) => {
      await abrir(page);
      const barra = page.getByRole("navigation", { name: "Cuenta" });
      await expect(barra.getByRole("link", { name: "Entrar", exact: true })).toHaveAttribute("href", "/entrar/");
      await expect(barra.getByRole("link", { name: "Crear cuenta" })).toHaveAttribute("href", "/entrar/?modo=crear");
    });

    test("secciones en orden: portada, cómo funciona, 24 semanas, prueba, cuenta y llamada final; sin formulario", async ({ page }) => {
      await abrir(page);
      const titulos = await page.locator("main h1, main h2").allInnerTexts();
      expect(titulos).toEqual(["Aprende inglés con 45 minutos al día", "Cómo funciona", "24 semanas, cuatro bloques", "Prueba sin cuenta", "Con cuenta tienes todo", "Tu día 1 empieza hoy"]);
      await expect(page.locator(".l-pasos li")).toHaveCount(3);
      await expect(page.locator(".l-linea li")).toHaveCount(4);
      await expect(page.locator("form, input[type=email], input[type=password]")).toHaveCount(0);
    });

    test("todo relleno principal lleva a crear cuenta: la acción principal es una (AC-2, AC-23)", async ({ page }) => {
      await abrir(page);
      // El tema del alumno se pone al cargar y el fondo transiciona: se espera a que asiente.
      await expect.poll(async () => (await conRelleno(page)).length).toBe(3);
      const rellenos = await conRelleno(page);
      expect(rellenos.map((r) => r.texto)).toEqual(["Crear cuenta", "Empieza gratis", "Empieza gratis"]);
      for (const r of rellenos) expect(r.href).toBe("/entrar/?modo=crear");
    });

    test("«Pruébalo sin cuenta» baja a la muestra y le da el foco", async ({ page }) => {
      await abrir(page);
      await page.getByRole("link", { name: "Pruébalo sin cuenta" }).click();
      await expect(page.locator("#prueba")).toBeFocused();
      await expect(page.locator("#prueba")).toBeInViewport();
    });

    test("Instrument Sans en cuerpo, titular y botones", async ({ page }) => {
      await abrir(page);
      for (const sel of ["body", "h1", "button"]) {
        const familia = await page.locator(sel).first().evaluate((n) => getComputedStyle(n).fontFamily);
        expect(familia, sel).toMatch(/^"?Instrument Sans/);
      }
    });

    test("contraste AA del texto que se ve y de los botones", async ({ page }) => {
      await abrir(page);
      const nodos = [
        page.locator("h1"),
        page.locator(".l-hero .l-lede"),
        page.locator(".l-crumb"),
        page.getByRole("link", { name: "Entrar", exact: true }),
        page.getByRole("link", { name: "Crear cuenta" }),
        page.getByRole("link", { name: "Empieza gratis" }).first(),
        page.getByRole("link", { name: "Pruébalo sin cuenta" }),
        page.locator(".l-pasos span").first(),
        page.locator(".l-linea .l-wk").first(),
        page.locator(".l-rowcard .l-tx span").first(),
        page.locator(".l-gains dd").first(),
        page.locator(".l-cta p"),
        page.locator(".l-foot .l-small"),
      ];
      for (const n of nodos) {
        const m = await contrasteDeNodo(n);
        expect(m.ratio, `${await n.evaluate((e) => e.outerHTML.slice(0, 80))}: ${m.texto} sobre ${m.fondo}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    test("foco visible en los enlaces de la barra, la portada y la muestra", async ({ page }) => {
      await abrir(page);
      for (const n of [page.getByRole("link", { name: "Crear cuenta" }), page.getByRole("link", { name: "Empieza gratis" }).first(), page.getByRole("button", { name: "Empezar Use of English" })]) {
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

test("recorrido con teclado: barra, portada y cada actividad de la muestra", async ({ page }) => {
  await abrir(page);
  const todo = (await recorridoTab(page, 80)).join("\n");
  for (const p of ['"Entrar"', '"Crear cuenta"', '"Empieza gratis"', '"Pruébalo sin cuenta"']) expect(todo).toContain(p);
  for (const a of ["diagnóstico", "tarjetas", "escucha", "Use of English"]) {
    expect(todo.toLowerCase(), `parada de ${a}`).toContain(a.toLowerCase());
  }
});

test("sin scroll horizontal y dianas de 44 px en los controles", async ({ page }) => {
  await abrir(page);
  await sinScrollHorizontal(page);
  await dianas44(page, "main button, main a, header a");
});

test("las secciones aparecen al entrar en pantalla (AC-31)", async ({ page }) => {
  await abrir(page);
  const final = page.locator("#final");
  await expect(final).not.toHaveClass(/visto/);
  // Se oculta con transición al marcar `js-revela`: se espera a que llegue a oculto.
  await expect.poll(async () => Number(await final.evaluate((n) => getComputedStyle(n).opacity))).toBe(0);
  await final.scrollIntoViewIfNeeded();
  await expect(final).toHaveClass(/visto/);
  await expect.poll(() => final.evaluate((n) => getComputedStyle(n).opacity)).toBe("1");
});

test.describe("movimiento reducido", () => {
  test.use({ reducedMotion: "reduce" });
  test("nada se mueve, las secciones se ven sin hacer scroll y la escena muestra la primera frase (AC-31)", async ({ page }) => {
    await abrir(page);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
    for (const n of await page.locator(".l-revela").all()) expect(await n.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
    const visibles = await page.locator(".esc-frase").evaluateAll((ns) =>
      ns.filter((n) => n.getBoundingClientRect().width > 0 && getComputedStyle(n).opacity !== "0").map((n) => [...n.querySelectorAll("tspan")].map((t) => t.textContent).join(" ")));
    expect(new Set(visibles)).toEqual(new Set(["Your route to B2 starts today"]));
    // Ocho frases de la marca por escena (AC-33).
    for (const esc of await page.locator("svg.esc").all()) await expect(esc.locator(".esc-frase")).toHaveCount(8);
  });

  test("la escena de la portada no recorta bocadillos ni frases (AC-31)", async ({ page }) => {
    await abrir(page);
    const caja = page.viewportSize()!.width >= 900 ? ".l-hero-arte" : ".l-hero .l-franja";
    const fuera = await page.locator(caja).evaluate((c) => {
      const m = c.getBoundingClientRect();
      const dentro = (r: DOMRect, b: DOMRect) => r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5;
      const malos: string[] = [];
      c.querySelectorAll<SVGGraphicsElement>(".esc-sol, .esc-flota, .esc-pop rect, .esc-pop path, .esc-punto").forEach((n) => {
        if (!dentro(n.getBoundingClientRect(), m)) malos.push(n.getAttribute("class") ?? n.tagName);
      });
      const b = c.querySelector(".esc-pop-1 .esc-bocadillo")!.getBoundingClientRect();
      c.querySelectorAll(".esc-frase").forEach((t) => { if (!dentro(t.getBoundingClientRect(), b)) malos.push(t.textContent ?? ""); });
      return malos;
    });
    expect(fuera).toEqual([]);
  });
});

test("con movimiento: la escena de la portada se anima", async ({ page }) => {
  await abrir(page);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBeGreaterThan(0);
});

test("marca Hito: logo y nombre, título, y nada de academia, clases ni profesor (AC-33)", async ({ page }) => {
  await abrir(page);
  const marca = page.locator(".l-marca").first();
  await expect(marca).toHaveAccessibleName("Hito");
  await expect(marca.locator("svg.logo")).toHaveAttribute("aria-hidden", "true");
  await expect(page).toHaveTitle(/Hito/);
  expect(await page.locator("body").innerText()).not.toMatch(/academia|clases|profesor|Ruta de inglés|Sendero/i);
});
