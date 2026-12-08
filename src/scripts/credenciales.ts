/**
 * Comprobaciones de correo y contraseña en el cliente (cuenta-y-perfil AC-5).
 * Mismas reglas y mensajes que `Auth\Domain\Password` del servidor, que es quien
 * decide: aquí solo se evita un viaje para un error evidente. Sin estado.
 */

export const CLAVE_MIN = 10;
export const CLAVE_MAX = 128;

/** Forma mínima; el servidor valida de verdad. Admite dominios punycode (`xn--p1ai`). */
const CORREO = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/** Caracteres como los cuenta el servidor (puntos de código: un emoji es uno). */
export function largoClave(clave: string): number {
  return Array.from(clave).length;
}

export function errorDeClaveNueva(clave: string): string | null {
  if (!clave) return "Escribe una contraseña de al menos 10 caracteres.";
  const largo = largoClave(clave);
  if (largo < CLAVE_MIN) return "Usa al menos 10 caracteres. Una frase corta es fácil de recordar y más segura.";
  if (largo > CLAVE_MAX) return "Usa como mucho 128 caracteres.";
  return null;
}

export function errorDeCorreo(correo: string): string | null {
  const limpio = correo.trim();
  if (!limpio) return "Escribe tu correo.";
  if (!CORREO.test(limpio)) return "Falta el dominio completo, por ejemplo ana@correo.com.";
  return null;
}
