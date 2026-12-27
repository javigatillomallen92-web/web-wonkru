const PREFIJO = "wonkru-crm-carcasa-";
const CACHE = PREFIJO + "v1";
const HTML = "/panel/index.html";
const CARCASA = [
  HTML,
  "/panel/manifest.webmanifest",
  "/panel/iconos/icono-192.png",
  "/panel/iconos/icono-512.png",
  "/panel/iconos/icono-maskable-512.png",
  "/panel/iconos/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CARCASA.map((ruta) => new Request(ruta, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const esHtml = url.pathname === "/panel/" || url.pathname === HTML;
  if (!esHtml && (url.search || !CARCASA.includes(url.pathname))) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (!esHtml) return (await cache.match(url.pathname)) || fetch(request);
    try {
      const respuesta = await fetch(request, { cache: "no-cache" });
      if (respuesta.ok && !url.search && !respuesta.redirected) await cache.put(HTML, respuesta.clone()).catch(() => {});
      if (respuesta.status < 500) return respuesta;
      return (await cache.match(HTML)) || respuesta;
    } catch (error) {
      const copia = await cache.match(HTML);
      if (copia) return copia;
      throw error;
    }
  })());
});

self.addEventListener("push", (e) => {
  let aviso = {};
  try { aviso = e.data?.json() ?? {}; } catch {}
  e.waitUntil(self.registration.showNotification(aviso.title || "Wonkru CRM", {
    icon: "/panel/iconos/icono-192.png",
    body: aviso.body || "Tienes un mensaje nuevo.",
    tag: aviso.tag || "wonkru-crm",
    renotify: true,
    data: aviso.vista || "chats",
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = new URL("/panel/" + (["seguimiento", "chats"].includes(e.notification.data) ? "#" + e.notification.data : "#inicio"), self.location.origin);
    const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const panel = ventanas.find((cliente) => new URL(cliente.url).pathname.startsWith("/panel/"));
    if (panel) {
      await panel.navigate(url.href);
      await panel.focus();
    } else {
      await self.clients.openWindow(url.href);
    }
  })());
});
