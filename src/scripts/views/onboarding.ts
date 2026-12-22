/**
 * La primera vez.
 *
 * Dieciocho módulos de golpe asustan. Esto es lo que ve quien abre la app por
 * primera vez: contesta diez preguntas, ve su nivel y sale colocado en el día
 * que le toca, no en el uno. Tres pantallas y fuera; se puede saltar entera.
 *
 * Vive en una capa por encima de la app, no como un módulo más, porque su
 * trabajo es que no haya que elegir nada más hasta terminarla.
 */

import { S, save, P } from "../state";
import { $, $$, el, esc } from "../dom";
import { T, TRACK_META, metaDe, asegurarRuta } from "../track";
import { nivelRecomendado } from "../../data/tracks.ts";
import { setOpenDay } from "../progress";
import { cambiarDeRuta } from "./selector";
import type { DiagItem, TrackId } from "../../data/types";

/** ¿Toca enseñarla? Solo si no se ha empezado nada todavía. */
export function haceFalta(): boolean {
  if (S.onboarded) return false;
  const p = S.tracks?.[S.track];
  if (!p) return true;
  const empezado = p.diag?.done || Object.keys(p.days || {}).length > 0 || Object.keys(p.srs || {}).length > 0;
  return !empezado;
}

function terminar(alAcabar: () => void, capa: HTMLElement): void {
  S.onboarded = true;
  save();
  capa.remove();
  document.body.classList.remove("onboarding");
  $(".app")?.removeAttribute("inert");
  alAcabar();
}

/**
 * Diez preguntas repartidas por área y nivel.
 *
 * Se cogen a saltos regulares del diagnóstico completo en vez de al azar, para
 * que siempre salga una muestra pareja de fácil a difícil.
 */
function muestra(items: DiagItem[], n = 10): DiagItem[] {
  if (items.length <= n) return items.slice();
  const paso = items.length / n;
  const out: DiagItem[] = [];
  for (let i = 0; i < n; i++) out.push(items[Math.floor(i * paso)]);
  return out;
}

