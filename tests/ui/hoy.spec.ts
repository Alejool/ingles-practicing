import { test, expect } from "./fixtures.ts";
import { abrirApp } from "./util/vistas.ts";
import { dianas44, sinScrollHorizontal } from "./util/layout.ts";
import { TRACK } from "../../src/data/b1b2/index.ts";
import { buildDays } from "../../src/data/schedule.ts";

/**
 * Hoy (rediseno-limpio fase 5): un paso a la vista, una acción principal, y el
 * día que te toca es el mismo en toda la app. El alumno ficticio lleva hechos
 * los días 1–17 menos el 9 y tiene abierto el 18.
 */
const dias = buildDays(TRACK.weeks, TRACK.decks, (id) => {
  const u = TRACK.grammar.find((g) => g.id === id);
  return u ? `${u.n} · ${u.t}` : id;
}, { writingIds: TRACK.writing.map((w) => w.id), speakingIds: TRACK.speaking.map((s) => s.id), readings: TRACK.readingCount, listening: TRACK.listening.length });
const D18 = dias[17];

test.use({ progresoReal: true });
test.beforeEach(async ({ page }) => abrirApp(page));

const principales = "#v-hoy .btn:not(.sec):not(.q):not(.ghost):visible";

test("el título es el del día y nada contradice el día que toca", async ({ page }) => {
  await expect(page.locator("#t-hoy")).toHaveText(D18.t);
  await expect(page.locator("#hoySem")).toHaveText("Semana 4 de 24, día 18");
  await expect(page.locator("#hoyFuera")).toBeHidden();
  await expect(page.locator("#tiles")).toContainText("Día 18");
  await expect(page.locator("#nextup")).toContainText("Te saltaste el día 9");
});

test("el día saltado se abre desde la lista y se vuelve con un botón", async ({ page }) => {
  await page.getByRole("button", { name: "Te saltaste el día 9" }).click();
  await expect(page.locator("#t-hoy")).toHaveText(dias[8].t);
  await expect(page.locator("#hoyFueraTx")).toHaveText("Estás viendo el día 9. Vas por el 18.");
  await page.getByRole("button", { name: "Volver al día 18" }).click();
  await expect(page.locator("#t-hoy")).toHaveText(D18.t);
  await expect(page.locator("#t-hoy")).toBeFocused();
});

test("un paso elegido no se arrastra a otro día, y el punto débil abre su destreza", async ({ page }) => {
  await page.getByRole("button", { name: "Hacer ahora " + D18.blocks[2].name }).click();
  await page.getByRole("button", { name: "Te saltaste el día 9" }).click();
  await expect(page.locator("#t-ahora")).toHaveText(dias[8].blocks[0].name);
  await page.getByRole("button", { name: /^Punto débil: Mis palabras/ }).click();
  await expect(page).toHaveURL(/#vocab\/mias$/);
});

test("una sola acción principal, también con el paso abierto y con el día hecho sin ninguna", async ({ page }) => {
  await expect(page.locator(principales)).toHaveCount(1);
  await page.locator(principales).click();
  await expect(page.locator(".ahora-dentro")).toBeVisible();
  await expect(page.locator(principales)).toHaveCount(1);
  await page.getByRole("button", { name: "Dar el día por terminado" }).click();
  await expect(page.locator("#t-ahora")).toHaveText("Día 18 hecho");
  await expect(page.locator(principales)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Abrir el día 19" })).toBeVisible();
});

test("los pasos avanzan, admiten otro orden y cierran el día", async ({ page }) => {
  const titulo = page.locator("#t-ahora");
  await expect(titulo).toHaveText(D18.blocks[0].name);
  const ultimo = D18.blocks.length - 1;
  await page.getByRole("button", { name: "Hacer ahora " + D18.blocks[ultimo].name }).click();
  await expect(titulo).toHaveText(D18.blocks[ultimo].name);
  await expect(titulo).toBeFocused();
  await page.getByRole("button", { name: /Ya lo hice|siguiente paso/ }).click();
  // Antes, marcar un paso fuera de orden dejaba el día sin ninguno abierto.
  await expect(titulo).toHaveText(D18.blocks[0].name);
  for (let i = 0; i < ultimo; i++) await page.getByRole("button", { name: /Ya lo hice|siguiente paso|Terminar el día/ }).click();
  await expect(titulo).toHaveText("Día 18 hecho");
  await expect(page.locator(".reloj [data-estado=hecho]")).toHaveCount(D18.blocks.length);
  await page.getByRole("button", { name: "Desmarcar " + D18.blocks[1].name }).click();
  await page.getByRole("button", { name: "Hacer ahora " + D18.blocks[1].name }).click();
  await expect(titulo).toHaveText(D18.blocks[1].name);
});

test("al recargar tras terminar el día, se abre el siguiente", async ({ page }) => {
  await page.getByRole("button", { name: "Dar el día por terminado" }).click();
  const guardado = await page.evaluate(() => localStorage.getItem("ruta-b1b2-v1"));
  await page.addInitScript((v) => localStorage.setItem("ruta-b1b2-v1", v!), guardado);
  await page.reload();
  await expect(page.locator("#t-hoy")).toHaveText(dias[18].t);
});

test("la producción se escribe en el Tutor con la tarea puesta", async ({ page }) => {
  const d = dias.find((x) => x.n > 18 && x.blocks.at(-1)!.name === "Producción")!;
  await page.locator(".plegable summary").click();
  await page.locator("#calendario .dcell").nth(d.n - 1).click();
  await page.getByRole("button", { name: "Hacer ahora Producción" }).click();
  await page.getByRole("button", { name: "Escribirlo con el Tutor" }).click();
  await expect(page.locator("#chatIn")).toBeFocused();
  await expect(page.locator("#chatIn")).toHaveValue("Mi tarea de hoy: " + d.task + "\n\n");
  await expect(page.locator("#chatStop")).toBeHidden();
});

test("línea de los 45 minutos: un tramo por paso, con su duración y el actual marcado", async ({ page }) => {
  const li = page.getByRole("list", { name: "Los 45 minutos de hoy" }).locator("li");
  await expect(li).toHaveCount(D18.blocks.length);
  await expect(li.first()).toHaveAttribute("aria-current", "step");
  await expect(li.first()).toContainText(D18.blocks[0].min + ", ahora");
});

test("acción principal en la primera pantalla, sin scroll horizontal y dianas de 44 px", async ({ page }, info) => {
  const r = (await page.locator(principales).boundingBox())!;
  if (info.project.name !== "movil-320") expect(r.y + r.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await sinScrollHorizontal(page);
  if (info.project.name !== "escritorio") await dianas44(page, "#v-hoy button, #v-hoy summary");
});

test("ninguna vista escribe null, undefined ni NaN (AC-44)", async ({ page }) => {
  const malos = await page.locator("main").evaluate((m) => {
    const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
    const r: string[] = [];
    while (w.nextNode()) {
      const t = w.currentNode.textContent!.trim();
      if (/^(null|undefined|NaN)$|undefined|NaN/.test(t) && !w.currentNode.parentElement!.closest("[lang=en],script,style")) r.push(t);
    }
    return r;
  });
  expect(malos).toEqual([]);
});
