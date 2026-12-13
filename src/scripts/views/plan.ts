/**
 * Módulo 03 · el plan diario, paso a paso.
 *
 * Un solo paso a la vista con una sola acción principal; el resto espera en
 * «Después» o queda en «Hecho hoy». Los que se resuelven aquí traen la lección,
 * las tarjetas o los ejercicios dentro; los que no, llevan con un botón al sitio
 * exacto (la tarea 3 de Writing, no «el módulo de Writing»).
 * Lo que respondas cuenta igual que si lo hicieras en su módulo.
 */

import { P, save } from "../state";
import { $, anunciar, el, esc, icono, norm, toast } from "../dom";
import { T, days, unit, deckName } from "../track";
import { FOCUS_LABEL } from "../../data/schedule";
import { isGap } from "../../data/types";
import {
  bump, isDayDone, setDayDone, currentDay, openDay, setOpenDay, weekProgress,
  stepsOf, setStep, stepsDone,
} from "../progress";
import { pasoActual, tramos } from "../dia";
import { abrirTutor } from "../tutor-panel";
import { setIntent } from "../intent";
import { go } from "../nav";
import { tiene, anadirCarta } from "../mine";
import { declararSesion } from "../sesion";
import { planAMedias } from "../selector-ruta";
import type { Day, DayBlock, StepGoto } from "../../data/types";

const NUM: Record<number, string> = { 1: "un", 2: "dos", 3: "tres", 4: "cuatro", 5: "cinco", 6: "seis" };

function irA(g: StepGoto): void {
  setIntent(g);
  go(g.module);
}

/* ─────────────── contenido embebido ─────────────── */

/** Cuántos drills toca hoy según el tipo de sesión. */
function cuantosDrills(day: Day): number {
  if (day.focus === "leccion") return 4;
  if (day.focus === "drills") return 6;
  return 2;
}

function leccion(day: Day): HTMLElement {
  const u = unit(day.unit);
  if (!u) return el("div", {});
  const rec = P().gram[u.id] || (P().gram[u.id] = {});
  const box = el("div", {});

  // Una unidad tiene diez drills; cada día se lleva unos pocos, y no los mismos.
  const cuantos = Math.min(cuantosDrills(day), u.dr.length);
  const desde = (day.n * 3) % u.dr.length;
  const indices: number[] = [];
  for (let k = 0; k < cuantos; k++) indices.push((desde + k) % u.dr.length);

  // Se repinta solo esta caja al contestar: el resto del día no se mueve.
  function pintar(): void {
    const acertados = u!.dr.filter((_d, i) => rec[i] === true).length;
    box.innerHTML = "";
    box.append(
      el("div", { class: "row", style: "justify-content:space-between;margin-bottom:8px" },
        el("span", { class: "chip a" }, "Unidad " + u!.n + " · " + u!.lvl),
        el("span", { class: "chip" + (acertados === u!.dr.length ? " ok" : "") }, acertados + "/" + u!.dr.length + " drills de la unidad")),
      el("h4", { style: "font:var(--t-h3) var(--f-body);margin-bottom:6px" }, u!.t),
      el("p", { class: "small", html: u!.rule }),
      el("div", { class: "explain", style: "margin-top:10px" },
        el("span", { class: "tag" }, "La trampa del hispanohablante"),
        el("span", { html: u!.trap })));

    box.append(el("p", { class: "tiny", style: "margin-top:12px" },
      cuantos === 1 ? "Un drill de esta unidad, el de hoy." : "Los " + NUM[cuantos] + " drills que tocan hoy de esta unidad."));

    indices.forEach((i, k) => {
      const d = u!.dr[i];
      const answered = rec[i] !== undefined;
      const picked = rec["p" + i];
      box.append(el("div", { class: "sheet", "data-state": answered ? (rec[i] ? "ok" : "bad") : "", style: "margin-top:10px" },
        el("div", { class: "margin" },
          el("span", { class: "qn" }, String(k + 1)),
          el("span", { class: "glyph" }, answered ? (rec[i] ? "✓" : "✗") : "")),
        el("div", { class: "body" },
          el("div", { class: "qtext", html: esc(d.q).replace(/___/g, '<span class="hl">______</span>') }),
          el("div", { class: "opts" }, d.o.map((o, j) => el("button", {
            class: "opt", type: "button",
            "data-pick": picked === j ? "1" : null,
            "data-res": answered ? (j === d.a ? "ok" : (picked === j ? "bad" : null)) : null,
            disabled: answered ? "" : null,
            onclick: () => {
              rec["p" + i] = j; rec[i] = j === d.a; save();
              bump("gram", j === d.a);
              pintar();
            },
          }, el("span", { class: "k" }, "ABCD"[j]), el("span", {}, o)))),
          answered ? el("div", { class: "explain" }, el("span", { class: "tag" }, "Por qué"), el("span", { html: d.e })) : null)));
    });

    box.append(el("div", { class: "row", style: "margin-top:12px" },
      el("button", { class: "btn ghost small", type: "button", onclick: () => { indices.forEach(i => { delete rec[i]; delete rec["p" + i]; }); save(); pintar(); } }, "Repetir los de hoy"),
      el("button", { class: "btn ghost small", type: "button", onclick: () => irA({ module: "gram", unit: u!.id }) }, "Ver la unidad completa")));
  }

  pintar();
  return box;
}

