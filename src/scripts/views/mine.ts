/**
 * Módulo · Mis palabras.
 *
 * El cuaderno de lo que se te atraganta. Aquí no se reconoce: se escribe.
 * Fallar una la manda a la caja 1 y vuelve en esta misma sesión.
 */

import { P, save } from "./../state";
import { $, el, icono, toast } from "../dom";
import {
  palabras, anadir, quitar, pendientes, calificar, porCaja,
  modoDe, huecoDe, acierta, casi, CAJAS,
} from "../mine";
import { bump, tally } from "../progress";
import { hablar, hayVoz } from "../voice";
import { renderPanel } from "./panel";
import type { MyWord } from "../../data/types";

let actual: MyWord | null = null;
let revelada = false;

export function renderMine(): void {
  const out = $("#mineOut");
  if (!out) return;
  out.replaceChildren(practica(), lista(), alta());
}

/** Pasa a otra palabra y deja el cursor listo: solo tras una acción del estudiante, nunca al abrir la pestaña. */
function preguntar(w: MyWord | null): void {
  actual = w;
  revelada = false;
  renderMine();
  renderPanel();
  ($("#mineIn") ?? $("#mineOut button"))?.focus();
}

/* ─────────────── añadir ─────────────── */

function alta(): HTMLElement {
  const campo = (id: string, rotulo: string, extra: Record<string, string>): [HTMLInputElement, HTMLElement] => {
    const i = el("input", { type: "text", id, autocomplete: "off", ...extra }) as HTMLInputElement;
    return [i, el("div", { class: "campo" }, el("label", { for: id }, rotulo), i)];
  };
  const [en, cEn] = campo("mEn", "En inglés", { lang: "en", spellcheck: "false", autocapitalize: "none" });
  const [es, cEs] = campo("mEs", "Qué significa", {});
  const [ex, cEx] = campo("mEx", "Una frase con ella (opcional)", { lang: "en", spellcheck: "false" });

  function guardar(): void {
    const falta = [en, es].find(i => !i.value.trim());
    if (falta) { toast("Hacen falta la palabra y su significado"); falta.focus(); return; }
    const w = en.value.trim();
    anadir(w, es.value, ex.value, "a mano");
    toast("«" + w + "» está en tu cuaderno");
    renderMine();
    renderPanel();
    $("#mEn")?.focus();
  }
  [en, es, ex].forEach(i => i.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") guardar(); }));

  return el("div", { class: "card", style: "margin-top:var(--s4)" },
    el("h3", {}, "Añadir una palabra"),
    el("p", { class: "small" }, "Con una frase de ejemplo, también te la pediré dentro de ella."),
    el("div", { class: "grid g3", style: "margin-top:var(--s3)" }, cEn, cEs, cEx),
    el("button", { class: "btn sec", type: "button", style: "margin-top:var(--s4)", onclick: guardar }, icono("bookmark"), "Añadir al cuaderno"));
}

/* ─────────────── practicar ─────────────── */

const cuando = (w: MyWord) => CAJAS[w.box] === 0 ? "hoy" : "en " + CAJAS[w.box] + (CAJAS[w.box] === 1 ? " día" : " días");

function practica(): HTMLElement {
  const box = el("div", { class: "card" });
  const cola = pendientes();
  if (actual && !palabras().includes(actual)) actual = null;

  if (!palabras().length) {
    box.append(
      el("h3", {}, "Tu cuaderno está vacío"),
      el("p", { class: "small" }, "Las palabras que falles en Tarjetas llegan aquí solas. También puedes añadirlas tú, abajo."));
    return box;
  }
  if (!cola.length && !actual) {
    box.append(
      el("h3", {}, "Nada pendiente ahora"),
      el("p", { class: "small" }, "Cada palabra vuelve cuando le toca. Si quieres, practica una: no cuenta para las cajas."),
      el("button", {
        class: "btn", type: "button", style: "margin-top:var(--s4)",
        onclick: () => preguntar(palabras()[Math.floor(Math.random() * palabras().length)]),
      }, icono("play"), "Practicar una al azar"));
    return box;
  }

  if (!actual) actual = cola[0];
  const w = actual;
  const modo = modoDe(w);
  // Practicar una que aún no toca no mueve su caja: adelantarla estropea el intervalo.
  const toca = cola.includes(w);
  const hueco = modo === "hueco" ? huecoDe(w) : null;

  const inp = el("input", {
    type: "text", id: "mineIn", "aria-label": "Tu respuesta en inglés", placeholder: "Escríbela en inglés", lang: "en", autocomplete: "off",
    spellcheck: "false", autocapitalize: "none",
  }) as HTMLInputElement;
  const fb = el("div", { style: "margin-top:12px" });

  function corregir(rendirse = false): void {
    if (revelada) return;
    if (!rendirse && !inp.value.trim()) { inp.focus(); return; }
    const ok = !rendirse && acierta(w, inp.value);
    const cerca = !ok && !rendirse && casi(w, inp.value);
    revelada = true;
    if (toca || !ok) calificar(w, ok);
    bump("mine", ok);
    tally("mine");
    inp.disabled = true;
    acciones.hidden = true;

    fb.innerHTML = "";
    fb.append(el("div", {
      class: "explain",
      style: ok
        ? "border-left-color:var(--ok);background:var(--ok-soft)"
        : "border-left-color:var(--bad);background:var(--bad-soft)",
    },
      el("span", { class: "tag" }, ok ? "Correcto" : cerca ? "Casi" : rendirse ? "La respuesta" : "No era esa"),
      el("div", { class: "en", lang: "en", style: "margin-bottom:6px" }, w.en),
      el("div", { class: "small" }, w.es),
      w.ex ? el("div", { style: "font-style:italic;margin-top:6px" }, "“" + w.ex + "”") : null,
      el("div", { class: "tiny", style: "margin-top:8px" },
        ok
          ? (toca ? "Sube a la caja " + w.box + ": vuelve " + cuando(w) + "." : "Sigue en la caja " + w.box + ": aún no le tocaba.")
          : (cerca ? "Por muy poco. " : "") + "Te la vuelvo a preguntar hoy.")));
    fb.append(el("div", { class: "row", style: "margin-top:12px" },
      el("button", {
        class: "btn", type: "button",
        onclick: () => preguntar(null),
      }, pendientes().length ? "Siguiente" : "Terminar"),
      hayVoz()
        ? el("button", {
            class: "btn ghost small", type: "button",
            onclick: () => hablar(w.ex || w.en, { rate: 0.85 }),
          }, icono("speaker"), "Oírla")
        : null,
      el("button", {
        class: "btn ghost small", type: "button",
        onclick: () => { quitar(w.id); toast("«" + w.en + "» sale del cuaderno"); preguntar(null); },
      }, "Ya me la sé: quitarla")));
    (fb.querySelector("button") as HTMLElement)?.focus();
  }

  // El foco salta a «Siguiente»: sin cancelar, este mismo Enter lo pulsaría y no se vería la corrección.
  inp.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); corregir(); } });
  const acciones = el("div", { class: "row mine-resp" }, inp,
    el("button", { class: "btn", type: "button", onclick: () => corregir() }, icono("check"), "Corregir"),
    el("button", { class: "btn q", type: "button", onclick: () => corregir(true) }, "No me acuerdo"));

  box.append(
    el("div", { class: "row", style: "justify-content:space-between" },
      el("h3", {}, toca ? (cola.length === 1 ? "Queda 1 por escribir" : "Quedan " + cola.length + " por escribir") : "Práctica libre"),
      estado(w)),
    hueco
      ? el("div", { style: "margin-top:10px" },
          el("p", { class: "tiny" }, "Completa la frase. Escribe la forma que pida el hueco."),
          el("div", { class: "en", lang: "en", style: "margin-top:6px" }, hueco),
          el("div", { class: "small", style: "margin-top:8px;color:var(--ink-3)" }, w.es))
      : el("div", { style: "margin-top:10px" },
          el("p", { class: "tiny" }, "¿Cómo se dice en inglés? Escríbela, no vale reconocerla."),
          el("div", { style: "font:var(--t-h2) var(--f-body);font-stretch:87.5%;margin-top:6px" }, w.es)),
    acciones,
    fb);
  return box;
}

