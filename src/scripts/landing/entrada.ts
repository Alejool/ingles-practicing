/**
 * Entrar desde la landing (landing-y-acceso AC-8, AC-10, AC-11; cuenta-y-perfil AC-10, AC-11).
 *
 * Tres modos en el mismo formulario, cambiados con «Entrar sin contraseña» y el
 * enlace del pie (landing-y-acceso AC-30, 2026-12-09):
 * - Entrar: correo + contraseña → sesión.
 * - Crear cuenta: correo + contraseña nueva → cuenta y sesión en el acto.
 * - Enlace: el enlace mágico de siempre, sin contraseña.
 * Con sesión se va a la app por el mismo camino que el enlace (`/#auth=<token>`,
 * plan C-8). Las peticiones van sin identificador de dispositivo: entrar en la
 * landing no escribe nada en el navegador (plan K-10). Cada error se dice bajo su
 * campo, sin vaciarlo.
 */

import { $, anunciar, el } from "../dom.ts";
import { ApiError, crearCuenta, entrarConClave, get, requestLoginLink, type SesionNueva } from "../api.ts";
import { errorDeClaveNueva, errorDeCorreo } from "../credenciales.ts";

const SIN_DISPOSITIVO = { dispositivo: false } as const;
const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");

type Modo = "entrar" | "crear" | "enlace";
type Campo = "correo" | "clave";

/** Qué dice y qué pide cada modo. Pocas palabras: las ayudas solo donde hacen falta (AC-29). */
const MODOS: Record<Modo, { titulo: string; correo: string; clave: string; boton: string; ocupado: string; autocompletar: string; pie: string; cambiar: string; otro: Modo }> = {
  entrar: {
    titulo: "Entra a tu cuenta", correo: "", clave: "",
    boton: "Entrar", ocupado: "Entrando…", autocompletar: "current-password",
    pie: "¿No tienes cuenta?", cambiar: "Crear cuenta", otro: "crear",
  },
  crear: {
    titulo: "Crea tu cuenta", correo: "", clave: "Mínimo 10 caracteres.",
    boton: "Crear cuenta", ocupado: "Creando tu cuenta…", autocompletar: "new-password",
    pie: "¿Ya tienes cuenta?", cambiar: "Entrar", otro: "entrar",
  },
  enlace: {
    titulo: "Entra con un enlace",
    correo: "Te mandamos un enlace para entrar. Si tenías contraseña, deja de valer.",
    clave: "", boton: "Enviarme el enlace", ocupado: "Enviando el enlace…", autocompletar: "off",
    pie: "¿Tienes contraseña?", cambiar: "Entrar", otro: "entrar",
  },
};

/** Mensaje y campo de cada error del servidor. */
const ERRORES: Record<string, [Campo, string]> = {
  bad_email: ["correo", "Ese correo no parece válido. Revísalo y vuelve a enviarlo."],
  mail_failed: ["correo", "No pudimos enviar el correo. Tu dirección sigue escrita: inténtalo otra vez en un momento."],
  too_many_links: ["correo", "Has pedido demasiados enlaces seguidos. Espera unos minutos y vuelve a intentarlo."],
  accounts_off: ["correo", "La entrada no está disponible ahora. Vuelve más tarde."],
  network: ["correo", "Sin conexión: para entrar necesitas internet. Tu correo sigue escrito."],
  email_taken: ["correo", "Ya hay una cuenta con ese correo. Pulsa «Entrar» si tienes contraseña, o «Entrar sin contraseña»."],
  invalid_credentials: ["clave", "Correo o contraseña incorrectos. Si nunca pusiste contraseña, pulsa «Entrar sin contraseña»."],
  too_many_attempts: ["clave", "Demasiados intentos seguidos. Espera unos minutos o pulsa «Entrar sin contraseña»."],
  account_blocked: ["clave", "Esta cuenta está bloqueada. Escríbenos si crees que es un error."],
};

/** El buzón lo dice el servidor: solo se enlaza si es http(s). */
function buzonSeguro(url: string | null | undefined): string {
  const DEFECTO = "http://localhost:8025";
  try { return url && /^https?:$/.test(new URL(url).protocol) ? url : DEFECTO; } catch { return DEFECTO; }
}