function vocabulario(day: Day): HTMLElement {
  const deck = T().decks.find(d => d.id === day.deck);
  if (!deck || !day.deckCount) return el("div", {});
  const slice: number[] = [];
  for (let i = 0; i < day.deckCount; i++) slice.push((day.deckFrom + i) % deck.cards.length);

  let shown = false;
  const list = el("div", { style: "margin-top:10px" });
  function paint(): void {
    list.innerHTML = "";
    slice.forEach(i => {
      const card = deck!.cards[i];
      const [term, ipa, es, ex] = card;
      const key = deck!.id + ":" + i;
      const p = P();
      p.known ??= {};
      const sabida = !!p.known[key];
      const dificil = !!tiene(term);
      list.append(el("div", { style: "padding:9px 0;border-bottom:1px solid var(--line)" + (sabida ? ";opacity:.55" : "") },
        el("div", { class: "row", style: "justify-content:space-between;gap:12px;align-items:center" },
          el("label", { class: "row", style: "gap:10px;align-items:center;cursor:pointer" },
            el("input", {
              type: "checkbox", checked: sabida ? "" : null, title: "Ya me la sé",
              onchange: () => { p.known[key] = !sabida; save(); paint(); },
            }),
            el("span", { class: "en", style: "font-size:17px" + (sabida ? ";text-decoration:line-through" : "") }, term)),
          el("div", { class: "row", style: "gap:10px;align-items:center" },
            ipa ? el("span", { class: "mono tiny" }, ipa) : null,
            el("button", {
              class: "btn ghost small", type: "button", disabled: dificil ? "" : null,
              title: "Llevarla al cuaderno de difíciles (repetición espaciada)",
              onclick: () => { anadirCarta(card, deck!.name); toast("«" + term + "» va a tus difíciles"); paint(); },
            }, dificil ? "✓ en difíciles" : "Difícil"))),
        shown ? el("div", { class: "small", style: "margin-top:3px" }, es) : null,
        shown && ex ? el("div", { style: "font:italic var(--t-body) var(--f-body);color:var(--ink-2);margin-top:3px" }, "“" + ex + "”") : null));
    });
  }
  paint();
  const ver = el("button", {
    class: "btn sec pe", type: "button", "aria-pressed": "false",
    onclick: () => {
      shown = !shown;
      ver.setAttribute("aria-pressed", String(shown));
      paint();
    },
  }, icono("eye"), "Ver significados");

  return el("div", {},
    el("div", { class: "row", style: "justify-content:space-between;margin-bottom:4px" },
      el("span", { class: "chip a" }, deckName(day.deck)),
      el("span", { class: "chip" }, day.deckCount + " tarjetas")),
    el("div", { class: "row", style: "justify-content:space-between;margin-top:10px" },
      el("p", { class: "small", style: "flex:1 1 200px" }, "Léelas en voz alta y di el significado antes de verlo."),
      ver),
    list,
    el("div", { class: "row", style: "margin-top:12px" },
      el("button", { class: "btn ghost small", type: "button", onclick: () => irA({ module: "vocab", deck: day.deck }) }, "Estudiarlas con repetición espaciada")));
}

