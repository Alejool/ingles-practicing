import { test, expect } from "./fixtures.ts";
import { abrirApp, irAVista } from "./util/vistas.ts";

/**
 * Fuente alojada (rediseno-limpio 2.4, AC-4). Las peticiones a terceros ya
 * están bloqueadas por fixtures.ts (cualquier petición a terceros falla), así que
 * Instrument Sans solo puede llegar de public/fonts/ (tarea 2.5).
 * `document.fonts.check` da verdadero también cuando no hay ninguna
 * @font-face de esa familia, por eso se exige además una cara cargada.
 */

test.use({ progresoReal: true });

test("Instrument Sans se carga desde el propio sitio, sin red de terceros", async ({ page }) => {
  await abrirApp(page);
  const fuente = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      check: document.fonts.check('600 16px "Instrument Sans"'),
      cargada: [...document.fonts].some((f) => f.family.replace(/["']/g, "") === "Instrument Sans" && f.status === "loaded"),
    };
  });
  expect(fuente).toEqual({ check: true, cargada: true });
});

// v4 (direccion-v4 §5): el `h1` de vista (display) va al 85 %; los `h2`, al 87,5 %.
test("body, h1, h2 y botones usan Instrument Sans; h1 al 85 % y h2 al 87,5 % de ancho", async ({ page }) => {
  await abrirApp(page);
  const familia = (sel: string) => page.locator(sel).first().evaluate((n) => getComputedStyle(n).fontFamily);
  const ancho = (sel: string) => page.locator(sel).first().evaluate((n) => getComputedStyle(n).fontStretch);

  expect(await familia("body")).toMatch(/^"?Instrument Sans/);
  expect(await familia("#v-hoy h1")).toMatch(/^"?Instrument Sans/);
  expect(await familia("button")).toMatch(/^"?Instrument Sans/);
  expect(await ancho("#v-hoy h1")).toBe("85%");

  await irAVista(page, "examenes");
  expect(await familia("#v-examenes h2")).toMatch(/^"?Instrument Sans/);
  expect(await ancho("#v-examenes h2")).toBe("87.5%");
});
