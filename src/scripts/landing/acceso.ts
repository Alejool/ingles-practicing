/**
 * Entrada de la página de acceso (/entrar/, landing-y-acceso AC-30 a AC-32).
 *
 * Formulario de entrar / crear cuenta / enlace (entrada.ts). No importa nada que
 * lea o escriba el estado de la app (lo comprueba tests/landing-aislada.test.mts).
 */

import { $, anunciar } from "../dom.ts";
import { montarEntrada } from "./entrada.ts";
import { leerMarcador, puedeEntrar } from "../cuenta-local.ts";
import { montarTemaPublico } from "../tema.ts";

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");

function leer(clave: string): string | null {
  try { return localStorage.getItem(clave); } catch { return null; }
}

// Con sesión (token, o marcador de una cuenta que no salió) no hay nada que enseñar aquí:
// a la app (misma regla que el guardián de index.astro). Salvo el aviso de un enlace que
// no sirvió (`#acceso=`), que se enseña aunque haya sesión (AC-32).
function almacen(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}
const local = almacen();
const conSesion = puedeEntrar(leer("ruta-b1b2-session"), local ? leerMarcador(local) : null);
if (conSesion && !location.hash.startsWith("#acceso=")) location.replace(BASE);
else {
  montarTemaPublico(anunciar);
  montarEntrada();
  // Quien ya estudiaba aquí sin cuenta: su progreso sigue en este navegador (solo se lee la clave).
  if (leer("ruta-b1b2-v1")) $("#tuyo")!.hidden = false;
}

// También abre sin red una vez cargada (AC-7, AC-32).
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(BASE + "sw.js").catch(e => console.warn("[landing] sin service worker", e));
}
