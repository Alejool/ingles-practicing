/** Módulos, navegación por hash y tema claro/oscuro. */

import { S } from "./state";
import { $, $$, el } from "./dom";
import { anotarVisita } from "./pulse";
import { GRUPOS, grupoDe, hashDe, resolverRuta } from "./rutas";
import type { Ruta } from "./rutas";
import { callar } from "./voice";

/** Cada vista se vuelve a pintar al entrar en ella: así ve lo que hiciste en otra. */
let repintar: (r: Ruta) => void = () => {};
export function setModuleRenderer(fn: (r: Ruta) => void): void { repintar = fn; }

/** Quién abre el Tutor cuando la ruta lo pide (`#tutor`). */
let abrirTutor: () => void = () => {};
export function setTutorOpener(fn: () => void): void { abrirTutor = fn; }

/** Hash canónico de lo que se ve ahora: `hashchange` no repinta si ya estamos ahí. */
let actual = "";
/** Grupos desplegados mientras la página siga abierta (AC-N2). */
const abiertos = new Set<string>();

/**
 * Navega a `destino` (id viejo o nuevo, con o sin `#`). Los alias se resuelven
 * aquí (AC-N4): con `reemplazar` la dirección se corrige con `replaceState`, sin
 * entrada nueva; sin él se añade al historial, como siempre.
 */
export function go(destino: string, { reemplazar = false, foco = false } = {}): void {
  let r = resolverRuta(destino) ?? { vista: "hoy" };
  if (!document.getElementById("v-" + r.vista)) r = { vista: "hoy" };
  const hash = hashDe(r);
  actual = hash;
  anotarVisita(r.vista);
  // Un audio no sigue sonando al cambiar de módulo.
  callar();
  try { repintar(r); } catch (e) { console.error("[nav] falló al repintar", hash, e); }
  $$(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + r.vista));
  // Pestañas de las vistas fusionadas: la de la ruta, seleccionada y única parada de Tab.
  $$<HTMLElement>(`#v-${r.vista} [role="tab"]`).forEach(t => {
    const sel = t.dataset.ruta === hash;
    t.setAttribute("aria-selected", String(sel));
    t.tabIndex = sel ? 0 : -1;
    const panel = document.getElementById(t.getAttribute("aria-controls")!);
    if (panel) panel.hidden = !sel;
  });
  const g = grupoDe(r.vista);
  if (g) abiertos.add(g);
  pintarNav();
  if (r.tutor) abrirTutor();
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  if (location.hash !== "#" + hash) {
    if (reemplazar) history.replaceState(history.state, "", "#" + hash);
    else location.hash = hash;
  }
  if (foco) {
    const h = $<HTMLElement>(`#v-${r.vista} h1`);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
}

/** `hashchange` (escrito a mano o "Atrás"): los alias se corrigen sin entrada nueva. */
export function alCambiarHash(): void {
  const r = resolverRuta(location.hash);
  if (!r) return;
  if (hashDe(r) === actual && !r.tutor) {
    if (location.hash !== "#" + actual) history.replaceState(history.state, "", "#" + actual);
    return;
  }
  go(location.hash, { reemplazar: true });
}

function icono(id: string, clase = "i"): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(ns, "svg");
  s.setAttribute("class", clase);
  s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS(ns, "use");
  u.setAttribute("href", "#" + id);
  s.append(u);
  return s;
}

function enlace(id: string, etiqueta: string, ico: string, clase: string): HTMLElement {
  return el("a", {
    class: clase, href: "#" + id, "data-go": id,
    onclick: (e: MouseEvent) => { e.preventDefault(); go(id, { foco: true }); },
  }, icono(ico), el("span", { class: "lbl" }, etiqueta), el("span", { class: "tip", "aria-hidden": "true" }, etiqueta));
}

/** Preferencia del lateral contraído: del aparato, fuera del progreso (D-N3, AC-22). */
const CLAVE_LATERAL = "ruta-ui-lateral";

function setLateral(modo: "expandido" | "contraido", guardar: boolean): void {
  const app = $(".app");
  const b = $("#collapseBtn");
  if (!app || !b) return;
  app.dataset.lateral = modo;
  const texto = modo === "expandido" ? "Contraer menú" : "Expandir menú";
  b.setAttribute("aria-expanded", String(modo === "expandido"));
  b.querySelector(".lbl")!.textContent = texto;
  b.querySelector(".tip")!.textContent = texto;
  if (guardar) try { localStorage.setItem(CLAVE_LATERAL, modo); } catch { /* sin almacenamiento: dura esta visita */ }
}

/** Botón Contraer/Expandir menú (AC-N7). */
export function montarLateral(): void {
  let guardado: string | null = null;
  try { guardado = localStorage.getItem(CLAVE_LATERAL); } catch { /* modo privado: expandido */ }
  setLateral(guardado === "contraido" ? "contraido" : "expandido", false);
  $("#collapseBtn")?.addEventListener("click", () =>
    setLateral($(".app")?.dataset.lateral === "contraido" ? "expandido" : "contraido", true));
}

