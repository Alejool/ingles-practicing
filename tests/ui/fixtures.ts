import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { test as base, expect } from "@playwright/test";

import { HOY_FIXTURE } from "../fixtures/alumno-ficticio.mts";
import { simularApi, type ApiSimulada, type Manejadores } from "./fake-api.ts";

/**
 * Test extendido de la suite de interfaz.
 * - `api`: la API simulada (automática). Ampliable por archivo con
 *   `test.use({ manejadores: { "GET /api/x": () => ({ status: 200, body: … }) } })`.
 * - `cuentaLocal`: con `test.use({ cuentaLocal: true })`, `localStorage` arranca con
 *   un marcador de cuenta sin salida (el guardián deja entrar sin token) y el
 *   reloj de la página queda fijo en `HOY_FIXTURE`. Progreso vacío.
 * - `progresoReal`: igual que `cuentaLocal` y además con el progreso del alumno
 *   ficticio `tests/fixtures/progreso-alumno-ficticio.json` (generado, sin datos
 *   reales: tests/fixtures/alumno-ficticio.mts).
 * - Al terminar cada test falla si hubo errores de consola, excepciones de
 *   página, peticiones a `/api/**` sin simular o peticiones a terceros.
 * - Tema: `test.use({ tema: "light" })` (o `TEMAS` para recorrer los dos). Desde la
 *   dirección v4 el oscuro es el predeterminado aunque el sistema pida claro, así
 *   que `colorScheme` ya no cambia el tema: `tema` reproduce la elección del alumno
 *   (`theme` en el progreso sembrado y `data-theme` en el documento, para las
 *   páginas sin la app: componentes y landing). Sin `tema` se ve el oscuro.
 */

export const TEMAS = ["light", "dark"] as const;

export const CLAVE_ESTADO = "ruta-b1b2-v1";
export const CLAVE_CUENTA = "ruta-b1b2-cuenta";
/** Marcador de cuenta inventado (16 hex), dentro y sin salida. */
export const MARCADOR_LOCAL = { v: 1, id: "f1c7e0a5b2d94863", salida: null } as const;
export const FIXTURE_PROGRESO = fileURLToPath(new URL("../fixtures/progreso-alumno-ficticio.json", import.meta.url));
export { HOY_FIXTURE };

/** Página vacía del mismo origen donde se siembra `localStorage` sin que arranque la app. */
const SEMILLA = "/__semilla-tests__";

export async function leerProgresoReal(): Promise<unknown> {
  let texto: string;
  try {
    texto = await readFile(FIXTURE_PROGRESO, "utf8");
  } catch (e) {
    throw new Error(`Falta ${FIXTURE_PROGRESO} (tarea 1.6 de specs/rediseno-limpio): ${(e as Error).message}`);
  }
  return JSON.parse(texto);
}

type Opciones = { progresoReal: boolean; cuentaLocal: boolean; manejadores: Manejadores; tema: "light" | "dark" | null };
type Fijos = { api: ApiSimulada; vigilancia: void };

export const test = base.extend<Opciones & Fijos>({
  progresoReal: [false, { option: true }],
  cuentaLocal: [false, { option: true }],
  manejadores: [{}, { option: true }],
  tema: [null, { option: true }],

  api: [
    async ({ page, manejadores }, use) => {
      await use(await simularApi(page, manejadores));
    },
    { auto: true },
  ],

  vigilancia: [
    async ({ page, baseURL, progresoReal, cuentaLocal, tema, api }, use) => {
      const errores: string[] = [];
      const terceros: string[] = [];
      const origen = new URL(baseURL ?? "").origin;

      page.on("pageerror", (e) => errores.push(`excepción: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() !== "error") return;
        const url = m.location().url;
        // Los 404/5xx de /api/** los decide la API simulada; los no simulados ya se cuentan aparte.
        if (m.text().startsWith("Failed to load resource") && url.startsWith(`${origen}/api/`)) return;
        errores.push(`consola: ${m.text()}${url ? ` (${url})` : ""}`);
      });

      await page.route(
        (url) => url.origin !== origen,
        async (route) => {
          const url = route.request().url();
          terceros.push(url);
          await route.abort("blockedbyclient");
        },
      );

      if (tema) {
        await page.addInitScript((t) => {
          // Hay documentos (about:blank) que aún no tienen <html> al correr el script.
          const poner = () => document.documentElement?.setAttribute("data-theme", t);
          if (document.documentElement) poner();
          else document.addEventListener("DOMContentLoaded", poner, { once: true });
        }, tema);
      }

      if (progresoReal || cuentaLocal) {
        const datos: Record<string, string> = { [CLAVE_CUENTA]: JSON.stringify(MARCADOR_LOCAL) };
        if (progresoReal) {
          const progreso = (await leerProgresoReal()) as Record<string, unknown>;
          // shortcut: con cuentaLocal sin progreso no hay dónde guardar la elección; la app vuelve al oscuro.
          datos[CLAVE_ESTADO] = JSON.stringify(tema ? { ...progreso, theme: tema } : progreso);
        }
        await page.clock.setFixedTime(HOY_FIXTURE);
        await page.route(`**${SEMILLA}`, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>semilla</title>" }));
        await page.goto(SEMILLA);
        await page.evaluate((d) => { for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, datos);
        await page.unroute(`**${SEMILLA}`);
      }

      await use();

      expect(api.noSimuladas, "peticiones a /api sin simular").toEqual([]);
      expect(terceros, "peticiones a terceros").toEqual([]);
      expect(errores, "errores en la página").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
