// Yalnızca "rulo açıldı" bildirimi için. Sunucudan rulonun kimliği gelir; adı ve linki bu telefondaki kayıttan (lib/bell.ts) okunur.
const TEXT = {
  tr: { t: (n) => `${n} açıldı`, b: "Fotoğraflar hazır. Dokun ve gör.", none: "Rulon açıldı" },
  en: { t: (n) => `${n} is open`, b: "The photos are ready. Tap to see them.", none: "Your roll is open" },
};
const read = (id) => new Promise((ok) => {
  const r = indexedDB.open("gren-bell", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("r", { keyPath: "id" });
  r.onerror = () => ok(); r.onsuccess = () => { const g = r.result.transaction("r").objectStore("r").get(id); g.onsuccess = () => { ok(g.result); r.result.close(); }; g.onerror = () => ok(); };
});
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => e.waitUntil((async () => {
  let id = ""; try { id = String(e.data.json().id); } catch {}
  const x = id ? await read(id) : undefined, w = TEXT[x?.lang ?? (navigator.language.startsWith("tr") ? "tr" : "en")];
  await self.registration.showNotification(x ? w.t(x.name) : w.none, { body: w.b, icon: "/icon-192.png", tag: `gren-${id}`, data: { path: x?.path ?? "/rolls" } });
})()));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = new URL(e.notification.data.path, location.origin), all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const c = all.find((x) => new URL(x.url).pathname === url.pathname);
    return c ? c.focus() : self.clients.openWindow(url.href);
  })());
});
