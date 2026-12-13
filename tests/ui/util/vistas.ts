import { expect, type Page } from "@playwright/test";

import { resolverRuta } from "../../../src/scripts/rutas.ts";

/**
 * Vistas de la app y cómo se llega a ellas (caracterizacion.spec y datos.spec).
 *
 * [ruta, encabezado que debe verse, su texto]. Eran 19 módulos con su `h1`;
 * desde la navegación nueva (rediseno-limpio 4.5) Panel y Plan son Hoy, y Use of
 * English y Mis palabras son pestañas de Gramática y Vocabulario: cada parte
 * fusionada se comprueba por el título de su panel, con el mismo texto de antes.
 * Ajustes, Cuenta, Mi perfil y Tutor no están en el lateral: se abren por la ruta,
 * igual que todas en el móvil, donde no hay lateral (shell.spec prueba la barra inferior).
 */
export const VISTAS: ReadonlyArray<readonly [string, string, string | RegExp]> = [
  // El h1 de Hoy es el título del día abierto.
  ["hoy", "#v-hoy h1", /^(?!Qué toca hoy$).+/],
  ["examenes", "#v-examenes h1", "Qué examen presentar"],
  ["diag", "#v-diag h1", "Prueba de nivel"],
  ["gram", "#p-gram-unidades h2", "Las 18 unidades que deciden tu nota"],
  ["gram/uoe", "#v-uoe h2", "Use of English"],
  ["vocab", "#p-vocab-tarjetas h2", "Vocabulario"],
  ["vocab/mias", "#v-mine h2", "El cuaderno de lo que se te atraganta"],
  ["writing", "#v-writing h1", "Escribir para el corrector"],
  ["input", "#v-input h1", "Entrada: oír y leer con método"],
  ["speak", "#v-speak h1", "Hablar solo, con cronómetro y corrección"],
  ["quiz", "#v-quiz h1", "Cinco minutos para saber por dónde vas"],
  ["mock", "#v-mock h1", "Examen cronometrado"],
  ["errors", "#v-errors h1", "Tu lista negra personal"],
  ["tutor", "#tutorCaja h2", "Tutor"],
  ["res", "#v-res h1", "Con qué material trabajar"],
  ["ajustes", "#v-ajustes h1", "Configuración de la app"],
  ["cuenta", "#v-cuenta h1", "Entrar y sincronizar"],
  ["perfil", "#v-perfil h1", "Mi perfil"],
];

export async function abrirApp(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator("body.listo")).toHaveCount(1);
}

/** Llega a `ruta` como lo haría el estudiante: por el lateral (y la pestaña) o, si no está en él, por la dirección. */
export async function irAVista(page: Page, ruta: string): Promise<void> {
  const r = resolverRuta(ruta)!;
  const enlace = page.locator(`#nav a[data-go="${r.vista}"]`);
  if (!r.tutor && (await enlace.count()) && (await page.locator("#rail").isVisible())) {
    if (!(await enlace.isVisible())) {
      const lista = await enlace.evaluate((a) => a.closest("ul")!.id);
      await page.locator(`#nav .grp-btn[aria-controls="${lista}"]`).click();
    }
    await enlace.click();
    const tab = page.locator(`#v-${r.vista} [role="tab"][data-ruta="${ruta}"]`);
    if (r.pestaña) await tab.click();
  } else {
    await page.evaluate((h) => { location.hash = h; }, ruta);
  }
  if (r.tutor) await expect(page.locator("#tutorCaja")).toBeVisible();
  else await expect(page.locator(`#v-${r.vista}`)).toHaveClass(/\bon\b/);
}
