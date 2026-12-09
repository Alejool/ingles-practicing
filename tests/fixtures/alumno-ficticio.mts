/**
 * Alumno ficticio para la suite de interfaz (rediseno-limpio 1.6). No hay datos
 * reales: es un alumno inventado de B1 → B2 que lleva ~3,5 semanas, con contenido
 * real de la ruta (diagnóstico, mazos, gramática) y un generador con semilla fija.
 * Las fechas salen de `HOY_FIXTURE`, no del reloj: los tests de navegador fijan
 * ese mismo instante con `page.clock` (tests/ui/fixtures.ts).
 *
 * Regenerar el JSON (lo vigila tests/alumno-ficticio.test.mts):
 *   node --experimental-strip-types tests/fixtures/alumno-ficticio.mts
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { TRACK } from "../../src/data/b1b2/index.ts";
import { blankTrack, type AppState, type TrackProgress } from "../../src/scripts/state.ts";

export const HOY_FIXTURE = "2026-12-08T15:00:00.000Z";
export const RUTA_JSON = fileURLToPath(new URL("./progreso-alumno-ficticio.json", import.meta.url));

const DAY = 86400000;
const pct = (a: number, b: number) => Math.round((a / b) * 100);

export function alumnoFicticio(): AppState {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const hoy = Date.parse(HOY_FIXTURE);
  const haceDias = (n: number) => new Date(hoy - n * DAY).toISOString().slice(0, 10);

  // Mismo contenido que ve la app (mazos y unidades ya ensamblados por index.ts).
  const { diag: DIAG, decks: DECKS, grammar: GRAM } = TRACK;

  // Diagnóstico: ~65 %, fallos concentrados en las áreas más difíciles.
  const answers: Record<string, number> = {};
  let right = 0;
  for (const it of DIAG) {
    const acierta = rnd() < (/cond|pass|report|invers/i.test(it.area) ? 0.4 : 0.75);
    answers[it.id] = acierta ? it.a : (it.a + 1) % it.opts.length;
    if (acierta) right++;
  }

  // Días del plan hechos: 1–17 con el 9 saltado (el día actual es el 9); abierto el 18.
  const days: Record<string, boolean> = {};
  for (let n = 1; n <= 17; n++) if (n !== 9) days[String(n)] = true;

  // Tarjetas: los dos primeros mazos estudiados, con cajas Leitner variadas.
  const srs: TrackProgress["srs"] = {};
  for (const dk of DECKS.slice(0, 2)) dk.cards.forEach((_c, i) => {
    const b = 1 + Math.floor(rnd() * 5);
    srs[`${dk.id}:${i}`] = { b, due: hoy + (rnd() < 0.3 ? -DAY : b * 2 * DAY), seen: b + 1 };
  });

  // Gramática: dos unidades limpias y dos a medias (mismo formato que grammar.ts: índice → acierto).
  const gram: TrackProgress["gram"] = {};
  GRAM.slice(0, 4).forEach((u, j) => {
    const rec: Record<string, boolean> = {};
    u.dr.forEach((_d, i) => { if (j < 2 || i < u.dr.length / 2) rec[i] = j < 2 || rnd() < 0.7; });
    gram[u.id] = rec;
  });

  // Racha: últimos 25 días con tres huecos.
  const streakDays: string[] = [];
  for (let n = 24; n >= 0; n--) if (![20, 13, 6].includes(n)) streakDays.push(haceDias(n));

  const counters: TrackProgress["counters"] = {};
  for (const d of streakDays.slice(-7)) counters[d] = { cards: 8 + Math.floor(rnd() * 12), drills: 3 + Math.floor(rnd() * 6), uoe: Math.floor(rnd() * 5) };

  // Borrador del primer writing (inventado), escrito hoy: Writing anota su longitud en el contador del día.
  const borrador = "Dear Sam, thanks for your letter. I am writing to tell you about my plans for the summer, which are quite different this year.";
  counters[haceDias(0)].words = (borrador.match(/\S+/g) || []).length;

  const mock = { d: haceDias(3), s: 34, cs: 165, m: 0, t: 55 };
  const quiz = { at: hoy - 5 * DAY, right: 8, total: 10, secs: 240, areas: ["Gramática", "Vocabulario"] };

  const track: TrackProgress = {
    ...blankTrack(),
    days, current: 18,
    diag: { answers, done: true, score: { right, pct: pct(right, DIAG.length) } },
    srs, gram,
    writing: { [TRACK.writing[0].id]: { text: borrador, chk: { 0: true, 1: true } } },
    mock: { best: pct(mock.s, mock.t), current: 1, history: [mock] },
    stats: {
      gram: { ok: 142, n: 198 }, vocab: { ok: 311, n: 402 }, mine: { ok: 5, n: 9 }, uoe: { ok: 58, n: 96 },
      read: { ok: 21, n: 30 }, listen: { ok: 17, n: 28 }, diag: { ok: right, n: DIAG.length }, mock: { ok: mock.s, n: mock.t },
    },
    counters,
    mine: [
      { id: "m1", en: "take for granted", es: "dar por sentado", ex: "Don't take your health for granted.", box: 2, fails: 3, seen: 5, due: hoy, again: true, added: hoy - 10 * DAY, from: "a mano" },
      { id: "m2", en: "be keen on", es: "tener ganas de / gustar", ex: "She is keen on learning Italian.", box: 3, fails: 1, seen: 4, due: hoy + 3 * DAY, again: false, added: hoy - 6 * DAY, from: "a mano" },
    ],
    quiz: { best: pct(quiz.right, quiz.total), history: [quiz] },
  };

  return {
    track: "b1b2",
    tracks: { a2b1: blankTrack(), b1b2: track },
    errors: [
      { id: hoy - 9 * DAY, text: "I am agree with you", cat: "gramática", d: haceDias(9), fix: "I agree with you" },
      { id: hoy - 4 * DAY, text: "depend of the weather", cat: "preposiciones", d: haceDias(4), fix: "depend on the weather" },
      { id: hoy - 1 * DAY, text: "I have 25 years", cat: "vocabulario", d: haceDias(1), fix: "I am 25 (years old)" },
    ],
    // Logros ya vistos: los que gana con este progreso en HOY_FIXTURE (si no, el Panel los marcaría y escribiría).
    seen: ["a-start", "a-week", "s-3", "v-100", "v-box5", "g-unit", "m-first", "m-60", "q-first"],
    streak: { days: streakDays, last: streakDays[streakDays.length - 1] },
    examDate: haceDias(-120), theme: null, ai: {}, onboarded: true,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(RUTA_JSON, JSON.stringify(alumnoFicticio(), null, 2) + "\n");
  console.log("escrito", RUTA_JSON);
}
