import type { Page } from "@playwright/test";

import { test, expect, CLAVE_ESTADO } from "./fixtures.ts";
import { abrirApp, irAVista } from "./util/vistas.ts";
import { dianas44, sinScrollHorizontal } from "./util/layout.ts";
import { TRACK } from "../../src/data/b1b2/index.ts";

/** Vocabulario (rediseno-limpio fase 6): lo que toca con un botón, reglas de cajas honestas y Mis palabras útil. */

const ficha = (page: Page, clave: string) =>
  page.evaluate(([k, c]) => JSON.parse(localStorage.getItem(k)!).tracks.b1b2.srs[c], [CLAVE_ESTADO, clave]);
const srs = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).tracks.b1b2.srs, CLAVE_ESTADO);
const carta = (es: string, deck?: string) => {
  for (const d of TRACK.decks) if (!deck || d.id === deck) { const i = d.cards.findIndex((c) => c[2] === es); if (i >= 0) return { clave: `${d.id}:${i}`, en: d.cards[i][0] }; }
  throw new Error("carta no encontrada: " + es);
};
const principales = "#v-vocab [role=tabpanel]:not([hidden]) .btn:not(.sec):not(.q):not(.ghost):visible";

test.use({ progresoReal: true });
test.beforeEach(async ({ page }) => { await abrirApp(page); await irAVista(page, "vocab"); });

test("lo que toca va arriba, con una sola acción principal y los números reales", async ({ page }) => {
  await expect(page.locator(".voc-que h3")).toHaveText("41 tarjetas por repasar");
  await expect(page.locator(principales)).toHaveCount(1);
  const b = (await page.locator(principales).boundingBox())!;
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await expect(page.locator(".voc-mazos .fila")).toHaveCount(TRACK.decks.length);
  await expect(page.getByRole("button", { name: /^Colocaciones/ })).toContainText("0 de 62 palabras vistas");
  await expect(page.getByRole("button", { name: /^Colocaciones/ })).toContainText("Empezar");
  await sinScrollHorizontal(page);
});

test("los filtros conservan el foco y cuentan bien", async ({ page }) => {
  const f = page.getByRole("button", { name: /^Por repasar/ });
  await expect(f).toContainText("2");
  await f.click();
  await expect(f).toHaveAttribute("aria-pressed", "true");
  await expect(f).toBeFocused();
  await expect(page.locator(".voc-mazos .fila")).toHaveCount(2);
});

test("repasar: una tanda de diez, con el teclado, hasta el resumen", async ({ page }) => {
  await page.locator("#vocModo").selectOption("reconocer");
  await page.locator(principales).click();
  await expect(page.locator(".ses-cuerpo")).toBeFocused();
  for (let i = 1; i <= 10; i++) {
    await expect(page.locator(".ses-cab .mono")).toHaveText(`${i} / 10`);
    await page.keyboard.press("1");
    await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  }
  await expect(page.locator("#vocFin")).toHaveText("Tanda terminada");
  await expect(page.locator("#vocFin")).toBeFocused();
  await expect(page.locator(".res-num")).toHaveText(/^\d+ de 10$/);
  await expect(page.getByRole("button", { name: "Otra tanda" })).toBeVisible();
});

test("palabras nuevas: primero se enseñan y luego se preguntan", async ({ page }) => {
  await page.locator("#vocModo").selectOption("inverso");
  await page.getByRole("button", { name: /^Colocaciones/ }).click();
  const nuevas: string[] = [];
  for (let i = 0; i < 5; i++) {
    await expect(page.locator(".ses-modo")).toHaveText("Palabra nueva");
    nuevas.push((await page.locator(".ses-term").textContent())!);
    await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  }
  expect(nuevas).toEqual(TRACK.decks.find((d) => d.id === "coll")!.cards.slice(0, 5).map((c) => c[0]));
  expect(Object.keys(await srs(page)).filter((k) => k.startsWith("coll:"))).toEqual([]);
  await expect(page.locator(".opciones .opt")).toHaveCount(4);
  await page.locator(".opciones .opt", { hasText: nuevas[0] }).first().click();
  await expect(page.locator(".fb")).toContainText("Correcto");
  expect((await ficha(page, "coll:0")).b).toBe(2);
});

