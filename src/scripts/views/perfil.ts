/**
 * Módulo 18 · Mi perfil (cuenta-y-perfil AC-16 a AC-18): ver y editar el perfil
 * del servidor, con estados de carga, vacío, error, guardando y guardado, y el
 * resumen de aprendizaje que la app ya calcula en el dispositivo.
 */

import { $, $$, anunciar } from "../dom";
import * as api from "../api";
import { S } from "../state";
import { SKILLS, daysDone, levelLabelData, mastery, streakLen } from "../progress";
import { resumenAprendizaje, validarPerfil, type CamposPerfil } from "../perfil";
import { go } from "../nav";

/** Campo del perfil → id del control (y prefijo de su ayuda y su error). */
const CONTROLES: Record<keyof CamposPerfil, string> = {
  displayName: "pfNombre",
  goal: "pfObjetivo",
  examDate: "pfFecha",
  targetLevel: "pfNivel",
  minutesPerDay: "pfMinutos",
  daysPerWeek: "pfDias",
};
const ORDEN = Object.keys(CONTROLES) as Array<keyof CamposPerfil>;

/** null = sin perfil; undefined = aún no se sabe. */
let perfil: api.PerfilGuardado | null | undefined;
let alCambiar: () => void = () => {};
/** Quién repinta el nombre fuera de esta vista (el menú de la cuenta). */
export function setPerfilListener(fn: () => void): void { alCambiar = fn; }
export function nombrePerfil(): string { return perfil?.displayName ?? ""; }
function fijar(p: typeof perfil): void { perfil = p; alCambiar(); }
let pidiendo: Promise<api.PerfilGuardado | null> | null = null;
let invitacionPendiente = false;
/** Sube con cada cambio de sesión: una respuesta de otra sesión se descarta. */
let generacion = 0;

const form = () => $<HTMLFormElement>("#perfilForm")!;
const control = (campo: keyof CamposPerfil) => $<HTMLElement>("#" + CONTROLES[campo])!;

/** Pide el perfil una sola vez a la vez; lo comparten la vista y la comprobación de entrada. */
function obtener(): Promise<api.PerfilGuardado | null> {
  if (pidiendo) return pidiendo;
  const suya = generacion;
  const peticion = api.leerPerfil()
    .then(p => { if (suya === generacion) fijar(p); return p; })
    .finally(() => { if (pidiendo === peticion) pidiendo = null; });
  pidiendo = peticion;
  return peticion;
}

function ver(id: string, visible: boolean): void {
  const n = $("#" + id);
  if (n) n.hidden = !visible;
}

function leerCampos(): CamposPerfil {
  const valor = (id: string) => $<HTMLInputElement>("#" + id)!.value;
  return {
    displayName: valor("pfNombre"),
    goal: valor("pfObjetivo"),
    examDate: valor("pfFecha"),
    targetLevel: $<HTMLInputElement>('#pfNivel input[name="targetLevel"]:checked')?.value ?? "",
    minutesPerDay: valor("pfMinutos"),
    daysPerWeek: valor("pfDias"),
  };
}

function rellenar(p: api.PerfilGuardado | null): void {
  $<HTMLInputElement>("#pfNombre")!.value = p?.displayName ?? "";
  $<HTMLSelectElement>("#pfObjetivo")!.value = p?.goal ?? "";
  // Sin perfil se propone la fecha de «Qué examen» (se guarda solo si se pulsa Guardar).
  $<HTMLInputElement>("#pfFecha")!.value = p ? p.examDate ?? "" : S.examDate ?? "";
  $$<HTMLInputElement>('#pfNivel input[name="targetLevel"]').forEach(r => { r.checked = r.value === p?.targetLevel; });
  // Sin perfil, los del plan de serie: 45 minutos, 5 días.
  $<HTMLInputElement>("#pfMinutos")!.value = String(p?.minutesPerDay ?? 45);
  $<HTMLInputElement>("#pfDias")!.value = String(p?.daysPerWeek ?? 5);
  ORDEN.forEach(limpiarError);
}