export function montarEntrada(): void {
  const form = $<HTMLFormElement>("#entrada")!;
  const campo = $<HTMLInputElement>("#lmail")!;
  const clave = $<HTMLInputElement>("#lclave")!;
  const verClave = $<HTMLButtonElement>("#verClave")!;
  const bloqueClave = $("#bloqueClave")!;
  const boton = $<HTMLButtonElement>("#lgo")!;
  const enviado = $("#enviado")!;
  const apagada = $("#avisoApagada")!;
  const titulo = $<HTMLElement>("#t-land")!;
  const aEnlace = $<HTMLButtonElement>("#aEnlace")!;
  const cambiar = $<HTMLButtonElement>("#cambiarModo")!;
  let modo: Modo = "entrar";
  let ultimo = "";

  const CAMPOS: Record<Campo, { input: HTMLInputElement; error: HTMLElement; texto: HTMLElement; ayuda: string }> = {
    correo: { input: campo, error: $("#lmailErr")!, texto: $("#lmailErrTx")!, ayuda: "lmailHint" },
    clave: { input: clave, error: $("#lclaveErr")!, texto: $("#lclaveErrTx")!, ayuda: "lclaveHint" },
  };

  function mostrarError(c: Campo, msg: string): void {
    const { input, error, texto, ayuda } = CAMPOS[c];
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", `${error.id} ${ayuda}`);
    texto.textContent = msg;
    error.hidden = false;
    input.focus();
  }

  function limpiarError(c: Campo): void {
    const { input, error, ayuda } = CAMPOS[c];
    input.removeAttribute("aria-invalid");
    input.setAttribute("aria-describedby", ayuda);
    error.hidden = true;
  }

  function ayuda(id: string, texto: string): void {
    const n = $(id)!;
    n.textContent = texto;
    n.hidden = !texto;
  }

  function ponerModo(nuevo: Modo): void {
    modo = nuevo;
    const m = MODOS[modo];
    titulo.textContent = m.titulo;
    ayuda("#lmailHint", m.correo);
    ayuda("#lclaveHint", m.clave);
    boton.textContent = m.boton;
    $("#pieTx")!.textContent = m.pie;
    cambiar.textContent = m.cambiar;
    bloqueClave.hidden = modo === "enlace";
    clave.autocomplete = m.autocompletar as AutoFill;
    clave.type = "password";
    verClave.setAttribute("aria-label", "Mostrar contraseña");
    verClave.setAttribute("aria-pressed", "false");
    limpiarError("correo");
    limpiarError("clave");
  }

  function apagar(): void {
    apagada.hidden = false;
    [campo, clave, boton, verClave, aEnlace, cambiar].forEach(n => { n.disabled = true; });
  }

  function ocupado(b: HTMLButtonElement, texto: string | null): void {
    if (texto) {
      b.dataset.texto = b.textContent ?? "";
      b.textContent = texto;
      b.setAttribute("aria-busy", "true");
      b.disabled = true;
    } else {
      b.textContent = b.dataset.texto ?? b.textContent;
      b.removeAttribute("aria-busy");
      b.disabled = false;
    }
  }

  function fallo(e: unknown): void {
    const code = e instanceof ApiError ? e.code : "network";
    if (code === "accounts_off" || code === "api_unreachable") apagar();
    const conocido = ERRORES[code];
    if (conocido) { mostrarError(conocido[0], conocido[1]); return; }
    if (code === "bad_password") { mostrarError("clave", (e as ApiError).message); return; }
    mostrarError("correo", e instanceof ApiError && e.message ? e.message : ERRORES.network[1]);
  }

  /** `alFallar` se ejecuta antes de pintar el error (p. ej. volver a enseñar el formulario para que el foco caiga). */
  async function pedir(correo: string, b: HTMLButtonElement, cargando: string, alFallar = () => {}): Promise<boolean> {
    ocupado(b, cargando);
    try {
      const r = await requestLoginLink(correo, SIN_DISPOSITIVO);
      ultimo = correo;
      $("#enviadoTx")!.replaceChildren("Hemos enviado un enlace a ", el("b", {}, correo),
        ". Ábrelo en este dispositivo: caduca en " + (r?.minutes ?? 15) + " minutos y solo sirve una vez.");
      const buzon = $("#buzon")!;
      if (r?.delivery === "mailbox") {
        // Instalación de desarrollo: el correo se queda en el buzón local, no sale a internet.
        buzon.replaceChildren("Esta instalación usa un buzón local: el correo no sale a internet. ",
          el("a", { href: buzonSeguro(r.mailboxUrl), target: "_blank", rel: "noopener" }, "Abrir el buzón"));
        buzon.hidden = false;
      } else buzon.hidden = true;
      return true;
    } catch (e) {
      alFallar();
      fallo(e);
      return false;
    } finally {
      ocupado(b, null);
    }
  }

  /** Entrar o crear cuenta; con sesión, a la app por el camino del enlace mágico. */
  async function conClave(correo: string): Promise<void> {
    ocupado(boton, MODOS[modo].ocupado);
    let sesion: SesionNueva;
    try {
      sesion = modo === "crear" ? await crearCuenta(correo, clave.value) : await entrarConClave(correo, clave.value);
    } catch (e) {
      ocupado(boton, null);
      fallo(e);
      return;
    }
    anunciar(modo === "crear" ? "Cuenta creada. Abriendo la app…" : "Sesión iniciada. Abriendo la app…");
    // replace: /entrar/ sale del historial («atrás» no vuelve a «Entrando…») y el token con él.
    location.replace(BASE + "#auth=" + encodeURIComponent(sesion.token));
  }

  /** Cambio de modo pedido por el estudiante: funde el formulario y lleva el foco al título nuevo. */
  function irAModo(nuevo: Modo): void {
    ponerModo(nuevo);
    $("#avisoCaducado")!.hidden = true;
    $("#avisoError")!.hidden = true;
    form.classList.remove("l-cambia");
    void form.offsetWidth; // reinicia la animación de cambio
    form.classList.add("l-cambia");
    titulo.focus();
  }

  // Vuelta con «atrás» desde la caché del navegador: el botón no se queda en «Entrando…».
  addEventListener("pageshow", e => { if (e.persisted && boton.getAttribute("aria-busy")) ocupado(boton, null); });

  aEnlace.addEventListener("click", () => irAModo("enlace"));
  cambiar.addEventListener("click", () => irAModo(MODOS[modo].otro));
  campo.addEventListener("input", () => limpiarError("correo"));
  clave.addEventListener("input", () => limpiarError("clave"));

  verClave.addEventListener("click", () => {
    const ver = clave.type === "password";
    clave.type = ver ? "text" : "password";
    verClave.setAttribute("aria-label", ver ? "Ocultar contraseña" : "Mostrar contraseña");
    verClave.setAttribute("aria-pressed", String(ver));
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (boton.disabled) return;
    const correo = campo.value.trim();
    const errCorreo = errorDeCorreo(correo);
    if (errCorreo) { mostrarError("correo", errCorreo === "Escribe tu correo." && modo === "enlace" ? "Escribe tu correo para recibir el enlace." : errCorreo); return; }
    limpiarError("correo");

    if (modo === "enlace") {
      if (await pedir(correo, boton, MODOS.enlace.ocupado)) {
        form.hidden = true;
        $("#avisoCaducado")!.hidden = true;
        $("#avisoError")!.hidden = true;
        enviado.hidden = false;
        enviado.focus();
      }
      return;
    }

    const errClave = modo === "crear" ? errorDeClaveNueva(clave.value) : clave.value ? null : "Escribe tu contraseña.";
    if (errClave) { mostrarError("clave", errClave); return; }
    limpiarError("clave");
    await conClave(correo);
  });

  $<HTMLButtonElement>("#reenviar")!.addEventListener("click", async e => {
    const b = e.currentTarget as HTMLButtonElement;
    const volverAlFormulario = () => { enviado.hidden = true; form.hidden = false; };
    if (await pedir(ultimo, b, "Reenviando…", volverAlFormulario)) anunciar("Te hemos enviado otro enlace a " + ultimo + ".");
  });

  $("#otroCorreo")!.addEventListener("click", () => {
    enviado.hidden = true;
    form.hidden = false;
    campo.focus();
    campo.select();
  });

  // `?modo=crear` / `?modo=enlace` abren en ese modo (desde «Crear cuenta» o «Empieza gratis» de la landing).
  const pedido = new URLSearchParams(location.search).get("modo");
  ponerModo(pedido === "crear" || pedido === "enlace" ? pedido : "entrar");

  // Vuelta desde un enlace que no sirvió (el guardián de la app trae aquí).
  const acceso = location.hash.match(/^#acceso=(caducado|error)$/)?.[1];
  if (acceso) {
    const aviso = $(acceso === "caducado" ? "#avisoCaducado" : "#avisoError")!;
    aviso.hidden = false;
    // Un role=alert presente al cargar no siempre se anuncia: el foco lo lee.
    aviso.focus();
  }

  // ¿Se puede entrar? Sin cuentas en el servidor, o sin API detrás, no se pide un correo que no llegará.
  get("/api/auth/session", SIN_DISPOSITIVO).then(s => {
    if (s?.accounts === false) apagar();
  }).catch(e => {
    if (e instanceof ApiError && (e.code === "api_unreachable" || [404, 405, 501].includes(e.status))) apagar();
    else if (e instanceof ApiError && e.code === "network") $("#avisoRed")!.hidden = false;
  });
}