test("escribir: con pista no baja ni sube de caja; «No la sé» enseña la respuesta y se puede repetir", async ({ page }) => {
  await page.locator("#vocModo").selectOption("escribir");
  await page.getByRole("button", { name: /^Núcleo B1/ }).click();
  const una = carta((await page.locator(".ses-term").textContent())!, "b1");
  const antes = await ficha(page, una.clave);
  await page.getByRole("button", { name: /^Pista/ }).click();
  await page.locator("#vocIn").fill(una.en.toUpperCase().replace(/'/g, "’"));
  await page.keyboard.press("Enter");
  await expect(page.locator(".fb")).toContainText("Bien, con ayuda");
  const despues = await ficha(page, una.clave);
  expect(despues.b).toBe(antes.b);
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();

  const otra = carta((await page.locator(".ses-term").textContent())!, "b1");
  await page.getByRole("button", { name: "No la sé" }).click();
  await expect(page.locator(".fb")).toContainText("Era: " + otra.en);
  expect((await ficha(page, otra.clave)).b).toBe(1);
  for (let i = 0; i < 8; i++) {
    await page.getByRole("button", { name: "Siguiente", exact: true }).click();
    await page.locator("#vocIn").fill(carta((await page.locator(".ses-term").textContent())!, "b1").en);
    await page.getByRole("button", { name: "Comprobar" }).click();
  }
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(page.locator(principales)).toHaveText("Repetir la fallada");
  await page.locator(principales).click();
  await expect(page.locator(".ses-cab .mono")).toHaveText("1 / 1");
});

test("desde el plan se entra directo al mazo del día", async ({ page }) => {
  await irAVista(page, "hoy");
  await page.locator("#v-plan .stepcard .btn").first().click();
  await page.getByRole("button", { name: "Estudiarlas con repetición espaciada" }).click();
  await expect(page.locator("#vocabApp .sesion")).toBeVisible();
});

test.describe("Mis palabras", () => {
  test.beforeEach(async ({ page }) => irAVista(page, "vocab/mias"));

  test("«No me acuerdo» enseña la respuesta y la palabra vuelve hoy", async ({ page }) => {
    await expect(page.locator("#mineOut h3").first()).toHaveText("Queda 1 por escribir");
    await page.getByRole("button", { name: "No me acuerdo" }).click();
    await expect(page.locator("#mineOut .explain")).toContainText("take for granted");
    await expect(page.locator("#mineOut .explain")).toContainText("Te la vuelvo a preguntar hoy");
    await page.getByRole("button", { name: "Siguiente", exact: true }).click();
    await expect(page.locator("#mineIn")).toBeFocused();
  });

  test("practicar una que no toca funciona y no mueve su caja", async ({ page }) => {
    await page.getByRole("button", { name: "Practicar be keen on" }).click();
    await expect(page.locator("#mineOut h3").first()).toHaveText("Práctica libre");
    await page.locator("#mineIn").fill("be keen on");
    await page.keyboard.press("Enter");
    await expect(page.locator("#mineOut .explain")).toContainText("Sigue en la caja 3");
  });

  test("añadir: campos con nombre, aviso si falta algo y la palabra entra", async ({ page }) => {
    await page.getByLabel("En inglés", { exact: true }).fill("reluctant");
    await page.getByRole("button", { name: "Añadir al cuaderno" }).click();
    await expect(page.getByLabel("Qué significa")).toBeFocused();
    await page.getByLabel("Qué significa").fill("reacio");
    await page.keyboard.press("Enter");
    await expect(page.locator(".cuaderno li")).toHaveCount(3);
    await expect(page.locator(principales)).toHaveCount(1);
  });

  test("sin scroll horizontal y dianas de 44 px", async ({ page }, info) => {
    await sinScrollHorizontal(page);
    if (info.project.name !== "escritorio") await dianas44(page, "#v-vocab button, #v-vocab summary, #v-vocab select");
  });
});