function marcarError(campo: keyof CamposPerfil, mensaje: string): void {
  const id = CONTROLES[campo];
  const objetivo = campo === "targetLevel" ? $<HTMLElement>("#pfNivel")! : control(campo);
  objetivo.setAttribute("aria-invalid", "true");
  objetivo.setAttribute("aria-describedby", `${id}Err ${id}Ayuda`);
  const err = $("#" + id + "Err")!;
  err.textContent = mensaje;
  err.hidden = false;
}

function limpiarError(campo: keyof CamposPerfil): void {
  const id = CONTROLES[campo];
  const objetivo = campo === "targetLevel" ? $<HTMLElement>("#pfNivel")! : control(campo);
  objetivo.removeAttribute("aria-invalid");
  objetivo.setAttribute("aria-describedby", `${id}Ayuda`);
  $("#" + id + "Err")!.hidden = true;
}

/** El foco va al primer campo con error (en el nivel, a su primera opción). */
function enfocar(campo: keyof CamposPerfil): void {
  if (campo === "targetLevel") $<HTMLInputElement>('#pfNivel input[name="targetLevel"]')?.focus();
  else control(campo).focus();
}

function pintarResumen(): void {
  const r = resumenAprendizaje({
    nivel: levelLabelData(),
    dias: daysDone(),
    racha: streakLen(),
    areas: SKILLS.filter(([k]) => k !== "diag").map(([k, nombre]) => [nombre, mastery(k)]),
  });
  $("#perfilNivel")!.textContent = r.nivel;
  $("#perfilNivelDetalle")!.textContent = r.nivelDetalle;
  $("#perfilDias")!.textContent = r.diasHechos;
  $("#perfilRacha")!.textContent = r.racha;
  const lista = $("#perfilDebiles")!;
  lista.replaceChildren(...r.debiles.map(d => {
    const li = document.createElement("li");
    li.textContent = `${d.nombre}: ${d.pct} % de acierto`;
    return li;
  }));
  ver("perfilDebilesVacio", r.debiles.length === 0);
}

async function cargar(): Promise<void> {
  ver("perfilError", false);
  if (!api.isSignedIn()) {
    ver("perfilSinSesion", true);
    ver("perfilForm", false);
    return;
  }
  ver("perfilSinSesion", false);
  if (perfil === undefined) {
    const suya = generacion;
    ver("perfilCargando", true);
    ver("perfilForm", false);
    try {
      await obtener();
    } catch (e) {
      ver("perfilCargando", false);
      if (suya !== generacion) return;
      $("#perfilErrorTx")!.textContent = e instanceof api.ApiError && e.code === "network"
        ? "No se pudo cargar tu perfil: sin conexión. Tu estudio sigue funcionando."
        : "No se pudo cargar tu perfil. Inténtalo otra vez en un momento.";
      ver("perfilError", true);
      return;
    }
    ver("perfilCargando", false);
    // La sesión cambió mientras llegaba: lo pinta la siguiente visita, con la sesión nueva.
    if (suya !== generacion) return;
  }
  rellenar(perfil ?? null);
  ver("perfilVacio", perfil === null);
  ver("perfilForm", true);
}

export function renderPerfil(): void {
  pintarResumen();
  // Con el formulario a la vista no se pisa lo que se está escribiendo.
  if (form().hidden) void cargar();
}

/**
 * Tras entrar con sesión: si la cuenta no tiene perfil, se invita a completarlo
 * (AC-18). Con el onboarding abierto espera a que termine (`abrirInvitacion`).
 */
