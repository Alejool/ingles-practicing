import type { Page } from "@playwright/test";

import { test, expect, TEMAS } from "./fixtures.ts";

/**
 * Componentes base (rediseno-limpio fases 2 y 3). Se montan con su marcado en
 * una página de prueba del mismo origen que carga la hoja del build (la de
 * `global.css`); no se publica. Las vistas comprueban después que los usan.
 */

const PAGINA = "/__componentes__";

/** Monta `marcado` con las hojas que sirve la app (las del propio sitio). */
async function montar(page: Page, marcado: string): Promise<void> {
  const html = await (await page.request.get("/")).text();
  const hojas = [...html.matchAll(/href="(\/[^"]+\.css)"/g)].map((m) => `<link rel="stylesheet" href="${m[1]}">`);
  expect(hojas.length, "hojas del build en /").toBeGreaterThan(0);
  await page.route(`**${PAGINA}`, (r) => r.fulfill({ status: 200, contentType: "text/html", body: `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${hojas.join("")}</head><body>${marcado}</body></html>` }));
  await page.goto(PAGINA);
}

const duraciones = (page: Page, sel: string) =>
  page.locator(sel).evaluate((n) => {
    const s = getComputedStyle(n);
    return { transicion: s.transitionDuration, animacion: s.animationDuration, propiedades: s.transitionProperty, nombre: s.animationName };
  });

const segundos = (lista: string) => lista.split(",").map((d) => Number.parseFloat(d));

/** Duración de cada propiedad en transición (la lista de duraciones se repite si es más corta). */
const porPropiedad = ({ transicion, propiedades }: { transicion: string; propiedades: string }) => {
  const d = segundos(transicion);
  return propiedades.split(",").map((_, i) => d[i % d.length]);
};

// La hoja inferior de la navegación móvil es un `dialog` modal (plan, navegación): la fase 4 amplía este bloque con su clase.
const MARCADO = `
  <button class="btn" type="button">Guardar</button>
  <span class="spin" aria-hidden="true"></span>
  <dialog class="dlg" id="dialogo"><h2>Diálogo</h2></dialog>
  <dialog id="hoja"><p>Hoja</p></dialog>`;

test.describe("movimiento", () => {
  test.describe("con movimiento reducido", () => {
    test.use({ reducedMotion: "reduce" });

    test("botón, diálogo y hoja sin duración; spinner sin rotación (AC-20)", async ({ page }) => {
      await montar(page, MARCADO);
      await page.locator("#dialogo").evaluate((d) => (d as HTMLDialogElement).show());
      for (const sel of [".btn", "#dialogo", "#hoja", ".spin"]) {
        const d = await duraciones(page, sel);
        expect(segundos(d.transicion), `${sel} transition-duration`).toEqual(segundos(d.transicion).map(() => 0));
        expect(segundos(d.animacion), `${sel} animation-duration`).toEqual(segundos(d.animacion).map(() => 0));
      }
      expect((await duraciones(page, ".spin")).nombre).toBe("none");
    });
  });

  test.describe("sin reducción", () => {
    test.use({ reducedMotion: "no-preference" });

    test("el botón anima color y pulsado; el spinner gira", async ({ page }) => {
      await montar(page, MARCADO);
      const btn = await duraciones(page, ".btn");
      expect(btn.propiedades).not.toMatch(/\ball\b/);
      expect(Math.max(...segundos(btn.transicion))).toBeGreaterThan(0);
      expect((await duraciones(page, ".spin")).nombre).toBe("spin");
    });

    test("diálogo y hoja: entrada 200 ms (--d-slow) y salida 140 ms (--d-exit) (AC-31)", async ({ page }) => {
      await montar(page, MARCADO);
      for (const sel of ["#dialogo", "#hoja"]) {
        const cerrado = await duraciones(page, sel);
        expect(cerrado.propiedades, sel).not.toMatch(/\ball\b/);
        const n = porPropiedad(cerrado).length;
        expect(porPropiedad(cerrado), `${sel} salida`).toEqual(Array(n).fill(0.14));
        await page.locator(sel).evaluate((d) => (d as HTMLDialogElement).showModal());
        expect(porPropiedad(await duraciones(page, sel)), `${sel} entrada`).toEqual(Array(n).fill(0.2));
        await page.locator(sel).evaluate((d) => (d as HTMLDialogElement).close());
        expect(porPropiedad(await duraciones(page, sel)), `${sel} salida tras cerrar`).toEqual(Array(n).fill(0.14));
      }
    });
  });
});

