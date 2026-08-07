// ============================================================
// Service worker de FlowDesk — deliberadamente mínimo.
//
// Hace dos cosas y nada más:
//  1. Que la app sea instalable (Chrome/Edge/Android exigen un
//     service worker con manejador de fetch).
//  2. Que al abrirla sin conexión cargue el armazón (la portada
//     cacheada) en lugar del dinosaurio del navegador.
//
// La estrategia es red-primero: con conexión, todo llega fresco
// del servidor; la caché solo actúa como red de seguridad.
// Si cambias la estrategia, sube la versión de CACHE_NAME para
// invalidar la caché anterior.
// ============================================================

const CACHE_NAME = "flowdesk-shell-v1";
const SHELL_URL = "/";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(SHELL_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  // Borra cachés de versiones anteriores.
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  // Solo interceptamos navegaciones (abrir/recargar una página).
  // El resto de peticiones (JS, CSS, API) va directa a la red.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Refresca el armazón cacheado cuando la portada carga bien.
          if (new URL(request.url).pathname === SHELL_URL && response.ok) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(SHELL_URL, copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(SHELL_URL);
          return cached ?? Response.error();
        }),
    );
  }
});