function respuesta(id: string, aceptadas: string[], expl: string): HTMLElement {
  const wrap = el("div", {});
  const rec = P().uoe[id];
  const inp = el("input", { type: "text", placeholder: "Tu respuesta…", value: rec ? rec.v : "", autocomplete: "off", spellcheck: "false" });
  const fb = el("div", {});
  function paint(ok: boolean): void {
    fb.innerHTML = "";
    fb.append(el("div", {
      class: "explain",
      style: ok ? "border-left-color:var(--ok);background:var(--ok-soft)" : "border-left-color:var(--bad);background:var(--bad-soft)",
    },
      el("span", { class: "tag" }, ok ? "Correcto" : "Respuesta"),
      el("div", { class: "en", style: "margin-bottom:6px" }, aceptadas[0]),
      el("span", { html: expl })));
  }
  function check(): void {
    const v = norm(inp.value);
    const ok = aceptadas.some(a => norm(a) === v);
    P().uoe[id] = { v: inp.value, ok };
    save(); bump("uoe", ok);
    paint(ok);
  }
  inp.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") check(); });
  wrap.append(el("div", { class: "row", style: "align-items:stretch" },
    el("span", { style: "flex:1;min-width:200px" }, inp),
    el("button", { class: "btn sec pe", type: "button", onclick: check }, "Corregir")), fb);
  if (rec) paint(rec.ok);
  return wrap;
}

const cuantosItems = (day: Day) => day.focus === "leccion" ? 4 : 6;

function ejercicios(day: Day): HTMLElement {
  const t = T();
  const set = day.uoe || "trans";
  const cuantos = cuantosItems(day);
  const box = el("div", {});
  const titulo = set === "trans" ? "Transformaciones" : set === "wform" ? "Formación de palabras" : "Open cloze";
  box.append(el("div", { class: "row", style: "justify-content:space-between;margin-bottom:8px" },
    el("span", { class: "chip a" }, titulo),
    el("span", { class: "chip" }, cuantos + " ítems")));

  if (set === "trans") {
    const pool = t.trans;
    for (let k = 0; k < Math.min(cuantos, pool.length); k++) {
      const it = pool[(day.n * 3 + k) % pool.length];
      const rec = P().uoe["t:" + it.id];
      box.append(el("div", { class: "sheet", "data-state": rec ? (rec.ok ? "ok" : "bad") : "", style: "margin-top:10px" },
        el("div", { class: "margin" }, el("span", { class: "qn" }, String(k + 1)), el("span", { class: "glyph" }, rec ? (rec.ok ? "✓" : "✗") : "")),
        el("div", { class: "body" },
          el("div", { class: "en", style: "margin-bottom:8px" }, it.s1),
          el("div", { class: "row", style: "margin-bottom:8px" }, el("span", { class: "chip a" }, it.key)),
          el("div", { class: "en", style: "margin-bottom:10px", html: esc(it.s2).replace(/_+/g, '<span class="hl">' + "&nbsp;".repeat(22) + "</span>") }),
          respuesta("t:" + it.id, it.a, it.e))));
    }
  } else if (set === "wform") {
    const pool = t.wform;
    for (let k = 0; k < Math.min(cuantos, pool.length); k++) {
      const it = pool[(day.n * 3 + k) % pool.length];
      const rec = P().uoe["w:" + it.id];
      box.append(el("div", { class: "sheet", "data-state": rec ? (rec.ok ? "ok" : "bad") : "", style: "margin-top:10px" },
        el("div", { class: "margin" }, el("span", { class: "qn" }, String(k + 1)), el("span", { class: "glyph" }, rec ? (rec.ok ? "✓" : "✗") : "")),
        el("div", { class: "body" },
          el("div", { class: "row", style: "justify-content:space-between;gap:10px;margin-bottom:10px" },
            el("span", { class: "en", style: "flex:1", html: esc(it.s).replace(/_+/g, '<span class="hl">' + "&nbsp;".repeat(14) + "</span>") }),
            el("span", { class: "chip a" }, it.root)),
          respuesta("w:" + it.id, it.a, it.e))));
    }
  } else {
    const ci = day.n % t.clozes.length;
    const cloze = t.clozes[ci];
    const gaps = cloze.parts.filter(isGap);
    const start = (day.n * 3) % Math.max(1, gaps.length);
    for (let k = 0; k < Math.min(cuantos, gaps.length); k++) {
      const g = gaps[(start + k) % gaps.length];
      const idx = cloze.parts.indexOf(g);
      const antes = cloze.parts.slice(Math.max(0, idx - 1), idx).filter(p => typeof p === "string").join("");
      const despues = cloze.parts.slice(idx + 1, idx + 2).filter(p => typeof p === "string").join("");
      const key = "c" + ci + ":" + g.g;
      const rec = P().uoe[key];
      box.append(el("div", { class: "sheet", "data-state": rec ? (rec.ok ? "ok" : "bad") : "", style: "margin-top:10px" },
        el("div", { class: "margin" }, el("span", { class: "qn" }, String(g.g)), el("span", { class: "glyph" }, rec ? (rec.ok ? "✓" : "✗") : "")),
        el("div", { class: "body" },
          el("div", { class: "en", style: "margin-bottom:10px" },
            "…" + antes.slice(-90).trim() + " ",
            el("span", { class: "hl" }, " ".repeat(10)),
            " " + despues.slice(0, 90).trim() + "…"),
          respuesta(key, g.a, g.e))));
    }
  }

  box.append(el("div", { class: "row", style: "margin-top:12px" },
    el("button", { class: "btn ghost small", type: "button", onclick: () => irA({ module: "uoe", set }) }, "Abrir el módulo completo")));
  return box;
}