/* ───────────── Componentes base con todos sus estados (fase 3, tarea 3.1) ───────────── */

const ICONO = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5M12 16.5v.5"/></svg>`;

/** Una muestra de cada componente y estado de `direccion-v3.md` §5 (texto en el tono de §9). */
const COMPONENTES = `
<main style="padding:24px;display:flex;flex-direction:column;gap:16px;align-items:flex-start">
  <div class="row">
    <button class="btn" id="pri" type="button">Hacer los seis ítems</button>
    <button class="btn" id="pri-des" type="button" disabled>Hacer los seis ítems</button>
    <button class="btn" id="pri-carga" type="button" aria-busy="true"><span class="spin" aria-hidden="true"></span>Guardando</button>
  </div>
  <div class="row">
    <button class="btn sec" id="sec" type="button">Más tarde</button>
    <button class="btn sec" id="sec-des" type="button" disabled>Más tarde</button>
    <button class="btn q" id="dis" type="button">Ver el plan entero</button>
    <button class="btn q" id="dis-des" type="button" disabled>Ver el plan entero</button>
    <button class="btn sec pe" id="pe" type="button">Ir al día de hoy</button>
    <button class="btn ghost" id="alias-ghost" type="button">Más tarde</button>
    <button class="btn sec small" id="alias-small" type="button">Ir al día de hoy</button>
  </div>
  <div class="campo"><label for="c-rep">Correo</label><input id="c-rep" type="text" placeholder="nombre@correo.com"></div>
  <div class="campo"><label for="c-des">Correo</label><input id="c-des" type="text" value="nombre@correo.com" disabled></div>
  <div class="campo"><label for="c-err">Correo</label><input id="c-err" type="text" value="nombre.correo.com" aria-invalid="true" aria-describedby="c-err-m">
    <p class="campo-err" id="c-err-m">${ICONO}Falta la arroba. Escribe el correo completo.</p></div>
  <div class="row">
    <span class="chip" id="ch">Sin empezar</span>
    <span class="chip ac" id="ch-ac">12 para hoy</span>
    <span class="chip ok" id="ch-ok">Al día</span>
    <span class="chip bad" id="ch-bad">Floja</span>
    <span class="chip warn" id="ch-warn">Consolidar</span>
    <span class="chip warn" id="ch-aviso" data-aviso>Sin conexión</span>
  </div>
  <div class="badges" style="width:420px"><div class="badge" id="ins" data-on="0"><span class="bt">Primera semana</span></div>
    <div class="badge" id="ins-on" data-on="1" data-new="1"><span class="bt">Diez días seguidos</span><span class="new">nueva</span></div></div>
  <div class="tile" id="tile"><span class="l">Días hechos</span><span class="v">37/120</span></div>
  <div style="width:420px">
    <div class="meter flojo" id="dom-flojo"><span class="mn">Reading</span><span class="bar" role="img" aria-label="Reading 58 %, por debajo del 70 %"><i style="width:58%"></i></span><span class="mv">58 %, floja</span></div>
    <div class="meter" id="dom"><span class="mn">Listening</span><span class="bar" role="img" aria-label="Listening 82 %"><i style="width:82%"></i></span><span class="mv">82 %, bien</span></div>
  </div>
  <div class="listilla" style="width:420px">
    <button class="fila" id="fila" type="button"><span class="fila-t">Phrasal verbs</span><span class="fila-n">40 palabras</span></button>
    <button class="fila" id="fila-act" type="button" aria-current="true"><span class="fila-t">Collocations</span><span class="fila-n">36 palabras</span></button>
  </div>
  <div style="width:420px">
    <div class="card stepcard" id="paso-hecho" data-state="done"><div class="row"><span class="stepn" data-state="done">✓</span>Vocabulario</div></div>
    <div class="card stepcard" id="paso-act" data-state="now" aria-current="step"><div class="row"><span class="stepn" data-state="now">2</span>Escucha</div></div>
    <div class="card stepcard" id="paso-pend" data-state=""><div class="row"><span class="stepn" data-state="">3</span>Use of English</div></div>
  </div>
  <label class="task" id="casilla"><input type="checkbox"><span>Leer el texto en voz alta</span></label>
  <section class="card" id="tarjeta"><h2 class="h-sec">Lo que llevas</h2><p>Día 37 de 120, semana 8</p></section>
  <div class="banner" id="banner" role="alert">${ICONO}<div class="tx"><b>No se pudo guardar.</b><span>Tus pasos siguen en este dispositivo.</span></div><button class="btn sec pe" type="button">Reintentar</button></div>
  <div class="vacio" id="vacio"><p>Aún no has hecho un simulacro. Es tu línea de partida.</p><button class="btn sec" type="button">Hacer el primero</button></div>
  <div id="cargando" aria-busy="true" style="width:320px"><span class="esqueleto"></span><span class="esqueleto"></span></div>
  <dialog class="dlg" id="dlg"><h2 class="dlg-t">Cambiar de ruta</h2></dialog>
</main>`;

