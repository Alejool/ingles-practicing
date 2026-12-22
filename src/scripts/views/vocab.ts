/**
 * Módulo · Vocabulario.
 *
 * Tres pantallas, nunca las tres a la vez: **elegir** (lo que toca va arriba, con
 * un solo botón; debajo, los mazos), la **tanda** (una tarjeta por pantalla, sin
 * scroll) y el **resumen**. Las palabras nuevas se enseñan antes de preguntarlas.
 *
 * Cinco maneras de estudiar la misma palabra, porque reconocerla no es saberla:
 *
 *   reconocer  inglés → cuatro significados        (la más fácil: se empieza aquí)
 *   inverso    significado → cuatro palabras       (ya cuesta más)
 *   contexto   la frase con un hueco               (es como cae en el examen)
 *   escribir   significado → escribirla, con pistas escalonadas
 *   oírla      la escuchas y la escribes           (solo si el navegador habla)
 *
 * Las pistas son el corazón del asunto: en vez de rendirse y ver la respuesta,
 * se pide una ayuda —la inicial, el hueco en su frase, la transcripción— y se
 * sigue intentando. Acertar con pistas cuenta, pero la tarjeta no sube de caja:
 * volverá pronto, que es exactamente lo que hace falta. Las reglas, en `mazos.ts`.
 */

import { P, save } from "../state";
import { $, el, icono } from "../dom";
import { T, days } from "../track";
import { bump, currentDay, dueCards, gradeCard, newCards } from "../progress";
import { BOX_DAYS, GRUPOS_MAZO, NUEVAS, TANDA, accionDe, filtrar, grupoDe } from "../mazos";
import type { Cuenta, Filtro, TipoTanda } from "../mazos";
import { takeIntent } from "../intent";
import { acierta, anadirCarta, casi, tiene } from "../mine";
import { go } from "../nav";
import { hablar, hayVoz } from "../voice";
import { ajustarAlto, pantallaCompleta } from "../pasos";
import { declararSesion } from "../sesion";
import type { Card, Deck } from "../../data/types";

let filtro: Filtro = "todos";
/** Forma de preguntar elegida: vale para cualquier tanda que se empiece. */
let modoSel: Modo = "mixto";

/* ─────────────── modos ─────────────── */

type Modo = "reconocer" | "inverso" | "contexto" | "escribir" | "oirla" | "mixto";

const MODOS: Array<[Modo, string, string]> = [
  ["mixto", "Sesión mixta", "Va cambiando de forma de preguntar. Es la que más se parece a saberla de verdad."],
  ["reconocer", "Reconocer", "Ves la palabra y eliges su significado entre cuatro."],
  ["inverso", "Del español al inglés", "Ves el significado y eliges la palabra. Cuesta más que reconocer."],
  ["contexto", "En contexto", "La frase con un hueco. Así es como cae en el examen."],
  ["escribir", "Escribirla", "Sin opciones: la escribes tú, con pistas si te atascas."],
  ["oirla", "Oírla y escribirla", "La escuchas y la escribes. Entra por el oído y sale por la mano."],
];

/** Los que pueden salir en una sesión mixta, de menos a más difícil. */
const RUEDA: Array<Exclude<Modo, "mixto">> = ["reconocer", "contexto", "inverso", "escribir"];

interface Turno {
  deck: string;
  i: number;            // índice de la tarjeta en el mazo
  /** `nueva` presenta la palabra; no pregunta ni puntúa. */
  modo: Exclude<Modo, "mixto"> | "nueva";
}

interface Sesion {
  /** Mazo de la tanda, o null si mezcla lo pendiente de todos. */
  deck: string | null;
  tipo: TipoTanda;
  turnos: Turno[];
  pos: number;
  aciertos: number;
  fallos: number;
  conPista: number;
  falladas: Array<{ deck: string; i: number }>;
  /** Palabras que fueron al cuaderno en esta tanda. */
  alCuaderno: string[];
  /** Ya respondida la actual: guarda si acertó, para pintar el resultado. */
  resuelto: null | { ok: boolean; conPista: boolean };
  pistas: number;
}

let sesion: Sesion | null = null;