/* ─────────────── los pasos ─────────────── */

/** Paso que el estudiante ha elegido fuera de orden y pasos con su contenido desplegado, por ruta y día. */
let elegido: string | null = null;
const desplegados = new Set<string>();
const clave = (day: Day, i: number) => T().id + ":" + day.n + ":" + i;

function contenido(day: Day, b: DayBlock): HTMLElement | null {
  if (b.inline === "leccion") return leccion(day);
  if (b.inline === "vocab") return vocabulario(day);
  if (b.inline === "uoe") return ejercicios(day);
  return null;
}

/** Qué vas a hacer, con su número: es el texto del botón principal. */
function verbo(day: Day, b: DayBlock): string {
  if (b.inline === "vocab") return day.deckCount ? "Ver las " + day.deckCount + " tarjetas" : "Ver las tarjetas";
  if (b.inline === "leccion") return "Hacer los " + cuantosDrills(day) + " drills";
  if (b.inline === "uoe") return "Hacer los " + cuantosItems(day) + " ítems";
  return b.goto?.label || "Abrir el módulo";
}

/** Escribir es la tarea y la app no tenía dónde: se abre el Tutor con el encargo puesto. */
const seEscribe = (b: DayBlock) => b.name === "Producción" && (!b.goto || b.goto.module === "errors");

/** Marca o desmarca un paso y vuelve a pintar; al hacer el último, el día se cierra solo. */
function marcar(day: Day, i: number, hecho: boolean): void {
  elegido = null;
  desplegados.delete(clave(day, i));
  setStep(day.n, i, hecho);
  if (hecho && stepsDone(day.n, day.blocks.length) === day.blocks.length) cerrarDia(day);
  else if (hecho) anunciar(day.blocks[i].name + ", hecho");
  render();
  enfocarAhora(hecho);
}

/** Día cerrado en esta página y en esta fecha: se queda a la vista hasta que cambie de día. */
let cerradoHoy = "";
const sello = (n: number) => T().id + ":" + n + ":" + new Date().toDateString();
const recienCerrado = (n: number) => cerradoHoy === sello(n);

