/**
 * Botón con menú (patrón menu button de APG), compartido por el tema y la
 * cuenta: flechas con vuelta, Inicio/Fin, Escape, Tab y clic fuera. No importa
 * nada: la landing también lo usa (tests/landing-aislada.test.mts).
 */
export function montarMenu(caja: HTMLElement, o: {
  /** Se llama con el menú ya cerrado y el foco en el botón. */
  elegir: (b: HTMLButtonElement) => void;
  alAbrir?: () => void;
}): void {
  const boton = caja.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!;
  const menu = caja.querySelector<HTMLElement>('[role="menu"]')!;
  /** Solo las opciones a la vista: algunas son de móvil o de sesión iniciada. */
  const items = () => Array.from(menu.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]'))
    .filter(b => b.getClientRects().length > 0);
  const fuera = (e: Event) => { if (!caja.contains(e.target as Node)) cerrar(false); };

  function cerrar(devolverFoco: boolean): void {
    if (menu.hidden) return;
    menu.hidden = true;
    boton.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", fuera, true);
    if (devolverFoco) boton.focus();
  }
  function abrir(): void {
    o.alAbrir?.();
    menu.hidden = false;
    boton.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", fuera, true);
    const bs = items();
    (bs.find(b => b.getAttribute("aria-checked") === "true") ?? bs[0])?.focus();
  }

  boton.addEventListener("click", () => (menu.hidden ? abrir() : cerrar(true)));
  boton.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); abrir(); }
  });
  menu.addEventListener("click", e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[role^="menuitem"]');
    if (!b) return;
    cerrar(true);
    o.elegir(b);
  });
  menu.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); cerrar(true); return; }
    if (e.key === "Tab") { cerrar(false); return; }
    const bs = items();
    const n = bs.length;
    const i = bs.indexOf(document.activeElement as HTMLButtonElement);
    const j = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    bs[j].focus();
  });
}
