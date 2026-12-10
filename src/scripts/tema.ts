/**
 * Tema de la app y de las páginas públicas (specs/rediseno-limpio AC-57 a AC-63,
 * decisión del dueño 2026-12-09): cuatro elecciones, dónde se leen, qué papel
 * pintan y el menú del botón. No importa nada: la landing lo usa sin poder
 * tocar el progreso (tests/landing-aislada.test.mts) y `node:test` lo carga tal cual.
 * El script de `<head>` de Base.astro repite `leerEleccion` y `papel` en línea
 * para pintar antes del primer fotograma.
 */

export type Tema = "dark" | "light" | "auto" | "sepia";
export type Papel = Exclude<Tema, "auto">;

/** Elección de este aparato (AC-58): la escriben la app y las páginas públicas. */
export const CLAVE_TEMA = "ruta-b1b2-tema";
const CLAVE_PROGRESO = "ruta-b1b2-v1";
const SISTEMA_CLARO = "(prefers-color-scheme: light)";

export const OPCIONES_TEMA: ReadonlyArray<readonly [Tema, string, string]> = [
  ["dark", "Oscuro", "El de la app"],
  ["light", "Claro", "Papel de día"],
  ["auto", "Automático", "Como el sistema"],
  ["sepia", "Lectura cálida", "Papel sepia"],
];

export function esTema(v: unknown): v is Tema {
  return v === "dark" || v === "light" || v === "auto" || v === "sepia";
}

export function nombreTema(t: Tema): string {
  return OPCIONES_TEMA.find(([v]) => v === t)![1];
}

/** Solo la clave del aparato. */
export function leerPropia(almacen: Pick<Storage, "getItem"> | null): Tema | null {
  try {
    const v = almacen?.getItem(CLAVE_TEMA);
    return esTema(v) ? v : null;
  } catch { return null; }
}

/** La clave del aparato y, si no hay, el `theme` del progreso; nada válido = null (oscuro). */
export function leerEleccion(almacen: Pick<Storage, "getItem"> | null): Tema | null {
  const propia = leerPropia(almacen);
  if (propia) return propia;
  try {
    const p = JSON.parse(almacen?.getItem(CLAVE_PROGRESO) ?? "null");
    return esTema(p?.theme) ? p.theme : null;
  } catch { return null; }
}

export function papel(t: Tema | null, sistemaClaro: boolean): Papel {
  if (t === "auto") return sistemaClaro ? "light" : "dark";
  return t ?? "dark";
}

export function almacenLocal(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

let vigente: Tema | null = null;
let escuchando = false;

/** Pone `data-theme` y la barra del navegador; con `null` vuelve al oscuro de `:root`. */
export function pintarTema(t: Tema | null): void {
  vigente = t;
  const raiz = document.documentElement;
  if (t) raiz.setAttribute("data-theme", papel(t, matchMedia(SISTEMA_CLARO).matches));
  else raiz.removeAttribute("data-theme");
  pintarBarra();
  if (escuchando) return;
  escuchando = true;
  // Automático sigue al sistema en vivo (AC-62).
  matchMedia(SISTEMA_CLARO).addEventListener("change", () => { if (vigente === "auto") pintarTema("auto"); });
}

/**
 * La barra del navegador y la del móvil también se pintan (AC-63): sin esto, en
 * la app instalada queda una franja del color anterior encima del contenido.
 */
function pintarBarra(): void {
  const fondo = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  if (!fondo) return;
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove());
  const meta = document.createElement("meta");
  meta.name = "theme-color";
  meta.content = fondo;
  document.head.append(meta);
}

/**
 * Menú del botón de tema (AC-60), sobre el marcado de TemaBoton.astro:
 * `menuitemradio` con flechas, Inicio/Fin, Escape, Tab y clic fuera.
 */
export function montarMenuTema(
  caja: HTMLElement,
  elegir: (t: Tema) => void,
  actual: () => Tema,
  avisar: (mensaje: string) => void,
): { pintar: () => void } {
  const boton = caja.querySelector<HTMLButtonElement>(".tema-btn")!;
  const menu = caja.querySelector<HTMLElement>('[role="menu"]')!;
  const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));

  const pintar = () => items.forEach(b => b.setAttribute("aria-checked", String(b.dataset.temaValor === actual())));
  const fuera = (e: Event) => { if (!caja.contains(e.target as Node)) cerrar(false); };
  function cerrar(devolverFoco: boolean): void {
    if (menu.hidden) return;
    menu.hidden = true;
    boton.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", fuera, true);
    if (devolverFoco) boton.focus();
  }
  function abrir(): void {
    pintar();
    menu.hidden = false;
    boton.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", fuera, true);
    (items.find(b => b.getAttribute("aria-checked") === "true") ?? items[0]).focus();
  }

  boton.addEventListener("click", () => (menu.hidden ? abrir() : cerrar(true)));
  boton.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); abrir(); }
  });
  items.forEach(b => b.addEventListener("click", () => {
    const t = b.dataset.temaValor;
    if (!esTema(t)) return;
    elegir(t);
    pintar();
    cerrar(true);
    avisar("Tema: " + nombreTema(t));
  }));
  menu.addEventListener("keydown", e => {
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const n = items.length;
    const j = e.key === "ArrowDown" ? (i + 1) % n
      : e.key === "ArrowUp" ? (i - 1 + n) % n
      : e.key === "Home" ? 0
      : e.key === "End" ? n - 1 : -1;
    if (e.key === "Escape") { e.preventDefault(); cerrar(true); return; }
    if (e.key === "Tab") { cerrar(false); return; }
    if (j < 0) return;
    e.preventDefault();
    items[j].focus();
  });
  pintar();
  return { pintar };
}

/** Páginas públicas: solo escriben la clave del aparato, nunca el progreso (AC-58). */
export function montarTemaPublico(avisar: (mensaje: string) => void): void {
  // La última elección en memoria: si el almacenamiento falla, el menú sigue marcando lo que se ve.
  let elegido = leerEleccion(almacenLocal());
  // Sin elección no se toca nada: el script de <head> ya dejó el oscuro.
  if (elegido) pintarTema(elegido);
  const caja = document.querySelector<HTMLElement>("[data-tema]");
  if (!caja) return;
  montarMenuTema(caja, t => {
    elegido = t;
    try { localStorage.setItem(CLAVE_TEMA, t); } catch { /* sin almacenamiento: vale hasta recargar */ }
    pintarTema(t);
  }, () => elegido ?? "dark", avisar);
}
