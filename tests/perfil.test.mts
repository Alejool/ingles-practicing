/**
 * Lógica de Mi perfil (src/scripts/perfil.ts): validación espejo del servidor y
 * resumen de aprendizaje local. cuenta-y-perfil 5.1 (AC-15, AC-17).
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { NIVELES, OBJETIVOS, resumenAprendizaje, validarPerfil, type CamposPerfil } from "../src/scripts/perfil.ts";

const BUENO: CamposPerfil = {
  displayName: "  Ana  ", goal: "b2_first", examDate: "2027-06-12", targetLevel: "B2", minutesPerDay: "45", daysPerWeek: "5",
};

test("listas: los siete objetivos y tres niveles del servidor, con su texto y para qué sirven", () => {
  assert.deepEqual(OBJETIVOS.map(o => o.valor), ["b1_preliminary", "b2_first", "ielts", "work", "travel", "studies", "other"]);
  assert.deepEqual(OBJETIVOS.map(o => o.texto), ["Cambridge B1 Preliminary", "Cambridge B2 First", "IELTS", "Trabajo", "Viaje", "Estudios", "Otro"]);
  assert.deepEqual(NIVELES, ["B1", "B2", "C1"]);
});

test("un perfil válido sale con números y nombre recortado", () => {
  assert.deepEqual(validarPerfil(BUENO), {
    ok: true,
    perfil: { displayName: "Ana", goal: "b2_first", examDate: "2027-06-12", targetLevel: "B2", minutesPerDay: 45, daysPerWeek: 5 },
  });
});

test("la fecha vacía es null", () => {
  const r = validarPerfil({ ...BUENO, examDate: "" });
  assert.equal(r.ok && r.perfil.examDate, null);
});

test("cada campo inválido da su mensaje (los mismos que el servidor)", () => {
  const casos: Array<[Partial<CamposPerfil>, keyof CamposPerfil, string]> = [
    [{ displayName: "   " }, "displayName", "Escribe cómo quieres que te llamemos."],
    [{ displayName: "a".repeat(61) }, "displayName", "El nombre puede tener como mucho 60 caracteres."],
    [{ goal: "" }, "goal", "Elige uno de los objetivos de la lista."],
    [{ examDate: "2027-02-30" }, "examDate", "La fecha de examen tiene que ser una fecha real (AAAA-MM-DD)."],
    [{ examDate: "1999-12-31" }, "examDate", "La fecha de examen tiene que estar entre 2000 y 2100."],
    [{ targetLevel: "A2" }, "targetLevel", "Elige B1, B2 o C1."],
    [{ minutesPerDay: "9" }, "minutesPerDay", "Los minutos al día van de 10 a 180."],
    [{ minutesPerDay: "45.5" }, "minutesPerDay", "Los minutos al día van de 10 a 180."],
    [{ minutesPerDay: "" }, "minutesPerDay", "Los minutos al día van de 10 a 180."],
    [{ daysPerWeek: "8" }, "daysPerWeek", "Los días por semana van de 1 a 7."],
  ];
  for (const [cambio, campo, mensaje] of casos) {
    const r = validarPerfil({ ...BUENO, ...cambio });
    assert.equal(r.ok, false, campo);
    assert.equal(!r.ok && r.errores[campo], mensaje);
  }
});

test("junta todos los errores a la vez, en el orden del formulario", () => {
  const r = validarPerfil({ ...BUENO, displayName: "", daysPerWeek: "0" });
  assert.equal(r.ok, false);
  assert.deepEqual(!r.ok && Object.keys(r.errores), ["displayName", "daysPerWeek"]);
});

test("resumen sin datos: lo dice", () => {
  const r = resumenAprendizaje({ nivel: { v: "—", s: "Haz el diagnóstico" }, dias: { d: 0, t: 120 }, racha: 0, areas: [["Gramática", null]] });
  assert.equal(r.hayDatos, false);
  assert.equal(r.nivel, "Sin estimar");
  assert.equal(r.nivelDetalle, "Haz el diagnóstico");
  assert.equal(r.diasHechos, "0 de 120");
  assert.equal(r.racha, "Sin racha");
  assert.deepEqual(r.debiles, []);
});

test("resumen: las tres áreas más débiles, empates por orden, y textos", () => {
  const r = resumenAprendizaje({
    nivel: { v: "B1.2", s: "7/10 en el diagnóstico" },
    dias: { d: 12, t: 120 },
    racha: 1,
    areas: [["Gramática", 80], ["Vocabulario", 55], ["Use of English", 40], ["Reading", null], ["Listening", 55], ["Simulacro", 90]],
  });
  assert.equal(r.hayDatos, true);
  assert.equal(r.nivel, "B1.2");
  assert.equal(r.diasHechos, "12 de 120");
  assert.equal(r.racha, "1 día seguido");
  assert.deepEqual(r.debiles, [{ nombre: "Use of English", pct: 40 }, { nombre: "Vocabulario", pct: 55 }, { nombre: "Listening", pct: 55 }]);
  assert.equal(resumenAprendizaje({ ...{ nivel: { v: "B1", s: "" }, dias: { d: 1, t: 120 }, areas: [] }, racha: 4 }).racha, "4 días seguidos");
});