/** Valor calculado de una ficha, resuelto en un nodo de prueba (`rgb(…)` o la sombra). */
const ficha = (page: Page, nombre: string, prop: "background-color" | "box-shadow" = "background-color") =>
  page.evaluate(([n, p]) => {
    const d = document.createElement("div");
    d.style.setProperty(p, `var(${n})`);
    document.body.append(d);
    const v = getComputedStyle(d).getPropertyValue(p);
    d.remove();
    return v;
  }, [nombre, prop] as const);

const css = (page: Page, sel: string, prop: string, pseudo?: string) =>
  page.locator(sel).first().evaluate((n, [p, ps]) => getComputedStyle(n, ps ?? null).getPropertyValue(p as string), [prop, pseudo] as const);

const punteroFino = (page: Page) => page.evaluate(() => matchMedia("(hover:hover) and (pointer:fine)").matches);

/** Lleva el foco con el teclado hasta `sel` (para que valga `:focus-visible`). */
async function tabHasta(page: Page, sel: string): Promise<void> {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (await page.locator(sel).evaluate((n) => n === document.activeElement)) return;
  }
  throw new Error(`el tabulador no llega a ${sel}`);
}

async function anilloDeFoco(page: Page, sel: string): Promise<void> {
  await tabHasta(page, sel);
  expect(await css(page, sel, "outline-style"), `${sel} foco`).toBe("solid");
  expect(await css(page, sel, "outline-width"), `${sel} foco`).toBe("2px");
  expect(await css(page, sel, "outline-offset"), `${sel} foco`).toBe("2px");
  expect(await css(page, sel, "outline-color"), `${sel} foco`).toBe(await ficha(page, "--focus"));
}

async function pulsado(page: Page, sel: string): Promise<string> {
  await page.locator(sel).hover();
  await page.mouse.down();
  const t = await css(page, sel, "transform");
  await page.mouse.up();
  await page.mouse.move(0, 0);
  return t;
}

/** Tras pasar el ratón: con puntero fino `prop` pasa a `esperado`; en táctil no cambia (AC-11). */
async function hover(page: Page, sel: string, prop: string, esperado: string): Promise<void> {
  const antes = await css(page, sel, prop);
  await page.locator(sel).hover();
  expect(await css(page, sel, prop), `${sel} hover ${prop}`).toBe((await punteroFino(page)) ? esperado : antes);
  await page.mouse.move(0, 0);
}

const ESCALA_097 = "matrix(0.97, 0, 0, 0.97, 0, 0)";
const TRANSPARENTE = "rgba(0, 0, 0, 0)";