export function montarOnboarding(alAcabar: () => void): void {
  const capa = el("div", { class: "onb", role: "dialog", "aria-modal": "true", "aria-labelledby": "onbT" });
  const caja = el("div", { class: "onb-caja" });
  capa.append(caja);
  document.body.append(capa);
  document.body.classList.add("onboarding");
  // La capa tapa la app: lo de detrás no debe recibir foco ni leerse.
  $(".app")?.setAttribute("inert", "");

  const respuestas: Record<string, number> = {};
  let preguntas: DiagItem[] = [];

  /** Título del paso: es el nombre de la capa y donde cae el foco al cambiar de paso. */
  function titulo(texto: string, enfocar = true): HTMLElement {
    const h = el("h1", { class: "h-page", id: "onbT", tabindex: "-1", style: "margin:6px 0 8px" }, texto);
    if (enfocar) setTimeout(() => h.focus(), 0);
    return h;
  }

  /**
   * Cambia a `id` si no es ya la activa y sigue con `despues`. Usa la misma
   * secuencia que el selector, que no asigna la ruta hasta tener su contenido.
   * Mientras baja, los botones de la pantalla se bloquean y `estado` lo dice;
   * si falla, el motivo queda en `error` y la ruta activa no se ha movido.
   */
  async function aplicar(id: TrackId, estado: HTMLElement, error: HTMLElement, despues: () => void): Promise<void> {
    if (id === S.track) { despues(); return; }
    const botones = $$<HTMLButtonElement>("button", caja);
    botones.forEach(b => { b.disabled = true; });
    error.textContent = "";
    estado.textContent = "Descargando " + metaDe(id).name + "…";
    const r = await cambiarDeRuta(id, () => capa.isConnected);
    if (r.fin === "hecho") { despues(); return; }
    if (r.fin === "abandonado") return;
    console.error("[bienvenida] no se pudo cargar la ruta", id, r.error);
    botones.forEach(b => { b.disabled = false; });
    estado.textContent = "";
    error.textContent = "No se pudo descargar " + metaDe(id).name + ". Comprueba la conexión y vuelve a intentarlo, o sigue con "
      + metaDe(S.track).name + ", que ya está en este dispositivo.";
  }

  function mensajes(): { estado: HTMLElement; error: HTMLElement } {
    return {
      estado: el("p", { class: "ruta-estado", role: "status" }),
      error: el("p", { class: "ruta-error", role: "alert" }),
    };
  }

  function saltar(antes?: (seguir: () => void) => void): HTMLElement {
    const fin = () => terminar(alAcabar, capa);
    return el("button", {
      class: "btn ghost small", type: "button",
      onclick: () => (antes ? antes(fin) : fin()),
    }, "Ahora no");
  }

  /* ── 1 · bienvenida: sin elegir nada, la prueba decide el nivel ── */
  function bienvenida(): void {
    caja.innerHTML = "";
    caja.append(
      el("span", { class: "eyebrow" }, "Paso 1 de 3"),
      titulo("¡Hola! Veamos tu nivel"),
      el("p", { class: "lede" },
        "Son diez preguntas cortas. Tranquilo, no es un examen."),
      el("div", { class: "row", style: "margin-top:20px" },
        el("button", { class: "btn", type: "button", onclick: () => test() }, "Empezar"),
        saltar()));
  }

  /* ── 2 · diez preguntas ── */
  function test(): void {
    caja.innerHTML = "";
    caja.append(el("p", { class: "small", role: "status" }, "Preparando las preguntas…"));

    asegurarRuta().then(() => {
      preguntas = muestra(T().diag, 10);
      pintarTest(true);
    }).catch(() => {
      caja.innerHTML = "";
      caja.append(
        titulo("No pude cargar el contenido"),
        el("p", { class: "lede" }, "Comprueba la conexión y recarga la página."),
        el("div", { class: "row", style: "margin-top:16px" }, saltar()));
    });
  }

  /** `entrando` = recién llegado al paso: solo entonces el foco va al título. */
  function pintarTest(entrando = false): void {
    const hechas = Object.keys(respuestas).length;
    caja.innerHTML = "";
    caja.append(
      el("span", { class: "eyebrow" }, "Paso 2 de 3"),
      titulo("Responde sin pensarlo mucho", entrando),
      el("p", { class: "lede" }, "Si no la sabes, elige la que te suene."),
      el("div", { class: "row", style: "margin:14px 0 4px;gap:10px" },
        el("span", { class: "bar", style: "flex:1" },
          el("i", { style: "width:" + Math.round((hechas / preguntas.length) * 100) + "%" })),
        el("span", { class: "mono tiny" }, hechas + "/" + preguntas.length)));

    preguntas.forEach((it, idx) => {
      const picked = respuestas[it.id];
      caja.append(el("div", { class: "sheet", style: "margin-top:10px" },
        el("div", { class: "margin" }, el("span", { class: "qn" }, String(idx + 1).padStart(2, "0"))),
        el("div", { class: "body" },
          el("div", { class: "row", style: "gap:6px;margin-bottom:7px" },
            el("span", { class: "chip" }, it.area)),
          el("div", { class: "qtext", html: esc(it.q).replace(/___/g, '<span class="hl">______</span>') }),
          el("div", { class: "opts" }, it.opts.map((o, i) => el("button", {
            class: "opt", type: "button",
            "data-pick": picked === i ? "1" : null,
            "data-op": idx + ":" + i,
            // Se repinta la caja entera: el foco vuelve a la opción recién elegida.
            onclick: () => { respuestas[it.id] = i; pintarTest(); $(`[data-op="${idx}:${i}"]`, caja)?.focus(); },
          }, el("span", { class: "k" }, "ABCD"[i]), el("span", {}, o)))))));
    });

    caja.append(el("div", { class: "row", style: "margin-top:18px" },
      el("button", {
        class: "btn", type: "button",
        disabled: hechas < preguntas.length ? "" : null,
        onclick: () => { resultado(); },
      }, hechas < preguntas.length ? "Faltan " + (preguntas.length - hechas) : "Ver mi nivel"),
      saltar()));
  }

  /* ── 3 · dónde empiezas ── */
  function resultado(): void {
    let aciertos = 0;
    preguntas.forEach(it => { if (respuestas[it.id] === it.a) aciertos++; });
    const pct = Math.round((aciertos / preguntas.length) * 100);

    // La misma escala que el diagnóstico largo, para que no se contradigan.
    const semana = pct < 50 ? 1 : pct < 65 ? 4 : pct < 78 ? 9 : 13;
    const dia = (semana - 1) * 5 + 1;

    const nivel = nivelRecomendado(S.track, pct);
    const cambia = nivel !== S.track;
    const { estado, error } = mensajes();
    const empezar = (id: TrackId, d: number) => aplicar(id, estado, error, () => {
      // El resultado se guarda como diagnóstico hecho solo en el nivel donde se contestó.
      if (!cambia || id !== nivel) {
        const p = P();
        p.diag = { answers: { ...respuestas }, done: false, score: { right: aciertos, pct } };
        p.stats.diag = { ok: aciertos, n: preguntas.length };
      }
      setOpenDay(d);
      save();
      terminar(alAcabar, capa);
    });
    const diaDe = (id: TrackId) => (id === S.track && !cambia ? dia : 1);

    caja.innerHTML = "";
    caja.append(
      el("span", { class: "eyebrow" }, "Paso 3 de 3 · " + aciertos + " de " + preguntas.length + " aciertos"),
      titulo("Tu nivel es " + metaDe(nivel).name.toLowerCase()),
      el("p", { class: "lede" },
        cambia
          ? (nivel === "b1b2" ? "¡Buen resultado! Lo básico ya lo tienes." : "Empezamos con calma desde la base.")
          : pct < 50 ? "Empezamos desde el principio, paso a paso."
            : pct < 78 ? "Tienes buena base. Saltamos lo que ya sabes."
              : "¡Vas muy bien! Vamos directo a lo difícil."),
      el("div", { class: "row", style: "margin-top:12px" },
        el("span", { class: "chip a" }, metaDe(nivel).name),
        el("span", { class: "chip" }, "Día " + diaDe(nivel))));

    caja.append(el("div", { class: "row", style: "margin-top:20px" },
      el("button", { class: "btn", type: "button", onclick: () => empezar(nivel, diaDe(nivel)) },
        "Empezar en " + metaDe(nivel).name.toLowerCase()),
      el("button", { class: "btn ghost", type: "button", onclick: () => empezar(nivel, 1) },
        "Desde el día 1")));

    // Cambiar de nivel: todas las opciones, la recomendada marcada.
    const opciones = el("div", { class: "grid g2", style: "margin-top:10px" });
    TRACK_META.forEach(t => opciones.append(el("button", {
      class: "card onb-op", type: "button", "data-ruta": t.id, "aria-pressed": String(t.id === nivel),
      onclick: () => empezar(t.id, diaDe(t.id)),
    },
      el("span", { class: "onb-nombre" }, t.name),
      el("span", { class: "chip a onb-marca" }, "Para ti"))));
    caja.append(
      el("h2", { class: "eyebrow", style: "margin-top:22px" }, "¿Quieres otro nivel?"),
      opciones, estado, error);

  }

  bienvenida();
}
