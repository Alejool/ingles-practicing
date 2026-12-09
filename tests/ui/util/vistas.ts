import { expect, type Page } from "@playwright/test";

/** Vistas de la app y cómo se llega a ellas (caracterizacion.spec y datos.spec). */

/** [id de vista, h1]. Son 19 desde que cuenta-y-perfil añadió "Mi perfil" (la tarea decía 18). */
export const VISTAS: ReadonlyArray<readonly [string, string]> = [
  ["panel", "Dónde estás hoy"],
  ["examenes", "Qué examen presentar"],
  ["diag", "Prueba de nivel"],
  ["plan", "Qué toca hoy"],
  ["gram", "Las 18 unidades que deciden tu nota"],
  ["vocab", "Vocabulario"],
  ["mine", "El cuaderno de lo que se te atraganta"],
  ["uoe", "Use of English"],
  ["writing", "Escribir para el corrector"],
  ["input", "Entrada: oír y leer con método"],
  ["speak", "Hablar solo, con cronómetro y corrección"],
  ["quiz", "Cinco minutos para saber por dónde vas"],
  ["mock", "Examen cronometrado"],
  ["errors", "Tu lista negra personal"],
  ["tutor", "Conversación con corrección"],
  ["res", "Con qué material trabajar"],
  ["ajustes", "Configuración de la app"],
  ["cuenta", "Entrar y sincronizar"],
  ["perfil", "Mi perfil"],
];

export async function abrirApp(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator("body.listo")).toHaveCount(1);
}

export async function irAVista(page: Page, id: string): Promise<void> {
  await page.locator(`#nav button[data-go="${id}"]`).click();
  await expect(page.locator(`#v-${id}`)).toHaveClass(/\bon\b/);
}