/* ─────────────── datos ─────────────── */

function mazo(id: string): Deck {
  return T().decks.find(d => d.id === id) || T().decks[0];
}

const cuenta = (d: Deck): Cuenta => ({ total: d.cards.length, repasar: dueCards(d.id).length, nuevas: newCards(d.id).length });

function barajar<X>(a: X[]): X[] {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Tres distractores que se parezcan lo justo.
 *
 * Del mismo mazo, y si puede ser de longitud parecida: unas opciones absurdas
 * se aciertan sin saber la palabra, y entonces la pregunta no mide nada.
 */
function distractores(d: Deck, i: number, campo: 0 | 2): string[] {
  const bueno = d.cards[i][campo];
  const otros = d.cards
    .map((c, j) => ({ v: c[campo], j }))
    .filter(x => x.j !== i && x.v && x.v !== bueno);
  const cerca = otros
    .map(x => ({ ...x, d: Math.abs(x.v.length - bueno.length) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 12);
  return barajar(cerca.length >= 3 ? cerca : otros).slice(0, 3).map(x => x.v);
}

/* ─────────────── pantalla 1 · elegir ─────────────── */

export function renderVocab(): void {
  const intent = takeIntent("vocab");
  // Quien llega desde un paso del día ya ha elegido: se empieza, sin volver a preguntar.
  if (intent?.deck && T().decks.some(d => d.id === intent.deck)) armar(intent.deck);
  if (sesion?.turnos.some(t => !T().decks.some(d => d.id === t.deck))) sesion = null;

  const host = $("#vocabApp");
  if (!host) return;
  host.innerHTML = "";
  // Durante la tanda la pantalla es para la pregunta: se esconde lo demás con
  // una clase y vuelve al salir con el botón «Salir».
  const enTanda = !!sesion && sesion.pos < sesion.turnos.length;
  pantallaCompleta(enTanda, "vocab");
  declararSesion("vocab", enTanda ? {
    tipo: "tanda", nombre: "Vocabulario" + (sesion!.deck ? " · " + mazo(sesion!.deck).name : ""),
    pierde: "",
    conserva: "Las tarjetas que ya respondiste quedan calificadas; las que faltan siguen pendientes para la próxima tanda.",
    cerrar: salir,
  } : null);
  if (sesion) pintarSesion(host);
  else pintarElegir(host);
}

function pintarElegir(host: HTMLElement): void {
  const mazos = T().decks.map(d => ({ d, ...cuenta(d) }));
  const repasar = mazos.reduce((n, m) => n + m.repasar, 0);
  const deLaSemana = days()[currentDay() - 1]?.deck;
  // Al día: se aprende algo nuevo, empezando por el mazo que lleva el plan.
  const siguiente = repasar ? null
    : mazos.find(m => m.d.id === deLaSemana && m.nuevas) ?? mazos.find(m => m.nuevas) ?? mazos[0];
  const n = siguiente ? accionDe(siguiente) : null;

  const modo = el("select", {
    id: "vocModo", "aria-describedby": "vocModoAyuda",
    onchange: () => { modoSel = modo.value as Modo; ayuda.textContent = MODOS.find(m => m[0] === modoSel)![2]; },
  }, MODOS.filter(([id]) => id !== "oirla" || hayVoz()).map(([id, nombre]) => el("option", { value: id, selected: id === modoSel ? "" : null }, nombre))) as HTMLSelectElement;
  const ayuda = el("p", { class: "tiny", id: "vocModoAyuda" }, MODOS.find(m => m[0] === modoSel)![2]);

  host.append(
    el("div", { class: "card voc-hoy" },
      el("div", { class: "voc-que" },
        el("h3", {}, repasar ? (repasar === 1 ? "1 tarjeta por repasar" : repasar + " tarjetas por repasar") : "Estás al día"),
        el("p", { class: "small" }, repasar ? "Mezcladas de todos tus mazos, en tandas de " + TANDA + "."
          : n!.tipo === "nuevas" ? "Aprende " + Math.min(NUEVAS, siguiente!.nuevas) + " palabras nuevas de «" + siguiente!.d.name + "»."
            : "Ya has visto todas las palabras. Practica sin que cuente para las cajas."),
        el("button", { class: "btn", type: "button", onclick: () => empezar(siguiente?.d.id ?? null) },
          icono("play"), repasar ? "Repasar " + Math.min(TANDA, repasar) : n!.tipo === "nuevas" ? "Aprender palabras nuevas" : n!.texto)),
      el("div", { class: "campo" }, el("label", { for: "vocModo" }, "Cómo te pregunto"), modo, ayuda)),
    el("div", { class: "voc-filtros", role: "group", "aria-label": "Mostrar mazos" },
      ([["todos", "Todos"], ["repasar", "Por repasar"], ["sin-empezar", "Sin empezar"]] as Array<[Filtro, string]>).map(([id, txt]) =>
        el("button", {
          class: "btn sec pe filtro", type: "button", "aria-pressed": String(filtro === id), "data-filtro": id,
          onclick: () => { filtro = id; renderVocab(); $<HTMLElement>(`#vocabApp [data-filtro="${id}"]`)?.focus(); },
        }, txt, el("span", { class: "chip" }, String(filtrar(mazos, id).length))))));

  const vistos = filtrar(mazos, filtro);
  if (!vistos.length) {
    host.append(el("div", { class: "vacio" }, icono("check", "i i-xl"),
      el("p", { class: "small" }, filtro === "repasar" ? "Ningún mazo tiene tarjetas por repasar." : "Ya has empezado todos los mazos."),
      el("button", { class: "btn sec pe", type: "button", onclick: () => { filtro = "todos"; renderVocab(); $<HTMLElement>('#vocabApp [data-filtro="todos"]')?.focus(); } }, "Ver todos")));
  }
  for (const g of GRUPOS_MAZO) {
    const suyos = vistos.filter(m => grupoDe(m.d.cat) === g);
    if (suyos.length) host.append(el("h3", { class: "h-lista voc-grupo" }, g), el("div", { class: "voc-mazos" }, suyos.map(m => filaMazo(m, m.d.id === deLaSemana))));
  }
  host.append(cajas());
}

/** Una fila es un botón: pulsarla empieza lo que toca en ese mazo. */
function filaMazo(m: Cuenta & { d: Deck }, deLaSemana: boolean): HTMLElement {
  const vistas = m.total - m.nuevas;
  const p = Math.round(vistas / m.total * 100);
  return el("button", { class: "fila", type: "button", "aria-current": deLaSemana ? "true" : null, onclick: () => empezar(m.d.id) },
    el("span", { class: "fila-t" }, m.d.name),
    el("span", { class: "fila-n" }, vistas + " de " + m.total + " palabras vistas" + (deLaSemana ? ", mazo de la semana" : "")),
    el("span", { class: "fila-hacer" + (m.repasar ? " ya" : "") }, accionDe(m).texto, icono("arrow")),
    el("span", { class: "bar", "aria-hidden": "true" }, el("i", { style: "width:" + p + "%" })));
}

function cajas(): HTMLElement {
  const c = [0, 0, 0, 0, 0];
  T().decks.forEach(d => d.cards.forEach((_x, i) => { const r = P().srs[d.id + ":" + i]; if (r) c[r.b - 1]++; }));
  return el("details", { class: "plegable" },
    el("summary", {}, "Cómo se reparten tus palabras"),
    el("p", { class: "small" }, "Cada acierto sube la palabra una caja y tarda más en volver. Un fallo la devuelve a la primera y la apunta en Mis palabras."),
    el("div", { class: "cajitas" }, c.map((n, i) => el("div", { class: "cajita" },
      el("span", { class: "cajita-v" }, String(n)),
      el("span", { class: "cajita-l" }, "Caja " + (i + 1)),
      el("span", { class: "cajita-d" }, BOX_DAYS[i + 1] ? "vuelve en " + BOX_DAYS[i + 1] + (BOX_DAYS[i + 1] === 1 ? " día" : " días") : "vuelve hoy")))));
}

function salir(): void {
  sesion = null;
  renderVocab();
  $<HTMLElement>("#vocabApp .btn")?.focus();
}

/* ─────────────── armar la tanda ─────────────── */

/** Sin mazo, mezcla lo que toca repasar de todos. `solo` repite unas tarjetas concretas. */
function armar(deck: string | null, solo?: Array<{ deck: string; i: number }>): void {
  // Repetir lo fallado en práctica libre sigue sin mover cajas.
  let tipo: TipoTanda = solo && sesion?.tipo === "libre" ? "libre" : "repaso";
  let cartas = solo ?? [];
  if (!solo) {
    if (deck) tipo = accionDe(cuenta(mazo(deck))).tipo;
    const de = (d: string, is: number[]) => is.map(i => ({ deck: d, i }));
    cartas = tipo === "nuevas" ? de(deck!, newCards(deck!).slice(0, NUEVAS))
      : barajar(tipo === "libre" ? de(deck!, mazo(deck!).cards.map((_c, i) => i))
        : (deck ? [deck] : T().decks.map(d => d.id)).flatMap(d => de(d, dueCards(d)))).slice(0, TANDA);
  }
  const preguntas = cartas.map((c, n): Turno => ({ ...c, modo: modoDe(modoSel, n, mazo(c.deck), c.i) }));
  sesion = {
    deck, tipo, pos: 0, aciertos: 0, fallos: 0, conPista: 0,
    falladas: [], alCuaderno: [], resuelto: null, pistas: 0,
    turnos: tipo === "nuevas" ? [...cartas.map((c): Turno => ({ ...c, modo: "nueva" })), ...preguntas] : preguntas,
  };
}

function empezar(deck: string | null, solo?: Array<{ deck: string; i: number }>): void {
  armar(deck, solo);
  renderVocab();
}

/** En mixto va rotando; en los demás, siempre el mismo (con red de seguridad). */
function modoDe(modo: Modo, n: number, d: Deck, i: number): Exclude<Modo, "mixto"> {
  let m: Exclude<Modo, "mixto"> = modo === "mixto" ? RUEDA[n % RUEDA.length] : modo;
  // El modo contexto necesita que la palabra aparezca en su frase de ejemplo.
  if (m === "contexto" && !hueco(d.cards[i])) m = "reconocer";
  if (m === "oirla" && !hayVoz()) m = "escribir";
  return m;
}

/** La frase de ejemplo con la palabra tapada, o null si no se puede tapar. */
function hueco(c: Card): { texto: string; palabra: string } | null {
  const [term, , , ex] = c;
  if (!ex) return null;
  const raiz = term.split(" ")[0];
  if (raiz.length < 3) return null;
  const re = new RegExp("\\b" + raiz.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\w*", "i");
  if (!re.test(ex)) return null;
  return { texto: ex.replace(re, "______"), palabra: term };
}

/* ─────────────── pantalla 2 · la tanda ─────────────── */

function pintarSesion(host: HTMLElement): void {
  const s = sesion!;
  if (s.pos >= s.turnos.length) { pintarResumen(host); return; }

  const turno = s.turnos[s.pos];
  const d = mazo(turno.deck);
  const c = d.cards[turno.i] as Card;

  const cab = el("div", { class: "ses-cab" },
    el("button", { class: "btn ghost small", type: "button", onclick: salir }, icono("x"), "Salir"),
    el("div", { class: "ses-barra" }, el("i", { style: "width:" + Math.round(s.pos / s.turnos.length * 100) + "%" })),
    el("span", { class: "mono tiny" }, (s.pos + 1) + " / " + s.turnos.length));

  const cuerpo = el("div", { class: "ses-cuerpo", tabindex: "-1", role: "group", "aria-label": "Tarjeta " + (s.pos + 1) + " de " + s.turnos.length });
  const pie = el("div", { class: "ses-pie" });

  if (turno.modo === "nueva") presentar(c, cuerpo, pie);
  else pregunta(d, turno, c, cuerpo, pie);

  const caja = el("div", { class: "sesion" }, cab, cuerpo, pie);
  // Con teclado, 1 a 4 eligen la opción.
  caja.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input")) return;
    if (/^[1-4]$/.test(e.key)) caja.querySelectorAll<HTMLButtonElement>(".opciones .opt")[Number(e.key) - 1]?.click();
  });
  host.append(caja);
  ajustarAlto(caja);
  // Repintar quita el foco de donde estaba: se deja en la tarjeta nueva, si la vista está abierta.
  if (turno.modo !== "escribir" && turno.modo !== "oirla") cuerpo.focus({ preventScroll: true });
}

function siguiente(): void {
  const s = sesion!;
  s.pos++;
  s.resuelto = null;
  s.pistas = 0;
  renderVocab();
}

const botonOir = (c: Card) => hayVoz()
  ? el("button", { class: "btn ghost", type: "button", onclick: () => hablar(c[0], { rate: 0.9 }) }, icono("speaker"), "Oírla") : null;

/** Enseñar antes de preguntar: una palabra nueva no se puede fallar sin haberla visto. */
function presentar(c: Card, cuerpo: HTMLElement, pie: HTMLElement): void {
  cuerpo.append(...[
    el("span", { class: "ses-modo" }, "Palabra nueva"),
    el("div", { class: "ses-term", lang: "en" }, c[0]),
    c[1] ? el("div", { class: "ipa" }, c[1]) : null,
    el("div", { class: "ses-es" }, c[2]),
    c[3] ? el("p", { class: "ses-frase", lang: "en" }, c[3]) : null,
  ].filter(n => n !== null));
  pie.append(el("div", { class: "row" }, botonOir(c),
    el("button", { class: "btn crece", type: "button", onclick: siguiente }, "Siguiente", icono("chev"))));
}

/** Apunta el resultado, califica la caja y deja el pie listo para seguir. */
function resolver(d: Deck, turno: Turno, c: Card, ok: boolean, pie: HTMLElement, cerca = false): void {
  const s = sesion!;
  if (s.resuelto) return;
  const conPista = s.pistas > 0;
  s.resuelto = { ok, conPista };
  if (ok) { s.aciertos++; if (conPista) s.conPista++; } else { s.fallos++; s.falladas.push({ deck: d.id, i: turno.i }); }

  // La práctica libre no mueve cajas: adelantar un repaso estropea el intervalo.
  if (s.tipo === "libre") bump("vocab", ok);
  else gradeCard(d.id, turno.i, ok, conPista);

  if (!ok && !tiene(c[0])) { anadirCarta(c, d.name); s.alCuaderno.push(c[0]); }
  save();

  pie.replaceChildren(
    el("div", { class: "fb " + (ok ? "" : "err"), role: "status", style: "text-align:left" },
      el("div", { style: "font-weight:600" }, ok ? (conPista ? "Bien, con ayuda" : "Correcto") : (cerca ? "Casi. Era: " : "Era: ") + c[0]),
      el("div", { class: "small", style: "margin-top:4px" }, c[2] + (c[1] ? "  " + c[1] : "")),
      c[3] ? el("div", { class: "tiny", lang: "en", style: "margin-top:6px;font-style:italic" }, "“" + c[3] + "”") : null,
      !ok ? el("div", { class: "tiny", style: "margin-top:6px" }, "Está en Mis palabras para que la practiques escribiéndola.") : null),
    el("div", { class: "row", style: "margin-top:10px" }, botonOir(c),
      el("button", { class: "btn crece", type: "button", onclick: siguiente }, "Siguiente", icono("chev"))));
  (pie.querySelector(".crece") as HTMLElement | null)?.focus();
}

/* ─────────────── las cinco preguntas ─────────────── */

/** Cuatro opciones; al responder se marcan la buena y la tuya, con color y con texto. */
function respuestas(opciones: string[], correcta: string, enIngles: boolean, alResponder: (ok: boolean) => void): HTMLElement {
  const caja = el("div", { class: "opciones" });
  opciones.forEach(o => caja.append(el("button", {
    class: "opt", type: "button", lang: enIngles ? "en" : null,
    onclick: (e: MouseEvent) => {
      if (sesion!.resuelto) return;
      caja.querySelectorAll<HTMLButtonElement>(".opt").forEach((b, n) => {
        if (opciones[n] === correcta) { b.classList.add("ok"); b.append(el("span", { class: "sr-only" }, ", correcta")); }
        b.disabled = true;
      });
      if (o !== correcta) (e.currentTarget as HTMLElement).classList.add("mal");
      alResponder(o === correcta);
    },
  }, o)));
  return caja;
}

function pregunta(d: Deck, turno: Turno, c: Card, cuerpo: HTMLElement, pie: HTMLElement): void {
  const [term, ipa, es] = c;
  const rec = P().srs[d.id + ":" + turno.i];
  const etiqueta = (t: string) => el("span", { class: "ses-modo" }, t, rec ? el("span", { class: "chip" }, "caja " + rec.b) : null);

  if (turno.modo === "reconocer" || turno.modo === "inverso") {
    const alReves = turno.modo === "inverso";
    const campo: 0 | 2 = alReves ? 0 : 2;
    const correcta = c[campo];
    const opciones = barajar([correcta, ...distractores(d, turno.i, campo)]);
    // append() del DOM escribe "null": filtrar los huecos (p. ej. cartas sin IPA).
    cuerpo.append(...[
      etiqueta(alReves ? "¿Cómo se dice?" : "¿Qué significa?"),
      el("div", { class: "ses-term", lang: alReves ? null : "en" }, alReves ? es : term),
      !alReves && ipa ? el("div", { class: "ipa" }, ipa) : null,
      !alReves && hayVoz()
        ? el("button", { class: "btn ghost small", style: "margin-top:10px", type: "button", onclick: () => hablar(term, { rate: 0.9 }) }, icono("speaker"), "Oírla")
        : null,
    ].filter((n): n is HTMLElement => n !== null));
    cuerpo.append(respuestas(opciones, correcta, alReves, ok => resolver(d, turno, c, ok, pie)));
    return;
  }

  if (turno.modo === "contexto") {
    const h = hueco(c)!;
    const opciones = barajar([term, ...distractores(d, turno.i, 0)]);
    cuerpo.append(
      etiqueta("Completa la frase"),
      el("div", { class: "ses-frase", lang: "en" }, h.texto),
      el("div", { class: "tiny", style: "margin-top:8px" }, es));
    cuerpo.append(respuestas(opciones, term, true, ok => resolver(d, turno, c, ok, pie)));
    return;
  }

  /* escribir / oírla: entrada libre con pistas escalonadas */
  const deOido = turno.modo === "oirla";
  if (deOido) hablar(term, { rate: 0.85 });

  const inp = el("input", {
    type: "text", id: "vocIn", "aria-label": "Tu respuesta en inglés", placeholder: "escríbela en inglés", lang: "en",
    autocomplete: "off", autocapitalize: "off", spellcheck: "false",
  }) as HTMLInputElement;
  const zonaPista = el("div", { class: "pistas" });

  cuerpo.append(
    etiqueta(deOido ? "Escucha y escríbela" : "¿Cómo se escribe?"),
    deOido
      ? el("button", { class: "btn ghost", style: "margin-top:6px", type: "button", onclick: () => hablar(term, { rate: 0.8 }) }, icono("speaker"), "Repetir")
      : el("div", { class: "ses-term chico" }, es),
    el("div", { style: "margin-top:14px" }, inp),
    zonaPista);

  const comprobar = () => {
    if (sesion!.resuelto) return;
    if (!inp.value.trim()) { inp.focus(); return; }
    const ok = acierta({ en: term }, inp.value);
    inp.disabled = true;
    inp.classList.add(ok ? "ok" : "mal");
    resolver(d, turno, c, ok, pie, casi({ en: term }, inp.value));
  };
  // El foco salta a «Siguiente»: sin cancelar, este mismo Enter lo pulsaría y no se vería la corrección.
  inp.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); comprobar(); } });

  const PISTAS = pistasDe(c, deOido);
  const btnPista = el("button", {
    class: "btn ghost", type: "button",
    onclick: () => {
      const s = sesion!;
      if (s.pistas >= PISTAS.length) return;
      zonaPista.append(el("div", { class: "pista" }, PISTAS[s.pistas]));
      s.pistas++;
      if (s.pistas >= PISTAS.length) (btnPista as HTMLButtonElement).disabled = true;
      btnPista.textContent = s.pistas >= PISTAS.length ? "No hay más pistas" : "Otra pista (" + (PISTAS.length - s.pistas) + ")";
      inp.focus();
    },
  }, "Pista (" + PISTAS.length + ")");

  pie.append(el("div", { class: "row" },
    btnPista,
    el("button", { class: "btn q", type: "button", onclick: () => { inp.disabled = true; resolver(d, turno, c, false, pie); } }, "No la sé"),
    el("button", { class: "btn crece", type: "button", onclick: comprobar }, "Comprobar")));
  setTimeout(() => inp.focus(), 60);
}

