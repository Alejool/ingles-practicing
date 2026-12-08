/**
 * "Buscar palabra" de Recursos (specs/recursos-didacticos): lógica pura.
 * Sin DOM, sin almacenamiento y sin red (ADR 0005).
 */

import { DESTINO_POR_DEFECTO, GRUPOS, HERRAMIENTAS } from "../data/herramientas.ts";
import type { GrupoHerramienta, Herramienta, RutaHerramienta } from "../data/herramientas.ts";

export const MAX_PALABRA = 60;

/** Quita espacios de los extremos, colapsa los internos y corta a 60 puntos de código. */
export function limpiarPalabra(texto: string): string {
  return [...texto.trim().replace(/\s+/g, " ")].slice(0, MAX_PALABRA).join("").trimEnd();
}

/**
 * URL de búsqueda, o null si la palabra queda vacía o el destino no tiene plantilla.
 * La palabra solo entra codificada en el hueco `{w}`; el resultado tiene que seguir
 * siendo https y en el host de la plantilla (AC-14).
 */
export function urlDeBusqueda(destino: Herramienta, texto: string): string | null {
  const palabra = limpiarPalabra(texto);
  const plantilla = destino.busqueda?.plantilla;
  if (!palabra || !plantilla) return null;
  const url = plantilla.replace("{w}", encodeURIComponent(palabra));
  try {
    const host = new URL(plantilla.replace("{w}", "")).host;
    const u = new URL(url);
    // href normalizado: una palabra ".." no puede comerse la ruta fija de la plantilla
    const fija = plantilla.slice(0, plantilla.indexOf("{w}"));
    return u.protocol === "https:" && u.host === host && u.href.startsWith(fija) ? url : null;
  } catch {
    return null; // plantilla rota: mejor no abrir nada
  }
}

/** Destinos del selector: los que admiten búsqueda y sirven para la ruta. */
export function destinosDeRuta(ruta: RutaHerramienta): Herramienta[] {
  return HERRAMIENTAS.filter((h) => h.busqueda && h.rutas.includes(ruta));
}

/** El destino guardado si sigue valiendo para la ruta; si no, el de D-5 (AC-24). */
export function destinoInicial(ruta: RutaHerramienta, guardado: string | null): string {
  return destinosDeRuta(ruta).some((h) => h.id === guardado) ? guardado : DESTINO_POR_DEFECTO[ruta];
}

/** Grupos de la ruta en el orden de GRUPOS, sin los vacíos (AC-2, AC-4). */
export function herramientasPorGrupo(
  ruta: RutaHerramienta,
  catalogo: Herramienta[] = HERRAMIENTAS,
): { grupo: GrupoHerramienta; titulo: string; items: Herramienta[] }[] {
  return GRUPOS
    .map((g) => ({ grupo: g.id, titulo: g.titulo, items: catalogo.filter((h) => h.grupo === g.id && h.rutas.includes(ruta)) }))
    .filter((g) => g.items.length > 0);
}

const COSTE = { "gratis": "Gratis", "gratis-con-limite": "Gratis con límite" } as const;
const CUENTA = { "sin-cuenta": "Sin cuenta", "opcional": "Cuenta opcional", "obligatoria": "Pide cuenta" } as const;

/** Los tres datos de acceso tal como se leen en la tarjeta (AC-3). */
export function etiquetasAcceso(h: Herramienta): [coste: string, cuenta: string, anuncios: string] {
  return [COSTE[h.coste], CUENTA[h.cuenta], h.anuncios ? "Con anuncios" : "Sin anuncios"];
}