for (const tema of TEMAS) {
  test.describe(`componentes base (${tema})`, () => {
    // Sin duraciones: los estados se leen ya asentados (el movimiento se prueba arriba).
    test.use({ tema, reducedMotion: "reduce" });

    test.beforeEach(async ({ page }) => {
      await montar(page, COMPONENTES);
    });

    test("botón principal: reposo, hover, foco, pulsado, desactivado y cargando (AC-2, AC-3, AC-10, AC-11)", async ({ page }) => {
      expect(await css(page, "#pri", "background-color")).toBe(await ficha(page, "--fill"));
      expect(await css(page, "#pri", "color")).toBe(await ficha(page, "--on-fill"));
      expect(await css(page, "#pri", "font-weight")).toBe("600");
      await hover(page, "#pri", "background-color", await ficha(page, "--fill-hover"));
      await anilloDeFoco(page, "#pri");
      expect(await pulsado(page, "#pri")).toBe(ESCALA_097);
      expect(await css(page, "#pri-des", "background-color")).toBe(await ficha(page, "--bg-muted"));
      expect(await css(page, "#pri-des", "color")).toBe(await ficha(page, "--ink-3"));
      expect(await css(page, "#pri-des", "opacity")).toBe("1");
      await expect(page.locator("#pri-carga")).toHaveAttribute("aria-busy", "true");
      await expect(page.locator("#pri-carga")).toHaveText(/ando$/);
      expect([await css(page, "#pri-carga .spin", "width"), await css(page, "#pri-carga .spin", "height")]).toEqual(["16px", "16px"]);
    });

    test("botón secundario, discreto y pequeño, y los alias viejos (AC-10)", async ({ page }) => {
      expect(await css(page, "#sec", "background-color")).toBe(await ficha(page, "--bg"));
      expect(await css(page, "#sec", "border-top-color")).toBe(await ficha(page, "--border-control"));
      expect(await css(page, "#sec", "border-top-width")).toBe("1px");
      expect(await css(page, "#sec", "color")).toBe(await ficha(page, "--ink"));
      await hover(page, "#sec", "background-color", await ficha(page, "--bg-muted"));
      await anilloDeFoco(page, "#sec");
      expect(await pulsado(page, "#sec")).toBe(ESCALA_097);
      expect(await css(page, "#sec-des", "background-color")).toBe(await ficha(page, "--bg-muted"));
      expect(await css(page, "#sec-des", "color")).toBe(await ficha(page, "--ink-3"));
      expect(await css(page, "#sec-des", "opacity")).toBe("1");

      expect(await css(page, "#dis", "color")).toBe(await ficha(page, "--accent"));
      expect(await css(page, "#dis", "background-color")).toBe(TRANSPARENTE);
      await hover(page, "#dis", "background-color", await ficha(page, "--bg-muted"));
      expect(await pulsado(page, "#dis")).toBe(ESCALA_097);
      expect(await css(page, "#dis-des", "color")).toBe(await ficha(page, "--ink-3"));
      expect(await css(page, "#dis-des", "opacity")).toBe("1");

      const fino = await punteroFino(page);
      const alto = (await page.locator("#pe").boundingBox())!.height;
      expect(alto).toBeGreaterThanOrEqual(fino ? 36 : 44);
      if (fino) expect(alto).toBeLessThan((await page.locator("#sec").boundingBox())!.height);

      for (const p of ["background-color", "border-top-color", "color", "border-top-left-radius"]) {
        expect(await css(page, "#alias-ghost", p), `.btn.ghost = .btn.sec (${p})`).toBe(await css(page, "#sec", p));
      }
      for (const p of ["font-size", "padding-left", "min-height"]) {
        expect(await css(page, "#alias-small", p), `.btn.small = .btn.pe (${p})`).toBe(await css(page, "#pe", p));
      }
    });

    test("campo: reposo, hover, foco, desactivado, vacío y error (AC-10)", async ({ page }) => {
      expect(await css(page, "#c-rep", "border-top-color")).toBe(await ficha(page, "--border-control"));
      expect(await css(page, "#c-rep", "font-size")).toBe("16px");
      expect(await css(page, "#c-rep", "color", "::placeholder")).toBe(await ficha(page, "--ink-3"));
      await hover(page, "#c-rep", "border-top-color", await ficha(page, "--ink-2"));
      await anilloDeFoco(page, "#c-rep");
      expect(await css(page, "#c-des", "background-color")).toBe(await ficha(page, "--bg-muted"));
      expect(await css(page, "#c-err", "border-top-color")).toBe(await ficha(page, "--bad"));
      await expect(page.locator("#c-err")).toHaveAttribute("aria-invalid", "true");
      const mensaje = page.locator(`#${await page.locator("#c-err").getAttribute("aria-describedby")}`);
      await expect(mensaje).toBeVisible();
      await expect(mensaje.locator("svg")).toBeVisible();
      expect(await css(page, "#c-err-m", "color")).toBe(await ficha(page, "--bad"));
    });

    test("chips e insignias: neutro, ac, ok, bad, y --warn solo con data-aviso (AC-27)", async ({ page }) => {
      const pares: Array<[string, string, string]> = [
        ["#ch", "--bg-muted", "--ink-2"], ["#ch-ac", "--accent-soft", "--accent-ink"], ["#ch-ok", "--ok-soft", "--ok"],
        ["#ch-bad", "--bad-soft", "--bad"], ["#ch-warn", "--bg-muted", "--ink-2"], ["#ch-aviso", "--warn-soft", "--warn"],
      ];
      for (const [sel, fondo, texto] of pares) {
        expect(await css(page, sel, "background-color"), `${sel} fondo`).toBe(await ficha(page, fondo));
        expect(await css(page, sel, "color"), `${sel} texto`).toBe(await ficha(page, texto));
      }
      const warn = [await ficha(page, "--warn"), await ficha(page, "--warn-soft")];
      const sinAviso = await page.locator("main *:not([data-aviso])").evaluateAll((nodos, w) =>
        nodos.filter((n) => { const s = getComputedStyle(n); return w.includes(s.color) || w.includes(s.backgroundColor); }).map((n) => n.id || String(n.className)), warn);
      expect(sinAviso, "nodos con --warn sin data-aviso").toEqual([]);
      // Insignia bloqueada: apagada con su ficha, no con opacidad; la nueva se marca con borde, sin terracota.
      expect(await css(page, "#ins", "opacity")).toBe("1");
      expect(await css(page, "#ins", "background-color")).toBe(await ficha(page, "--bg-muted"));
      expect(await css(page, "#ins-on", "border-top-color")).toBe(await ficha(page, "--accent"));
      expect(await css(page, "#ins-on .new", "background-color")).toBe(await ficha(page, "--accent-soft"));
    });

    test("tile y barra de dominio: cifra v4 34/38 (30/34 por debajo de 960 px) y marca al 70 % con estado en texto (AC-26, AC-28, AC-54)", async ({ page }) => {
      const estrecho = (page.viewportSize()?.width ?? 0) < 960;
      expect(await css(page, "#tile .v", "font-size")).toBe(estrecho ? "30px" : "34px");
      expect(await css(page, "#tile .v", "line-height")).toBe(estrecho ? "34px" : "38px");
      expect(await css(page, "#tile .v", "font-stretch")).toBe("85%");
      expect(await css(page, "#tile .v", "font-variant-numeric")).toBe("tabular-nums");
      expect(await css(page, "#tile", "background-color")).toBe(await ficha(page, "--bg-muted"));
      expect(await css(page, "#tile .l", "text-transform")).toBe("none");

      expect(await css(page, "#dom .bar > i", "background-color")).toBe(await ficha(page, "--accent"));
      expect(await css(page, "#dom-flojo .bar > i", "background-color")).toBe(await ficha(page, "--bad"));
      expect(await css(page, "#dom .bar", "background-color")).toBe(await ficha(page, "--bg-muted"));
      const barra = (await page.locator("#dom .bar").boundingBox())!;
      const marca = await page.locator("#dom .bar").evaluate((n) => {
        const s = getComputedStyle(n, "::after");
        return { left: Number.parseFloat(s.left), ancho: Number.parseFloat(s.width), fondo: s.backgroundColor };
      });
      expect(Math.abs(marca.left - barra.width * 0.7), "marca al 70 %").toBeLessThanOrEqual(1);
      expect(marca.ancho).toBeGreaterThanOrEqual(2);
      expect(marca.fondo).toBe(await ficha(page, "--ink-3"));
      for (const sel of ["#dom .mv", "#dom-flojo .mv"]) {
        await expect(page.locator(sel)).toHaveText(/^\d+ %, \S+/);
        expect(await page.locator(sel).evaluate((n) => n.scrollWidth <= n.clientWidth), `${sel} cabe entero`).toBe(true);
      }
    });

    test("fila-tarjeta y fila actual, pasos por forma y casilla de 44 px (AC-9, AC-10)", async ({ page }) => {
      expect(await css(page, "#fila", "border-top-color")).toBe(await ficha(page, "--border"));
      expect(await css(page, "#fila", "background-color")).toBe(await ficha(page, "--bg"));
      await hover(page, "#fila", "border-top-color", await ficha(page, "--border-control"));
      await anilloDeFoco(page, "#fila");
      expect(await css(page, "#fila-act", "border-top-width")).toBe("2px");
      expect(await css(page, "#fila-act", "border-top-color")).toBe(await ficha(page, "--accent"));
      expect(await css(page, "#fila-act", "background-color")).toBe(await ficha(page, "--accent-soft"));
      await expect(page.locator("#fila-act")).toHaveAttribute("aria-current", "true");
      const [h1, h2] = [await page.locator("#fila").boundingBox(), await page.locator("#fila-act").boundingBox()];
      expect(h2!.height, "la fila actual no salta de alto").toBe(h1!.height);

      expect(await css(page, "#paso-act", "border-top-width")).toBe("2px");
      expect(await css(page, "#paso-act", "border-top-color")).toBe(await ficha(page, "--accent"));
      const marca = (estado: string) => `#paso-${estado} .stepn`;
      expect(await css(page, marca("hecho"), "background-color")).toBe(await ficha(page, "--ok-soft"));
      expect(await css(page, marca("hecho"), "color")).toBe(await ficha(page, "--ok"));
      expect(await css(page, marca("act"), "background-color")).toBe(await ficha(page, "--accent"));
      expect(await css(page, marca("act"), "color")).toBe(await ficha(page, "--on-accent"));
      expect(await css(page, marca("pend"), "background-color")).toBe(await ficha(page, "--bg"));
      expect(await css(page, marca("pend"), "border-top-color")).toBe(await ficha(page, "--border-control"));

      expect((await page.locator("#casilla").boundingBox())!.height).toBeGreaterThanOrEqual(44);
    });

    test("tarjeta, banner de error, estado vacío y esqueleto (AC-10)", async ({ page }) => {
      expect(await css(page, "#tarjeta", "background-color")).toBe(await ficha(page, "--bg"));
      expect(await css(page, "#tarjeta", "border-top-color")).toBe(await ficha(page, "--border"));
      expect(await css(page, "#banner", "background-color")).toBe(await ficha(page, "--bad-soft"));
      expect(await css(page, "#banner", "border-top-color")).toBe(await ficha(page, "--bad"));
      await expect(page.locator("#banner").getByRole("button", { name: "Reintentar" })).toBeVisible();
      await expect(page.locator("#vacio").getByRole("button")).toBeVisible();
      await expect(page.locator("#cargando")).toHaveAttribute("aria-busy", "true");
      for (const n of await page.locator("#cargando .esqueleto").all()) {
        expect((await n.boundingBox())!.height).toBeGreaterThan(0);
        const s = await n.evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.animationName, c.backgroundImage]; });
        expect(s).toEqual([await ficha(page, "--bg-muted"), "none", "none"]);
      }
    });

    test("radios v4 según su papel; sombra solo en tarjetas (--shadow) y diálogo (--shadow-dialog) (AC-25, AC-53)", async ({ page }) => {
      const radios: Array<[string, string]> = [
        ["#pri", "10px"], ["#sec", "10px"], ["#c-rep", "10px"], ["#fila", "10px"], ["#paso-act", "10px"], ["#banner", "10px"],
        ["#ch", "6px"], ["#ins", "6px"], [".esqueleto", "6px"],
        ["#tarjeta", "16px"], ["#tile", "16px"], ["#vacio", "16px"], ["#dlg", "16px"],
        ["#dom .bar", "999px"], ["#paso-act .stepn", "999px"],
      ];
      for (const [sel, r] of radios) expect(await css(page, sel, "border-top-left-radius"), `radio de ${sel}`).toBe(r);
      // El foco no cambia el radio del control.
      await tabHasta(page, "#pri");
      expect(await css(page, "#pri", "border-top-left-radius")).toBe("10px");

      await page.locator("#dlg").evaluate((d) => (d as HTMLDialogElement).showModal());
      expect(await css(page, "#dlg", "box-shadow")).toBe(await ficha(page, "--shadow-dialog", "box-shadow"));
      const sombra = await ficha(page, "--shadow", "box-shadow");
      const conSombra = await page.locator("main *:not(dialog)").evaluateAll((nodos) =>
        nodos.filter((n) => getComputedStyle(n).boxShadow !== "none")
          .map((n) => ({ nombre: n.id || String(n.className), tarjeta: n.classList.contains("card"), sombra: getComputedStyle(n).boxShadow })));
      expect(conSombra.map((n) => n.nombre), "la tarjeta lleva sombra").toContain("tarjeta");
      for (const n of conSombra) {
        expect(n.tarjeta, `${n.nombre}: solo las tarjetas (capa 1) llevan sombra`).toBe(true);
        expect(n.sombra, `${n.nombre}: con --shadow`).toBe(sombra);
      }
    });

    test("el terracota solo rellena el botón principal, con texto negro (AC-3)", async ({ page }) => {
      expect(await terracotaFueraDelBoton(page)).toEqual([]);
    });
  });
}

