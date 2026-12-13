/**
 * Árbol de navegación y mapa de rutas (rediseno-limpio, spec "Navegación").
 * Puro: sin DOM, sin estado, sin red. Lo pinta `nav.ts`.
 */

export type Item = { readonly id: string; readonly etiqueta: string; readonly icono: string };
/** Sin `items` es una entrada directa: su id es el de la vista. */
export type Grupo = Item & { readonly items?: readonly Item[]; /** Nombre en la barra inferior del móvil. */ readonly corto?: string };
export type Ruta = { vista: string; pestaña?: string; tutor?: boolean };

export const GRUPOS: readonly Grupo[] = [
  { id: "hoy", etiqueta: "Hoy", icono: "i-hoy" },
  { id: "destrezas", etiqueta: "Destrezas", icono: "i-skills", items: [
    { id: "gram", etiqueta: "Gramática", icono: "i-gram" },
    { id: "vocab", etiqueta: "Vocabulario", icono: "i-vocab" },
    { id: "input", etiqueta: "Reading & Listening", icono: "i-input" },
    { id: "writing", etiqueta: "Writing", icono: "i-writing" },
    { id: "speak", etiqueta: "Speaking", icono: "i-speak" },
  ] },
  { id: "practica", etiqueta: "Práctica y exámenes", corto: "Práctica", icono: "i-practice", items: [
    { id: "diag", etiqueta: "Diagnóstico", icono: "i-diag" },
    { id: "quiz", etiqueta: "Prueba rápida", icono: "i-quiz" },
    { id: "mock", etiqueta: "Simulacro", icono: "i-mock" },
    { id: "examenes", etiqueta: "Qué examen", icono: "i-exam" },
  ] },
  { id: "progreso", etiqueta: "Mi progreso", corto: "Progreso", icono: "i-progress", items: [
    { id: "seguimiento", etiqueta: "Mi seguimiento", icono: "i-progress" },
    { id: "errors", etiqueta: "Errores", icono: "i-errors" },
  ] },
  { id: "res", etiqueta: "Recursos", icono: "i-res" },
];

/** Vistas del menú del avatar: tienen ruta pero no grupo. */
const FUERA: Readonly<Record<string, string>> = { ajustes: "Ajustes", cuenta: "Cuenta", perfil: "Mi perfil" };

/** Pestañas de las vistas fusionadas; la primera es la de por defecto y no va en la ruta. */
export const PESTAÑAS: Readonly<Record<string, readonly string[]>> = {
  gram: ["unidades", "uoe"],
  vocab: ["tarjetas", "mias"],
};

const ALIAS: Readonly<Record<string, Ruta>> = {
  panel: { vista: "hoy" },
  plan: { vista: "hoy" },
  uoe: { vista: "gram", pestaña: "uoe" },
  mine: { vista: "vocab", pestaña: "mias" },
  tutor: { vista: "hoy", tutor: true },
};

const VISTAS = new Set([...GRUPOS.flatMap(g => g.items ? g.items.map(i => i.id) : [g.id]), ...Object.keys(FUERA)]);

/** `#hash` → ruta. Lo desconocido lleva a Hoy; `auth=…` no es ruta (lo consume `api.ts`). */
export function resolverRuta(hash: string): Ruta | null {
  const h = hash.replace(/^#/, "");
  if (h.startsWith("auth=")) return null;
  if (ALIAS[h]) return { ...ALIAS[h] };
  const [vista, pestaña] = h.split("/");
  if (!VISTAS.has(vista)) return { vista: "hoy" };
  const tabs = PESTAÑAS[vista];
  return tabs && pestaña && tabs.indexOf(pestaña) > 0 ? { vista, pestaña } : { vista };
}

/** Ruta → `hash` canónico (sin `#`). El panel del Tutor no va en la dirección. */
export function hashDe(r: Ruta): string {
  return r.pestaña ? r.vista + "/" + r.pestaña : r.vista;
}

/** Id del grupo que contiene la vista, o `null` si vive fuera del lateral. */
export function grupoDe(vista: string): string | null {
  const g = GRUPOS.find(g => g.items ? g.items.some(i => i.id === vista) : g.id === vista);
  return g ? g.id : null;
}

/** Dónde está `vista` para la barra superior: [grupo, vista], o [vista] si no cuelga de un grupo. */
export function migaDe(vista: string): string[] {
  for (const g of GRUPOS) {
    if (g.id === vista) return [g.etiqueta];
    const i = g.items?.find(x => x.id === vista);
    if (i) return [g.etiqueta, i.etiqueta];
  }
  return [FUERA[vista] ?? ""];
}
