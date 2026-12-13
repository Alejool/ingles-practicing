/** Menú de la cuenta (rediseno-limpio AC-N12, AC-N14): inicial, quién eres y sus entradas. */

import * as api from "./api";
import { $, $$, icono } from "./dom";
import { montarMenu } from "./menu";
import { go } from "./nav";
import { S } from "./state";
import { metaDe } from "./track";
import { cerrarSesion } from "./views/account";
import { nombrePerfil, setPerfilListener } from "./views/perfil";
import { abrirSelector } from "./views/selector";

function pintar(): void {
  const correo = api.session().user?.email ?? "";
  const nombre = correo ? nombrePerfil() : "";
  const inicial = Array.from(nombre || correo)[0]?.toUpperCase();
  const avatar = $("#cuentaMenu .avatar")!;
  avatar.replaceChildren(inicial ?? icono("account"));
  avatar.setAttribute("aria-label", correo ? "Menú de la cuenta, " + correo : "Menú de la cuenta");

  const yo = $("#menuCuenta .menu-yo")!;
  yo.hidden = !correo;
  yo.querySelector("strong")!.textContent = nombre;
  yo.querySelector("span")!.textContent = correo;
  $$<HTMLElement>("#menuCuenta [data-sesion]").forEach(n => { n.hidden = !correo; });
  $("#menuCuenta .menu-dato")!.textContent = metaDe(S.track).name;
  $('#menuCuenta [data-ir="cuenta"] span')!.textContent = api.cuentasActivas() ? "Cuenta" : "Tu cupo";
}

export function montarMenuCuenta(): void {
  montarMenu($("#cuentaMenu")!, {
    alAbrir: pintar,
    elegir: b => {
      if (b.dataset.ir) go(b.dataset.ir, { foco: true });
      else if (b.dataset.accion === "ruta") abrirSelector();
      else void cerrarSesion();
    },
  });
  setPerfilListener(pintar);
  api.onSession(pintar);
}