function cerrarDia(day: Day): void {
  cerradoHoy = sello(day.n);
  if (!isDayDone(day.n)) setDayDone(day.n, true);
  toast("Día " + day.n + " completado");
}

function enfocarAhora(entra: boolean): void {
  const t = $("#t-ahora");
  t?.focus();
  if (entra) t?.closest(".stepcard")?.classList.add("entra");
}

function tarjetaAhora(day: Day, i: number): HTMLElement {
  const b = day.blocks[i];
  const total = day.blocks.length;
  const { minutos } = tramos([b], [], -1)[0];
  const k = clave(day, i);
  const dentro = contenido(day, b);
  const abierto = !!dentro && desplegados.has(k);
  const ultimo = stepsDone(day.n, total) === total - 1;
  const seguir = ultimo ? "Terminar el día" : "Hecho, siguiente paso";

  const acciones = el("div", { class: "row ahora-acc" });
  if (dentro && !abierto) {
    acciones.append(el("button", { class: "btn", type: "button", onclick: () => { desplegados.add(k); render(); enfocarAhora(false); } }, icono("play"), verbo(day, b)));
  } else if (dentro) {
    acciones.append(el("button", { class: "btn", type: "button", onclick: () => marcar(day, i, true) }, icono("check"), seguir));
  } else if (seEscribe(b)) {
    acciones.append(el("button", { class: "btn", type: "button", onclick: () => abrirTutor("Mi tarea de hoy: " + day.task + "\n\n") }, icono("tutor"), "Escribirlo con el Tutor"));
    if (b.goto) acciones.append(el("button", { class: "btn sec", type: "button", onclick: () => irA(b.goto!) }, icono("errors"), verbo(day, b)));
  } else if (b.goto) {
    acciones.append(el("button", { class: "btn", type: "button", onclick: () => irA(b.goto!) }, icono("arrow"), verbo(day, b)));
  }
  // Lo que se hace fuera de esta tarjeta no se puede detectar: lo dice el estudiante.
  if (!abierto) {
    const solo = !acciones.childElementCount;
    acciones.append(el("button", { class: solo ? "btn" : "btn q", type: "button", onclick: () => marcar(day, i, true) }, icono("check"), solo ? seguir : "Ya lo hice"));
  }

  return el("section", { class: "card stepcard", "data-state": "now", "aria-labelledby": "t-ahora" },
    el("p", { class: "small" }, "Paso " + (i + 1) + " de " + total + (minutos ? ", " + minutos + " minutos" : "")),
    el("h2", { class: "h-sec", id: "t-ahora", tabindex: "-1" }, b.name),
    el("p", {}, b.what),
    abierto ? el("div", { class: "ahora-dentro" }, dentro) : null,
    acciones);
}

function tarjetaFin(day: Day): HTMLElement {
  const total = day.blocks.length;
  const cerrado = isDayDone(day.n);
  const sig = days()[currentDay() - 1];
  const hayMas = sig && !isDayDone(sig.n);
  return el("section", { class: "card stepcard fin", "data-state": cerrado ? "done" : "now", "aria-labelledby": "t-ahora" },
    el("span", { class: "fin-marca" }, icono("check")),
    el("h2", { class: "h-sec", id: "t-ahora", tabindex: "-1" }, cerrado ? "Día " + day.n + " hecho" : "Los " + total + " pasos están hechos"),
    el("p", {}, !cerrado ? "Cierra el día para que cuente en tu plan."
      : hayMas ? "Lo siguiente es el día " + sig.n + ": " + sig.t + "." : "No te queda ningún día por hacer en esta ruta."),
    el("div", { class: "row ahora-acc" },
      !cerrado
        ? el("button", { class: "btn", type: "button", onclick: () => { cerrarDia(day); render(); enfocarAhora(true); } }, icono("check"), "Dar el día por terminado")
        : hayMas ? el("button", { class: "btn sec", type: "button", onclick: () => abrirDia(sig.n) }, icono("arrow"), "Abrir el día " + sig.n) : null,
      cerrado ? el("button", { class: "btn q", type: "button", onclick: () => { setDayDone(day.n, false); render(); enfocarAhora(false); } }, icono("rotate"), "Desmarcar el día") : null));
}

