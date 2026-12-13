/** Módulos, navegación por hash y tema (AC-57 a AC-63). */

import { S, save } from "./state";
import { $, $$, anunciar, el, icono } from "./dom";
import { CLAVE_TEMA, almacenLocal, leerPropia, montarMenuTema, pintarTema, type Tema } from "./tema";
import { anotarVisita } from "./pulse";
import { GRUPOS, grupoDe, hashDe, migaDe, resolverRuta } from "./rutas";
import type { Grupo, Ruta } from "./rutas";
import { abrirDialogo } from "./dialogo";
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

function enlace(id: string, etiqueta: string, ico: string, clase: string, antes?: () => void): HTMLElement {
  return el("a", {
    class: clase, href: "#" + id, "data-go": id,
    onclick: (e: MouseEvent) => { e.preventDefault(); antes?.(); go(id, { foco: true }); },
  }, icono(ico.slice(2)), el("span", { class: "lbl" }, etiqueta), el("span", { class: "tip", "aria-hidden": "true" }, etiqueta));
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
    }, icono(g.icono.slice(2)),
      el("span", { class: "lbl" }, g.etiqueta),
      el("span", { class: "mark", "aria-hidden": "true" }), icono("chev", "i i-sm chev"));
    return el("div", { class: "grp" }, boton, lista);
  }));
}

/** Barra inferior del móvil (AC-N13): Hoy navega; los grupos abren su hoja. Recursos va en el menú de la cuenta. */
export function montarBarra(): void {
  $("#barra")?.replaceChildren(...GRUPOS.filter(g => g.items || g.id === "hoy").map(g =>
    g.items
      ? el("button", {
        class: "item", type: "button", "aria-haspopup": "dialog", "data-grp": g.id,
        onclick: (e: MouseEvent) => abrirHoja(g, e.currentTarget as HTMLElement),
      }, icono(g.icono.slice(2)), el("span", { class: "lbl" }, g.corto ?? g.etiqueta))
      : enlace(g.id, g.etiqueta, g.icono, "item")));
}

/** Hoja con los ítems de un grupo (AC-N14). */
function abrirHoja(g: Grupo, boton: HTMLElement): void {
  const d = abrirDialogo({
    titulo: g.etiqueta, idTitulo: "t-hoja", clase: "dlg-abajo", alCancelar: () => true, volverA: boton,
  });
  // El velo es del propio <dialog>: un clic por encima de la hoja la cierra.
  d.raiz.addEventListener("click", e => { if (e.target === d.raiz && e.clientY < d.raiz.getBoundingClientRect().top) d.cerrar(); });
  const items = g.items!.filter(i => document.getElementById("v-" + i.id))
    .map(i => enlace(i.id, i.etiqueta, i.icono, "item top", () => d.cerrar()));
  d.cuerpo.append(el("div", { class: "navtree" }, ...items));
  const vista = actual.split("/")[0];
  const aqui = items.find(a => a.dataset.go === vista);
  aqui?.setAttribute("aria-current", "page");
  (aqui ?? items[0]).focus();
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

/** Estado de la navegación: grupos abiertos, grupo e ítem de la vista actual, barra inferior y miga. */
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
  $$<HTMLElement>("#barra .item").forEach(b => {
    if ((b.dataset.grp ?? b.dataset.go) === (g ?? vista)) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  const miga = migaDe(vista);
  $("#miga")?.replaceChildren(
    ...(miga.length > 1 ? [el("span", { class: "miga-grupo" }, miga[0] + " / ")] : []), miga[miga.length - 1]);
}

/** Quién avisa a Ajustes y al botón de tema de que el tema cambió. */
const oyentes: Array<(t: Tema | null) => void> = [];
export function onTheme(fn: (t: Tema | null) => void): void { oyentes.push(fn); }

/**
 * Lo elegido: la clave de este aparato (también la escriben las páginas
 * públicas) y, si no hay, `S.theme` (AC-58). `null` = nunca elegido.
 */
export function temaElegido(): Tema | null {
  return leerPropia(almacenLocal()) ?? S.theme;
}

/**
 * Lo que marca el menú y Ajustes: la elección, o el oscuro, que es el de la app
 * aunque el sistema pida claro (AC-51). Un `null` guardado no se reescribe.
 */
export function temaEfectivo(): Tema {
  return temaElegido() ?? "dark";
}

export function applyTheme(): void {
  const t = temaElegido();
  pintarTema(t);
  oyentes.forEach(fn => { try { fn(t); } catch { /* un oyente roto no rompe el tema */ } });
}

/** Elegir directamente: el botón de tema y Ajustes. */
export function setTheme(t: Tema): void {
  S.theme = t;
  try { localStorage.setItem(CLAVE_TEMA, t); } catch { /* modo privado: queda en S.theme */ }
  applyTheme();
}

/** Botón de tema de la barra superior (AC-60, AC-61). */
export function montarTema(): void {
  const caja = $("[data-tema]");
  if (!caja) return;
  const menu = montarMenuTema(caja, t => { setTheme(t); save(); }, temaEfectivo, anunciar);
  onTheme(() => menu.pintar());
}
