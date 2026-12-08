/**
 * Último destino de "Buscar palabra" (specs/recursos-didacticos, D-4).
 * Clave propia del aparato, fuera del progreso: no se sincroniza. Qué valor
 * sirve lo decide `destinoInicial` (buscar-palabra.ts).
 */

const CLAVE = "ruta-b1b2-diccionario";

export function leerDestino(): string | null {
  try { return localStorage.getItem(CLAVE); } catch { return null; }
}

export function guardarDestino(id: string): void {
  try { localStorage.setItem(CLAVE, id); } catch { /* modo privado o cuota llena: se usará el destino por defecto */ }
}
