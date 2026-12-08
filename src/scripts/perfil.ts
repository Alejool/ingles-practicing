/**
 * Lógica de Mi perfil (cuenta-y-perfil AC-15, AC-17), sin DOM ni estado:
 * - validación espejo de `Profile\Domain\StudentProfile` (el servidor decide);
 * - resumen de aprendizaje con lo que la app ya calcula en el dispositivo.
 */

import type { NivelMeta, Objetivo, Perfil } from "./api.ts";

/** Cada objetivo con su texto y con lo que cambia en la app (se enseña bajo el campo). */
export const OBJETIVOS: Array<{ valor: Objetivo; texto: string }> = [
  { valor: "b1_preliminary", texto: "Cambridge B1 Preliminary" },
  { valor: "b2_first", texto: "Cambridge B2 First" },
  { valor: "ielts", texto: "IELTS" },
  { valor: "work", texto: "Trabajo" },
  { valor: "travel", texto: "Viaje" },
  { valor: "studies", texto: "Estudios" },
  { valor: "other", texto: "Otro" },
];

export const NIVELES: NivelMeta[] = ["B1", "B2", "C1"];

/** Lo que hay en el formulario: todo texto, como lo dan los controles. */
export interface CamposPerfil {
  displayName: string;
  goal: string;
  examDate: string;
  targetLevel: string;
  minutesPerDay: string;
  daysPerWeek: string;
}

export type ResultadoPerfil =
  | { ok: true; perfil: Perfil }
  | { ok: false; errores: Partial<Record<keyof CamposPerfil, string>> };

function entero(texto: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(texto.trim())) return null;
  const n = Number(texto.trim());
  return n >= min && n <= max ? n : null;
}

function errorDeFecha(texto: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return "La fecha de examen tiene que ser una fecha real (AAAA-MM-DD).";
  const [a, m, d] = texto.split("-").map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d));
  if (fecha.getUTCFullYear() !== a || fecha.getUTCMonth() !== m - 1 || fecha.getUTCDate() !== d) {
    return "La fecha de examen tiene que ser una fecha real (AAAA-MM-DD).";
  }
  if (a < 2000 || a > 2100) return "La fecha de examen tiene que estar entre 2000 y 2100.";
  return null;
}

export function validarPerfil(c: CamposPerfil): ResultadoPerfil {
  const errores: Partial<Record<keyof CamposPerfil, string>> = {};
  const nombre = c.displayName.trim();
  if (!nombre) errores.displayName = "Escribe cómo quieres que te llamemos.";
  else if (Array.from(nombre).length > 60) errores.displayName = "El nombre puede tener como mucho 60 caracteres.";

  if (!OBJETIVOS.some(o => o.valor === c.goal)) errores.goal = "Elige uno de los objetivos de la lista.";

  const fecha = c.examDate.trim();
  const errFecha = fecha ? errorDeFecha(fecha) : null;
  if (errFecha) errores.examDate = errFecha;

  if (!NIVELES.includes(c.targetLevel as NivelMeta)) errores.targetLevel = "Elige B1, B2 o C1.";

  const minutos = entero(c.minutesPerDay, 10, 180);
  if (minutos === null) errores.minutesPerDay = "Los minutos al día van de 10 a 180.";
  const dias = entero(c.daysPerWeek, 1, 7);
  if (dias === null) errores.daysPerWeek = "Los días por semana van de 1 a 7.";

  if (Object.keys(errores).length) return { ok: false, errores };
  return {
    ok: true,
    perfil: {
      displayName: nombre,
      goal: c.goal as Objetivo,
      examDate: fecha || null,
      targetLevel: c.targetLevel as NivelMeta,
      minutesPerDay: minutos!,
      daysPerWeek: dias!,
    },
  };
}

/** Datos que ya calcula la app (progress.ts): nivel, días, racha y acierto por área. */
export interface DatosAprendizaje {
  nivel: { v: string; s: string };
  dias: { d: number; t: number };
  racha: number;
  /** [nombre del área, % de acierto o null si aún no hay respuestas] */
  areas: Array<[string, number | null]>;
}

export interface ResumenAprendizaje {
  hayDatos: boolean;
  nivel: string;
  nivelDetalle: string;
  diasHechos: string;
  racha: string;
  debiles: Array<{ nombre: string; pct: number }>;
}

export function resumenAprendizaje(d: DatosAprendizaje): ResumenAprendizaje {
  const conDatos = d.areas.filter((a): a is [string, number] => a[1] !== null);
  // `sort` es estable: los empates quedan en el orden de las áreas.
  const debiles = conDatos.slice().sort((a, b) => a[1] - b[1]).slice(0, 3).map(([nombre, pct]) => ({ nombre, pct }));
  const sinNivel = d.nivel.v === "—" || !d.nivel.v;
  return {
    hayDatos: !sinNivel || d.dias.d > 0 || d.racha > 0 || conDatos.length > 0,
    nivel: sinNivel ? "Sin estimar" : d.nivel.v,
    nivelDetalle: d.nivel.s,
    diasHechos: d.dias.d + " de " + d.dias.t,
    racha: d.racha <= 0 ? "Sin racha" : d.racha === 1 ? "1 día seguido" : d.racha + " días seguidos",
    debiles,
  };
}