/** Pinta el árbol de `rutas.ts` en `#nav`: entradas directas y grupos plegables (disclosure, plan N-3). */
export function buildNav(): void {
  const nav = $("#nav");
  if (!nav) return;
  nav.replaceChildren(...GRUPOS.map(g => {
    if (!g.items) return el("div", { class: "grp" }, enlace(g.id, g.etiqueta, g.icono, "item top"));
    const lista = el("ul", { class: "sub", id: "g-" + g.id, hidden: "" },
      // Mi seguimiento entra cuando exista su vista (landing-y-acceso fase 8).
      g.items.filter(i => document.getElementById("v-" + i.id)).map(i => el("li", {}, enlace(i.id, i.etiqueta, i.icono, "item"))));
    const boton = el("button", {
      class: "grp-btn", type: "button", "aria-expanded": "false", "aria-controls": lista.id, "data-grp": g.id,
      onclick: () => { if (abiertos.has(g.id)) abiertos.delete(g.id); else abiertos.add(g.id); pintarNav(); },
    }, icono(g.icono),
      el("span", { class: "lbl" }, g.etiqueta),
      el("span", { class: "mark", "aria-hidden": "true" }), icono("i-chev", "i i-sm chev"));
    return el("div", { class: "grp" }, boton, lista);
  }));
}

/**
 * El foco se queda en la pestaña (APG). Va en una tarea porque algunas partes
 * enfocan su campo al pintarse en otra (mine.ts), y eso dejaría las flechas sin pestaña.
 */
function irAPestaña(t: HTMLElement): void {
  go(t.dataset.ruta!);
  setTimeout(() => t.focus(), 0);
}

/** Pestañas (APG, activación automática): clic, flechas, Inicio y Fin cambian la ruta. */
export function montarPestañas(): void {
  document.addEventListener("click", e => {
    const t = (e.target as Element).closest<HTMLElement>('[role="tab"][data-ruta]');
    if (t) irAPestaña(t);
  });
  document.addEventListener("keydown", e => {
    const t = (e.target as Element).closest<HTMLElement>('[role="tab"][data-ruta]');
    if (!t) return;
    const tabs = $$<HTMLElement>('[role="tab"]', t.parentElement!);
    const i = tabs.indexOf(t);
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    irAPestaña(tabs[(j + tabs.length) % tabs.length]);
  });
}

/** Estado del lateral: grupos abiertos, grupo con la vista actual e ítem actual. */
function pintarNav(): void {
  const vista = actual.split("/")[0];
  const g = grupoDe(vista);
  $$<HTMLButtonElement>("#nav .grp-btn").forEach(b => {
    const id = b.dataset.grp!;
    const abierto = abiertos.has(id);
    b.setAttribute("aria-expanded", String(abierto));
    const lista = document.getElementById(b.getAttribute("aria-controls")!);
    if (lista) lista.hidden = !abierto;
    b.classList.toggle("has-cur", id === g);
    // El nombre accesible dice lo que la marca enseña (AC-N6).
    const etiqueta = b.querySelector(".lbl")!.textContent!;
    if (id === g && !abierto) b.setAttribute("aria-label", etiqueta + ", contiene la vista actual");
    else b.removeAttribute("aria-label");
  });
  $$<HTMLElement>("#nav [data-go]").forEach(a => {
    if (a.dataset.go === vista) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

export type Tema = "light" | "dark" | null;

/** Quién avisa a Ajustes y al botón del menú de que el tema cambió. */
const oyentes: Array<(t: Tema) => void> = [];
export function onTheme(fn: (t: Tema) => void): void { oyentes.push(fn); }

/** Lo que se ve de verdad ahora mismo: la elección, o lo que diga el sistema. */
export function temaEfectivo(): "light" | "dark" {
  if (S.theme) return S.theme;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * La barra del navegador y la del móvil también se pintan: sin esto, en la app
 * instalada queda una franja del color anterior encima del contenido.
 */
function pintarBarra(): void {
  const fondo = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  if (!fondo) return;
  // Se quitan los dos condicionales del HTML: manda la elección, no el sistema.
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove());
  const meta = document.createElement("meta");
  meta.name = "theme-color";
  meta.content = fondo;
  document.head.append(meta);
}

export function applyTheme(): void {
  if (S.theme) document.documentElement.setAttribute("data-theme", S.theme);
  else document.documentElement.removeAttribute("data-theme");
  pintarBarra();
  oyentes.forEach(fn => { try { fn(S.theme); } catch { /* un oyente roto no rompe el tema */ } });
}

/** Elegir directamente, que es lo que hace el control de Ajustes. */
export function setTheme(t: Tema): void {
  S.theme = t;
  applyTheme();
}

export function cycleTheme(): Tema {
  const order: Tema[] = [null, "light", "dark"];
  S.theme = order[(order.indexOf(S.theme) + 1) % 3];
  applyTheme();
  return S.theme;
}

/* Si el tema va con el sistema y el sistema cambia (de día a noche), la barra
   del navegador tiene que seguirlo. */
window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
  if (!S.theme) applyTheme();
});