/**
 * Nodos de `main` que pintan `--fill`/`--fill-hover` como texto, borde, degradado o relleno de algo que no es el botón principal.
 * v4: en oscuro `--accent` es la misma lima que `--fill` y sí puede ser texto, trazo o barra (direccion-v4 §4), así que ese
 * color se descuenta; en claro la lima no coincide con `--accent` y se comprueba entera.
 */
async function terracotaFueraDelBoton(page: Page): Promise<string[]> {
  const acento = await ficha(page, "--accent");
  const fill = [await ficha(page, "--fill"), await ficha(page, "--fill-hover")].filter((c) => c !== acento);
  return page.locator("main *").evaluateAll((nodos, f) => nodos.flatMap((n) => {
    const s = getComputedStyle(n);
    const nombre = n.id || String(n.className);
    const out: string[] = [];
    if (f.includes(s.color)) out.push(`${nombre}: texto`);
    const bordes: Array<[string, string]> = [[s.borderTopColor, s.borderTopWidth], [s.borderRightColor, s.borderRightWidth], [s.borderBottomColor, s.borderBottomWidth], [s.borderLeftColor, s.borderLeftWidth]];
    if (bordes.some(([c, w]) => f.includes(c) && w !== "0px")) out.push(`${nombre}: borde`);
    if (f.some((c) => s.backgroundImage.includes(c))) out.push(`${nombre}: degradado`);
    if (f.includes(s.backgroundColor) && !n.matches(".btn:not(.sec):not(.q):not(.ghost):not(:disabled)")) out.push(`${nombre}: relleno`);
    return out;
  }), fill);
}

