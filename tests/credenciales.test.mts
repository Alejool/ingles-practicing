/**
 * Validación de correo y contraseña en el cliente (src/scripts/credenciales.ts),
 * espejo de `Auth\Domain\Password` del servidor. cuenta-y-perfil 4.1 (AC-5).
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { CLAVE_MAX, CLAVE_MIN, errorDeClaveNueva, errorDeCorreo, largoClave } from "../src/scripts/credenciales.ts";

test("límites: 10 a 128 (NIST: máximo de al menos 64)", () => {
  assert.equal(CLAVE_MIN, 10);
  assert.equal(CLAVE_MAX, 128);
});

test("el largo cuenta puntos de código: tildes y emojis cuentan uno", () => {
  assert.equal(largoClave("ñáéíóúüç😀 "), 10);
  assert.equal(largoClave("😀😀"), 2);
});

test("contraseña nueva: mensajes iguales a los del servidor", () => {
  assert.equal(errorDeClaveNueva(""), "Escribe una contraseña de al menos 10 caracteres.");
  assert.equal(errorDeClaveNueva("123456789"), "Usa al menos 10 caracteres. Una frase corta es fácil de recordar y más segura.");
  assert.equal(errorDeClaveNueva("ñññññññññ"), "Usa al menos 10 caracteres. Una frase corta es fácil de recordar y más segura.");
  assert.equal(errorDeClaveNueva("a".repeat(129)), "Usa como mucho 128 caracteres.");
  assert.equal(errorDeClaveNueva("ñáéíóúüç😀 "), null);
  assert.equal(errorDeClaveNueva("  espacios  dentro "), null);
  assert.equal(errorDeClaveNueva("é".repeat(128)), null);
});

test("correo: vacío, sin dominio completo y válidos (punycode incluido)", () => {
  assert.equal(errorDeCorreo(""), "Escribe tu correo.");
  assert.equal(errorDeCorreo("   "), "Escribe tu correo.");
  assert.equal(errorDeCorreo("ana@correo"), "Falta el dominio completo, por ejemplo ana@correo.com.");
  assert.equal(errorDeCorreo("ana correo.com"), "Falta el dominio completo, por ejemplo ana@correo.com.");
  assert.equal(errorDeCorreo(" ana@correo.com "), null);
  assert.equal(errorDeCorreo("ana@xn--80ak6aa92e.xn--p1ai"), null);
});
