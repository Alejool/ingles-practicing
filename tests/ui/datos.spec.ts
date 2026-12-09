import { test, expect, CLAVE_CUENTA, CLAVE_ESTADO, MARCADOR_LOCAL, leerProgresoReal } from "./fixtures.ts";
import { VISTAS, abrirApp, irAVista } from "./util/vistas.ts";
import { resolverRuta } from "../../src/scripts/rutas.ts";

/**
 * Caracterización de datos (rediseno-limpio 1.8, AC-22): con el alumno ficticio
 * cargado, recorrer todas las vistas no cambia el progreso guardado ni el
 * marcador de cuenta. Las únicas claves nuevas son las del aparato que la app
 * ya escribe hoy al arrancar y navegar (caracterizadas el 2026-12-08): id de
 * dispositivo (api.ts), versión de sincronización (sync.ts), caché de la
 * biblioteca (library.ts), módulos vistos y día del último latido (pulse.ts).
 */

const leerTodo = () => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!]));

test.use({ progresoReal: true });

test("recorrer las vistas no cambia el progreso; solo aparecen las claves del aparato de siempre", async ({ page }) => {
  await abrirApp(page);
  for (const [id] of VISTAS) await irAVista(page, id);
  await irAVista(page, "hoy");
  // Escrituras diferidas de la app: guardado (120 ms), logros vistos (5 s) y latido (8 s desde el arranque).
  await page.waitForTimeout(9_000);

  const despues: Record<string, string> = await page.evaluate(leerTodo);

  expect(JSON.parse(despues[CLAVE_ESTADO])).toEqual(await leerProgresoReal());
  expect(JSON.parse(despues[CLAVE_CUENTA])).toEqual(MARCADOR_LOCAL);
  expect(Object.keys(despues).sort()).toEqual([
    CLAVE_ESTADO, CLAVE_CUENTA,
    "ruta-b1b2-biblioteca", "ruta-b1b2-device", "ruta-b1b2-modulos-vistos", "ruta-b1b2-pulso", "ruta-b1b2-sync-version",
  ].sort());
  // Desde 4.4 se anota la vista canónica (hoy en vez de panel/plan; gram y vocab por sus pestañas).
  expect(JSON.parse(despues["ruta-b1b2-modulos-vistos"])).toEqual([...new Set(VISTAS.map(([ruta]) => resolverRuta(ruta)!.vista))]);
  expect(despues["ruta-b1b2-pulso"]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