/* Tarea 3.4: el subrayado de `mark`/`.hl`, el día actual de `.progline` y el resto de rellenos
   decorativos que aún usaban el terracota (barras de reto y de tanda, pista, línea viva del guion)
   pasan a petróleo: el terracota queda solo en el botón principal (decisión del dueño en 0.2). */
const DECORATIVOS = `
<main>
  <p>Una <mark id="mark">palabra</mark> y <span class="hl" id="hl">otra</span> resaltadas.</p>
  <div class="progline"><i class="d"></i><i class="c" id="progline-c"></i><i></i></div>
  <div class="reto"><div class="goalbar"><i id="goalbar" style="width:40%"></i></div></div>
  <div class="ses-barra"><i id="ses-barra" style="width:40%"></i></div>
  <div class="pistas"><div class="pista" id="pista">Empieza por c.</div></div>
  <div class="guion"><p class="viva" id="guion-viva"><b>A:</b> <span lang="en">See you at six.</span></p></div>
</main>`;

for (const tema of TEMAS) {
  test.describe(`resaltes sin terracota (${tema})`, () => {
    test.use({ tema });

    test("mark, .hl, .progline i.c y rellenos decorativos no usan --fill (AC-3)", async ({ page }) => {
      await montar(page, DECORATIVOS);
      expect(await terracotaFueraDelBoton(page)).toEqual([]);
      for (const sel of ["#progline-c", "#goalbar", "#ses-barra"]) {
        expect(await css(page, sel, "box-shadow"), `${sel} sin sombra interior`).toBe("none");
      }
    });
  });
}
