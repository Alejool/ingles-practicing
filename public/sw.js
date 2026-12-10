/* Ruta B1 → B2 · service worker
 *
 * Las tres constantes de abajo las reescribe `scripts/precache.mts` después de
 * cada build, porque los bundles llevan un hash en el nombre y no se pueden
 * listar a mano. No las edites: se regeneran solas.
 *
 *   CACHE_VERSION  sale del contenido del build, así que cada despliegue
 *                  invalida lo viejo sin que nadie tenga que acordarse.
 *   SHELL_FILES    el esqueleto: html, css, JS de arranque, iconos, manifest.
 *                  Se descarga entero al instalar, y con eso la app abre sin red.
 *   CONTENT_FILES  el contenido de las rutas y las lecturas. NO se descarga al
 *                  instalar —quien estudia una ruta no necesita la otra—, pero
 *                  la app lo pide en segundo plano al arrancar y aquí se guarda.
 *                  También se puede pedir su descarga con un mensaje WARM.
 *
 * Estrategias:
 *   - navegación → red primero; sin red, la página cacheada que toca: la landing
 *     (bienvenida/index.html) para lo que cuelga de bienvenida/, index.html para el resto
 *   - mismo origen → cache-first, y lo nuevo se guarda al vuelo
 *   - la fuente (fonts/*.woff2) es del mismo origen y va en el esqueleto
 *   - cualquier POST (la API) → siempre a la red
 */
const CACHE_VERSION = "ruta-b1b2-dev";
const SHELL_FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/hito.svg",
  "./icons/hito-192.png",
  "./icons/hito-512.png",
  "./icons/hito-maskable-192.png",
  "./icons/hito-maskable-512.png",
  "./icons/hito-apple-touch.png"
];
const CONTENT_FILES = [];

const SHELL = CACHE_VERSION + "-shell";

/** Página cacheada para una navegación sin red: la landing (/bienvenida), el acceso (/entrar) y lo de dentro; la app para el resto. */
function paginaSinRed(pathname) {
  for (const pagina of ["bienvenida", "entrar"]) {
    const ruta = new URL("./" + pagina, self.location.href).pathname;
    if (pathname === ruta || pathname.startsWith(ruta + "/")) return "./" + pagina + "/index.html";
  }
  return "./index.html";
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL)
      // allSettled: que un icono que falte no tire abajo la instalación entera.
      .then(c => Promise.allSettled(SHELL_FILES.map(f => c.add(f))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== SHELL).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", event => {
  const tipo = event.data && event.data.type;
  if (tipo === "SKIP_WAITING") { self.skipWaiting(); return; }

  /* La app pide guardar el contenido que ya está usando, para el próximo vuelo. */
  if (tipo === "WARM") {
    event.waitUntil(
      caches.open(SHELL).then(async cache => {
        const faltan = [];
        for (const f of CONTENT_FILES) {
          if (!(await cache.match(f, { ignoreSearch: true }))) faltan.push(f);
        }
        await Promise.allSettled(faltan.map(f => cache.add(f)));
        const clientes = await self.clients.matchAll();
        clientes.forEach(c => c.postMessage({ type: "WARMED", n: faltan.length }));
      })
    );
  }
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // La API nunca se cachea: sesión, cuota y progreso cambian a cada momento.
  // Sin esto, una respuesta "no has iniciado sesión" se quedaría pegada.
  if (url.pathname.startsWith("/api/") || req.headers.has("authorization")) return;

  if (req.mode === "navigate") {
    const pagina = paginaSinRed(url.pathname);
    event.respondWith(
      fetch(req).catch(() => caches.match(pagina, { ignoreSearch: true, ignoreVary: true }))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      // ignoreVary: lo precacheado se pidió sin las cabeceras de la página (Origin en los módulos).
      caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(hit =>
        hit || fetch(req).then(res => {
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(SHELL).then(c => c.put(req, copy));
          }
          return res;
        })
      )
    );
  }
});
