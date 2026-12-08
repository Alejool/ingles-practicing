/**
 * Entrar desde la landing (landing-y-acceso AC-8, AC-10, AC-11; cuenta-y-perfil AC-10, AC-11).
 *
 * Tres modos en el mismo formulario:
 * - Entrar: correo + contraseña → sesión.
 * - Crear cuenta: correo + contraseña nueva → cuenta y sesión en el acto.
 * - Enlace por correo: el enlace mágico de siempre.
 * Con sesión se va a la app por el mismo camino que el enlace (`/#auth=<token>`,
 * plan C-8). Las peticiones van sin identificador de dispositivo: entrar en la
 * landing no escribe nada en el navegador (plan K-10). Cada error se dice bajo su
 * campo, sin vaciarlo.
 */

import { $, $$, anunciar, el } from "../dom.ts";
import { ApiError, crearCuenta, entrarConClave, get, requestLoginLink, type SesionNueva } from "../api.ts";
import { errorDeClaveNueva, errorDeCorreo } from "../credenciales.ts";

const SIN_DISPOSITIVO = { dispositivo: false } as const;
const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");

type Modo = "entrar" | "crear" | "enlace";
type Campo = "correo" | "clave";

/** Qué dice y qué pide cada modo: el estudiante sabe para qué es cada campo. */
const MODOS: Record<Modo, { explica: string; correo: string; clave: string; boton: string; ocupado: string; autocompletar: string }> = {
  entrar: {
    explica: "Entra con el correo y la contraseña de tu cuenta.",
    correo: "El correo con el que creaste tu cuenta.",
    clave: "La que elegiste al crear la cuenta. ¿No tienes o no la recuerdas? Elige «Enlace por correo».",
    boton: "Entrar",
    ocupado: "Entrando…",
    autocompletar: "current-password",
  },
  crear: {
    explica: "Tu cuenta guarda tu progreso y te da el plan entero. Después te preguntaremos tu objetivo y tu ritmo para ordenar el plan.",
    correo: "Será tu usuario para entrar. No lo usamos para publicidad.",
    clave: "Mínimo 10 caracteres. Una frase que recuerdes, como «tres cafés antes del examen», es más segura que una palabra rara.",
    boton: "Crear mi cuenta",
    ocupado: "Creando tu cuenta…",
    autocompletar: "new-password",
  },
  enlace: {
    explica: "Sin contraseña: te mandamos un enlace y entras al abrirlo. Vale igual si es tu primera vez. Si creaste la cuenta con contraseña, al entrar con el enlace esa contraseña deja de valer por seguridad y seguirás entrando con enlaces.",
    correo: "Te mandamos un enlace para entrar. Sin contraseña; vale igual si es tu primera vez.",
    clave: "",
    boton: "Enviarme el enlace",
    ocupado: "Enviando el enlace…",
    autocompletar: "off",
  },
};

/** Mensaje y campo de cada error del servidor. */
const ERRORES: Record<string, [Campo, string]> = {
  bad_email: ["correo", "Ese correo no parece válido. Revísalo y vuelve a enviarlo."],
  mail_failed: ["correo", "No pudimos enviar el correo. Tu dirección sigue escrita: inténtalo otra vez en un momento."],
  too_many_links: ["correo", "Has pedido demasiados enlaces seguidos. Espera unos minutos y vuelve a intentarlo."],
  accounts_off: ["correo", "La entrada no está disponible ahora. Las actividades de prueba siguen funcionando."],
  network: ["correo", "Sin conexión: para entrar necesitas internet. Tu correo sigue escrito."],
  email_taken: ["correo", "Ya hay una cuenta con ese correo. Elige «Entrar» si tienes contraseña, o «Enlace por correo»."],
  invalid_credentials: ["clave", "Correo o contraseña incorrectos. Si nunca pusiste contraseña, elige «Enlace por correo»."],
  too_many_attempts: ["clave", "Demasiados intentos seguidos. Espera unos minutos o entra con «Enlace por correo»."],
  account_blocked: ["clave", "Esta cuenta está bloqueada. Escríbenos si crees que es un error."],
};

export function montarEntrada(): { irAlCorreo: () => void } {
  const form = $<HTMLFormElement>("#entrada")!;
  const campo = $<HTMLInputElement>("#lmail")!;
  const clave = $<HTMLInputElement>("#lclave")!;
  const verClave = $<HTMLButtonElement>("#verClave")!;
  const bloqueClave = $("#bloqueClave")!;
  const boton = $<HTMLButtonElement>("#lgo")!;
  const enviado = $("#enviado")!;
  const apagada = $("#avisoApagada")!;
  const radios = $$<HTMLInputElement>('#modoEntrada input[name="modoEntrada"]');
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

  function ponerModo(nuevo: Modo): void {
    modo = nuevo;
    const m = MODOS[modo];
    $("#modoTx")!.textContent = m.explica;
    $("#lmailHint")!.textContent = m.correo;
    $("#lclaveHint")!.textContent = m.clave;
    boton.textContent = m.boton;
    bloqueClave.hidden = modo === "enlace";
    clave.autocomplete = m.autocompletar as AutoFill;
    limpiarError("correo");
    limpiarError("clave");
  }

  function apagar(): void {
    apagada.hidden = false;
    [campo, clave, boton, verClave, ...radios].forEach(n => { n.disabled = true; });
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
          el("a", { href: r.mailboxUrl || "http://localhost:8025", target: "_blank", rel: "noopener" }, "Abrir el buzón"));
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
    location.assign(BASE + "#auth=" + encodeURIComponent(sesion.token));
  }

  radios.forEach(r => r.addEventListener("change", () => { if (r.checked) ponerModo(r.value as Modo); }));
  campo.addEventListener("input", () => limpiarError("correo"));
  clave.addEventListener("input", () => limpiarError("clave"));

  verClave.addEventListener("click", () => {
    const ver = clave.type === "password";
    clave.type = ver ? "text" : "password";
    verClave.textContent = ver ? "Ocultar" : "Mostrar";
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

  // El navegador puede restaurar el modo marcado al recargar: manda lo que se ve.
  ponerModo((radios.find(r => r.checked)?.value as Modo) || "entrar");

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

  function irAlCorreo(): void {
    if (campo.disabled) { apagada.focus(); return; }
    if (form.hidden) { enviado.hidden = true; form.hidden = false; }
    $("#t-land")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    campo.focus({ preventScroll: true });
  }

  return { irAlCorreo };
}