/** Los 45 minutos como una línea: se ve de un vistazo cuánto llevas y cuánto queda. */
function linea(day: Day, hechos: boolean[], ahora: number): HTMLElement {
  const dicho = { hecho: ", hecho", ahora: ", ahora", pendiente: "" };
  return el("ol", { class: "reloj", "aria-label": "Los 45 minutos de hoy" }, tramos(day.blocks, hechos, ahora).map(t =>
    el("li", { "data-estado": t.estado, "aria-current": t.estado === "ahora" ? "step" : null, style: "flex-grow:" + (t.minutos || 10) },
      el("span", { class: "reloj-seg" }),
      el("span", { class: "reloj-tx" }, el("b", {}, t.nombre), el("span", {}, t.texto + dicho[t.estado])))));
}

function filaPaso(day: Day, i: number, hecho: boolean): HTMLElement {
  const b = day.blocks[i];
  const k = clave(day, i);
  const dentro = hecho && desplegados.has(k) ? contenido(day, b) : null;
  const repetir = (): void => {
    if (b.inline) {
      if (!desplegados.delete(k)) desplegados.add(k);
      render();
      $<HTMLButtonElement>(`[data-repetir="${i}"]`)?.focus();
    } else if (seEscribe(b)) abrirTutor("Mi tarea de hoy: " + day.task + "\n\n");
    else irA(b.goto!);
  };
  return el("li", { class: "paso" },
    el("span", { class: "stepn", "data-state": hecho ? "done" : "" }, hecho ? icono("check") : String(i + 1)),
    el("div", { class: "paso-tx" }, el("b", {}, b.name), el("span", { class: "small" }, b.what)),
    el("div", { class: "paso-acc" },
      ...(hecho ? [
        b.inline || b.goto || seEscribe(b) ? el("button", {
          class: "btn q pe", type: "button", "data-repetir": i, "aria-expanded": b.inline ? String(!!dentro) : null,
          "aria-label": (dentro ? "Cerrar " : "Repetir ") + b.name, onclick: repetir,
        }, dentro ? "Cerrar" : "Repetir") : null,
        el("button", { class: "btn q pe", type: "button", "aria-label": "Desmarcar " + b.name, onclick: () => marcar(day, i, false) }, "Desmarcar"),
      ] : [
        el("button", { class: "btn q pe", type: "button", "aria-label": "Hacer ahora " + b.name, onclick: () => { elegido = k; render(); enfocarAhora(true); } }, "Hacer ahora"),
      ])),
    dentro ? el("div", { class: "paso-dentro" }, dentro) : null);
}

function lista(titulo: string, filas: HTMLElement[]): HTMLElement | null {
  return filas.length ? el("section", { class: "pasos" }, el("h2", { class: "h-lista" }, titulo), el("ul", {}, filas)) : null;
}

/* ─────────────── la pantalla ─────────────── */

function calendario(visto: number): void {
  const host = $("#calendario");
  if (!host) return;
  const tuDia = currentDay();
  const all = days();
  const grid = el("div", { class: "semanas" });
  for (let w = 1; w <= all[all.length - 1].week; w++) {
    const wp = weekProgress(w);
    grid.append(el("div", { class: "semana" },
      el("div", { class: "row", style: "justify-content:space-between" },
        el("span", { class: "tiny" }, "Semana " + w),
        el("span", { class: "mono tiny", style: wp.pct === 100 ? "color:var(--ok)" : "" }, wp.d + "/" + wp.t)),
      // El tamaño lo pone .dcell en el CSS: con el dedo crece a 44 px y con
      // ratón se queda pequeño, que es donde caben las 24 semanas de un vistazo.
      el("div", { class: "row", style: "gap:4px" }, all.filter(d => d.week === w).map(d => el("button", {
        type: "button", class: "dcell", title: d.t,
        "data-hecho": isDayDone(d.n) ? "" : null, "data-visto": d.n === visto ? "" : null,
        "aria-current": d.n === tuDia ? "date" : null,
        "aria-label": "Día " + d.n + ", " + d.t + (isDayDone(d.n) ? ", hecho" : ""),
        onclick: () => abrirDia(d.n),
      }, String(d.n))))));
  }
  host.replaceChildren(grid);
}

