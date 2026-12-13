/**
 * Abre y cierra el Tutor (rediseno-limpio AC-N11) sin salir de la vista: panel
 * no modal en escritorio y `<dialog>` modal por debajo de 960 px. La caja es una
 * sola y cambia de sitio, así que la conversación sobrevive a girar el móvil.
 */

import { $ } from "./dom";

const estrecho = matchMedia("(max-width:959px)");
let abierto = false;

const boton = () => $("#tutorBtn")!;
const panel = () => $("#tutorPanel")!;
const dialogo = () => $<HTMLDialogElement>("#tutorDlg")!;

function colocar(): void {
  const caja = $("#tutorCaja")!;
  const movil = estrecho.matches;
  boton().setAttribute("aria-controls", movil ? "tutorDlg" : "tutorPanel");
  boton().setAttribute("aria-expanded", String(abierto));
  (movil ? dialogo() : panel()).append(caja);
  panel().hidden = movil || !abierto;
  $(".app")!.toggleAttribute("data-tutor", abierto && !movil);
  if (abierto && movil) { if (!dialogo().open) dialogo().showModal(); }
  else if (dialogo().open) dialogo().close();
}

/** Con `encargo`, deja la tarea escrita en la caja, salvo que ya hubiera algo a medias. */
export function abrirTutor(encargo = ""): void {
  abierto = true;
  colocar();
  const caja = $<HTMLTextAreaElement>("#chatIn")!;
  if (encargo && !caja.value.trim()) caja.value = encargo;
  caja.focus();
}

function cerrar(): void {
  if (!abierto) return;
  abierto = false;
  colocar();
  boton().focus();
}

/** Navegar con el Tutor a pantalla completa lo cierra; en escritorio se queda. */
export function cerrarTutorModal(): void {
  if (estrecho.matches) cerrar();
}

export function montarTutor(): void {
  boton().addEventListener("click", () => (abierto ? cerrar() : abrirTutor()));
  $("#tutorCerrar")!.addEventListener("click", cerrar);
  panel().addEventListener("keydown", e => { if (e.key === "Escape") cerrar(); });
  // Escape y el gesto de atrás cierran el <dialog> por su cuenta.
  dialogo().addEventListener("close", () => { if (estrecho.matches) cerrar(); });
  estrecho.addEventListener("change", () => { if (abierto) { colocar(); $("#chatIn")!.focus(); } });
}
