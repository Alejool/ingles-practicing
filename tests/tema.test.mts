/**
 * Lógica pura del tema (specs/rediseno-limpio AC-57, AC-58; decisión del dueño 2026-12-09):
 * qué elecciones valen, de dónde se leen y qué papel pinta cada una.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { CLAVE_TEMA, OPCIONES_TEMA, esTema, leerEleccion, papel } from "../src/scripts/tema.ts";

function almacen(datos: Record<string, string>): Pick<Storage, "getItem"> {
  return { getItem: (k: string) => datos[k] ?? null };
}

test("cuatro elecciones en el orden del menú: Oscuro, Claro, Automático, Lectura cálida", () => {
  assert.deepEqual(OPCIONES_TEMA.map(([v, n]) => [v, n]), [
    ["dark", "Oscuro"], ["light", "Claro"], ["auto", "Automático"], ["sepia", "Lectura cálida"],
  ]);
  for (const v of ["dark", "light", "auto", "sepia"]) assert.ok(esTema(v));
  for (const v of [null, undefined, "", "system", "Dark", 1]) assert.ok(!esTema(v));
});

test("la clave del aparato manda sobre el progreso; sin ninguna, null", () => {
  assert.equal(CLAVE_TEMA, "ruta-b1b2-tema");
  assert.equal(leerEleccion(almacen({ [CLAVE_TEMA]: "sepia", "ruta-b1b2-v1": JSON.stringify({ theme: "light" }) })), "sepia");
  assert.equal(leerEleccion(almacen({ "ruta-b1b2-v1": JSON.stringify({ theme: "light" }) })), "light");
  assert.equal(leerEleccion(almacen({ "ruta-b1b2-v1": JSON.stringify({ theme: null }) })), null);
  assert.equal(leerEleccion(almacen({})), null);
  assert.equal(leerEleccion(null), null);
});

test("valores desconocidos o progreso roto se ignoran sin lanzar", () => {
  assert.equal(leerEleccion(almacen({ [CLAVE_TEMA]: "neón", "ruta-b1b2-v1": JSON.stringify({ theme: "dark" }) })), "dark");
  assert.equal(leerEleccion(almacen({ "ruta-b1b2-v1": "{roto" })), null);
  assert.equal(leerEleccion(almacen({ "ruta-b1b2-v1": JSON.stringify({ theme: "rosa" }) })), null);
  assert.equal(leerEleccion({ getItem: () => { throw new Error("sin almacenamiento"); } }), null);
});

test("papel: null es oscuro, Automático sigue al sistema, el resto es lo que dice", () => {
  assert.equal(papel(null, true), "dark");
  assert.equal(papel("auto", true), "light");
  assert.equal(papel("auto", false), "dark");
  assert.equal(papel("dark", true), "dark");
  assert.equal(papel("light", false), "light");
  assert.equal(papel("sepia", false), "sepia");
});