/**
 * Las pistas, de la más barata a la más cara.
 *
 * Van en este orden a propósito: primero la forma de la palabra, luego dónde
 * vive, y solo al final los sonidos. Cada una obliga a pensar un poco más antes
 * de rendirse; ninguna la regala entera.
 */
function pistasDe(c: Card, deOido: boolean): string[] {
  const [term, ipa, es, ex] = c;
  const out: string[] = [];
  const forma = term.replace(/[a-zá-úñ]/gi, "_");
  out.push("Empieza por «" + term[0].toUpperCase() + "» y tiene esta forma:  " + term[0] + forma.slice(1));
  if (deOido) out.push("Significa: " + es);
  const h = hueco(c);
  if (h) out.push("Va en esta frase:  " + h.texto);
  else if (ex) out.push("Aparece en:  " + ex);
  if (term.length > 4) out.push("Las tres primeras letras:  " + term.slice(0, 3) + "…");
  if (ipa && !deOido) out.push("Suena así:  " + ipa);
  return out;
}

/* ─────────────── pantalla 3 · resumen ─────────────── */

function pintarResumen(host: HTMLElement): void {
  const s = sesion!;
  const total = s.aciertos + s.fallos;
  const pct = Math.round(s.aciertos / total * 100);
  const quedan = (s.deck ? [mazo(s.deck)] : T().decks).map(cuenta).reduce((n, c) => ({ total: 0, repasar: n.repasar + c.repasar, nuevas: n.nuevas + c.nuevas }));
  // Si lo único pendiente son las falladas, «otra tanda» sería la misma que repetirlas.
  const hayOtra = quedan.repasar > s.falladas.length || (!!s.deck && !s.falladas.length);
  const otra = s.deck ? accionDe({ ...quedan, total: -1 }).texto : "Otra tanda";

  host.append(el("div", { class: "card ses-fin" },
    el("h3", { class: "h-sec", id: "vocFin", tabindex: "-1" }, "Tanda terminada"),
    el("div", { class: "res-num" }, s.aciertos + " de " + total),
    el("p", { class: "small" }, pct === 100 ? "Todas bien." : pct >= 60 ? "Bien. Repite ahora las que fallaste y se te quedarán." : "Repite las falladas antes de seguir con otras."),
    s.conPista ? el("p", { class: "small" }, s.conPista + " con pista: no suben de caja y vuelven mañana como tarde.") : null,
    s.alCuaderno.length ? el("p", { class: "small" }, "Apuntadas en Mis palabras: ", el("span", { lang: "en" }, s.alCuaderno.join(", ")), ".") : null,
    el("div", { class: "row ahora-acc" },
      s.falladas.length ? el("button", { class: "btn", type: "button", onclick: () => empezar(s.deck, s.falladas) }, icono("rotate"),
        s.falladas.length === 1 ? "Repetir la fallada" : "Repetir las " + s.falladas.length + " falladas") : null,
      hayOtra ? el("button", { class: "btn" + (s.falladas.length ? " sec" : ""), type: "button", onclick: () => empezar(s.deck) }, icono("play"), otra) : null,
      el("button", { class: "btn q", type: "button", onclick: salir }, "Volver a los mazos")),
    s.alCuaderno.length ? el("button", { class: "btn q", type: "button", onclick: () => { sesion = null; go("mine"); } }, icono("bookmark"), "Escribirlas en Mis palabras") : null));
  $("#vocFin")?.focus({ preventScroll: true });
}