export async function comprobarPerfil(): Promise<void> {
  if (!api.isSignedIn()) return;
  const suya = generacion;
  let p: api.PerfilGuardado | null;
  try {
    p = await obtener();
  } catch (e) {
    // Sin red: se propondrá en la próxima entrada. Una sesión caducada ya la trata la
    // app (refreshSession). Cualquier otra cosa se deja ver en la consola.
    const code = e instanceof api.ApiError ? e.code : "desconocido";
    if (code !== "network" && code !== "not_authenticated") console.warn("[perfil] no se pudo comprobar el perfil:", code);
    return;
  }
  if (p !== null || suya !== generacion) return;
  invitacionPendiente = true;
  if (!document.body.classList.contains("onboarding")) abrirInvitacion();
}

/**
 * Olvida el perfil de la sesión anterior (al cerrar sesión o al entrar con otra):
 * la próxima visita a la vista lo vuelve a pedir con la sesión que haya entonces.
 * Una petición en curso de la sesión anterior ya no escribe nada (`generacion`).
 */
export function olvidarPerfil(): void {
  generacion++;
  fijar(undefined);
  pidiendo = null;
  invitacionPendiente = false;
  ver("perfilAviso", false);
  ver("perfilForm", false);
  ver("perfilError", false);
  const estado = $("#perfilGuardado");
  if (estado) estado.textContent = "";
}

/** Abre Mi perfil con la invitación si hay una pendiente. Devuelve si la abrió. */
export function abrirInvitacion(): boolean {
  if (!invitacionPendiente) return false;
  invitacionPendiente = false;
  ver("perfilAviso", true);
  go("perfil");
  $("#perfilAviso")!.focus();
  return true;
}

$("#perfilLuego")?.addEventListener("click", () => {
  ver("perfilAviso", false);
  go("panel");
});

$("#perfilReintentar")?.addEventListener("click", () => { void cargar(); });

ORDEN.forEach(campo => {
  const ev = campo === "targetLevel" || campo === "goal" ? "change" : "input";
  (campo === "targetLevel" ? $("#pfNivel") : control(campo))?.addEventListener(ev, () => limpiarError(campo));
});

form()?.addEventListener("submit", async e => {
  e.preventDefault();
  const boton = $<HTMLButtonElement>("#perfilGuardar")!;
  const estado = $("#perfilGuardado")!;
  if (boton.disabled) return;

  ORDEN.forEach(limpiarError);
  const r = validarPerfil(leerCampos());
  if ("errores" in r) {
    const errores = r.errores;
    const conError = ORDEN.filter(c => errores[c]);
    conError.forEach(c => marcarError(c, errores[c]!));
    estado.textContent = conError.length === 1 ? "Revisa el campo marcado." : `Revisa los ${conError.length} campos marcados.`;
    enfocar(conError[0]);
    return;
  }

  boton.disabled = true;
  boton.setAttribute("aria-busy", "true");
  boton.textContent = "Guardando…";
  estado.textContent = "Guardando tu perfil…";
  try {
    fijar(await api.guardarPerfil(r.perfil));
    const hora = new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    estado.textContent = `Guardado a las ${hora}.`;
    ver("perfilVacio", false);
    ver("perfilAviso", false);
    anunciar("Perfil guardado.");
  } catch (err) {
    const campo = err instanceof api.ApiError ? err.data?.field as keyof CamposPerfil | undefined : undefined;
    if (err instanceof api.ApiError && err.code === "bad_profile" && campo && campo in CONTROLES) {
      marcarError(campo, err.message);
      estado.textContent = "Revisa el campo marcado.";
      enfocar(campo);
    } else if (err instanceof api.ApiError && err.code === "not_authenticated") {
      estado.textContent = "No se pudo guardar: tu sesión caducó. Vuelve a entrar; lo escrito se perderá al salir de la página.";
    } else if (err instanceof api.ApiError && err.code === "network") {
      estado.textContent = "No se pudo guardar: sin conexión. Lo escrito sigue aquí; vuelve a pulsar «Guardar mi perfil».";
    } else {
      estado.textContent = "No se pudo guardar. Inténtalo otra vez en un momento.";
    }
  } finally {
    boton.disabled = false;
    boton.removeAttribute("aria-busy");
    boton.textContent = "Guardar mi perfil";
  }
});