/* ─────────────── lista ─────────────── */

const estado = (w: MyWord) => w.fails >= 3
  ? el("span", { class: "chip bad" }, "Fallada " + w.fails + " veces")
  : el("span", { class: "chip" + (w.box >= 4 ? " ok" : "") }, "Caja " + w.box);

function lista(): HTMLElement {
  const todas = palabras();
  if (!todas.length) return el("div", { hidden: "" });
  const c = porCaja();
  return el("div", { class: "card", style: "margin-top:var(--s4)" },
    el("div", { class: "row", style: "justify-content:space-between" },
      el("h3", {}, todas.length === 1 ? "1 palabra en tu cuaderno" : todas.length + " palabras en tu cuaderno"),
      el("button", {
        class: "btn q pe", type: "button",
        onclick: () => {
          if (!confirm("¿Vaciar el cuaderno entero? Las palabras de los mazos no se tocan.")) return;
          P().mine = []; save(); preguntar(null);
        },
      }, "Vaciar")),
    el("ul", { class: "cuaderno" }, todas.slice(0, 200).map(w => el("li", {},
      el("div", { class: "cuad-tx" },
        el("b", { lang: "en" }, w.en),
        el("span", { class: "small" }, w.es)),
      estado(w),
      el("div", { class: "row cuad-acc" },
        el("button", { class: "btn q pe", type: "button", "aria-label": "Practicar " + w.en, onclick: () => preguntar(w) }, "Practicar"),
        el("button", { class: "btn q pe", type: "button", "aria-label": "Quitar " + w.en, onclick: () => { quitar(w.id); toast("«" + w.en + "» sale del cuaderno"); preguntar(actual === w ? null : actual); } }, "Quitar"))))),
    todas.length > 200 ? el("p", { class: "tiny" }, "Se muestran las 200 más recientes de " + todas.length + ".") : null,
    el("details", { class: "plegable" },
      el("summary", {}, "Cuándo vuelven"),
      el("div", { class: "cajitas" }, c.map((n, i) => el("div", { class: "cajita" },
        el("span", { class: "cajita-v" }, String(n)),
        el("span", { class: "cajita-l" }, "Caja " + (i + 1)),
        el("span", { class: "cajita-d" }, CAJAS[i + 1] === 0 ? "vuelve hoy" : "vuelve en " + CAJAS[i + 1] + (CAJAS[i + 1] === 1 ? " día" : " días")))))));
}