/** Ruta en la que el estudiante ha abierto un día a mano desde que cargó la página. */
let abiertoAMano: string | null = null;

function abrirDia(n: number): void {
  abiertoAMano = T().id;
  elegido = null;
  setOpenDay(n);
  render();
  window.scrollTo({ top: 0 });
  $("#t-hoy")?.focus({ preventScroll: true });
}

export function renderPlan(): void { render(); }

function render(): void {
  const out = $("#planOut");
  if (!out) return;
  const all = days();
  const tuDia = currentDay();
  // Al volver otro día, el que dejaste terminado da paso al que te toca (sin guardar nada).
  const n = abiertoAMano !== T().id && isDayDone(openDay()) && !recienCerrado(openDay()) ? tuDia : openDay();
  const day = all[n - 1] || all[0];
  const total = day.blocks.length;
  const hechos = stepsOf(day.n);
  const cerrado = isDayDone(day.n);
  // Un día cerrado solo abre un paso si el estudiante lo pide con "Hacer ahora".
  const pedido = day.blocks.findIndex((_b, i) => clave(day, i) === elegido);
  const ahora = cerrado && pedido < 0 ? -1 : pasoActual(hechos, total, pedido < 0 ? null : pedido);

  const cab = (id: string, txt: string) => { const x = $(id); if (x) x.textContent = txt; };
  cab("#hoySem", `Semana ${day.week} de ${all[all.length - 1].week}, día ${day.n}`);
  cab("#hoyTipo", FOCUS_LABEL[day.focus]);
  cab("#t-hoy", day.t);
  cab("#hoyMeta", day.goal);
  for (const [id, m, rotulo] of [["#diaAnt", day.n - 1, "anterior"], ["#diaSig", day.n + 1, "siguiente"]] as const) {
    const b = $<HTMLButtonElement>(id);
    if (!b) continue;
    b.disabled = m < 1 || m > all.length;
    b.dataset.dia = String(m);
    b.setAttribute("aria-label", b.disabled ? "Día " + rotulo : `Día ${m}, ${rotulo}`);
    $(".dia-n", b)!.textContent = b.disabled ? "Día" : "Día " + m;
  }
  const aviso = $("#hoyFuera");
  if (aviso) {
    aviso.hidden = day.n === tuDia || (cerrado && recienCerrado(day.n));
    cab("#hoyFueraTx", `Estás viendo el día ${day.n}. Vas por el ${tuDia}.`);
    cab("#planTodayTx", "Volver al día " + tuDia);
  }

  const indices = day.blocks.map((_b, i) => i).filter(i => i !== ahora);
  out.replaceChildren(...[
    linea(day, hechos, ahora),
    ahora < 0 ? tarjetaFin(day) : tarjetaAhora(day, ahora),
    lista("Después", indices.filter(i => !hechos[i]).map(i => filaPaso(day, i, false))),
    lista("Hecho hoy", indices.filter(i => hechos[i]).map(i => filaPaso(day, i, true))),
    ahora >= 0 && !cerrado ? el("div", { class: "row pasos-pie" },
      el("button", { class: "btn sec", type: "button", onclick: () => { cerrarDia(day); render(); enfocarAhora(true); } }, icono("check"), "Dar el día por terminado")) : null,
  ].filter(x => x !== null));
  calendario(day.n);

  // Cada paso se guarda al marcarlo: cambiar de ruta no pierde nada, solo se avisa.
  declararSesion("plan", planAMedias(stepsDone(day.n, total), total) ? {
    tipo: "informativa", nombre: "Plan · día " + day.n,
    pierde: "",
    conserva: "El día queda a medias; los pasos que marcaste se conservan.",
    cerrar: () => {},
  } : null);
}

for (const id of ["#diaAnt", "#diaSig"]) $(id)?.addEventListener("click", e => abrirDia(Number((e.currentTarget as HTMLElement).dataset.dia)));
$("#planToday")?.addEventListener("click", () => abrirDia(currentDay()));
