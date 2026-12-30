// Bildirimde görünecek ad ve açılacak link bu telefonda durur; public/sw.js aynı kaydı okur. Sunucu ikisini de bilmez.
export type Bell = { id: string; name: string; path: string; lang: string };
async function put(f: (s: IDBObjectStore) => void) {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("gren-bell", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("r", { keyPath: "id" });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  try { await new Promise<void>((ok, no) => { const t = db.transaction("r", "readwrite"); f(t.objectStore("r")); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); }
}
export const forgetBell = (id: string) => put((s) => { s.delete(id); }).catch(() => {});

/** Bu tarayıcı bildirim alabiliyor mu? iPhone'da yalnızca ana ekrandan açılan sitede vardır. */
export const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
/** İzin ister ve telefonun bildirim adresini döndürür. İzin verilmezse null. Dokunuşun içinden çağrılmalı. */
export async function subscribe(key: string, b: Bell) {
  if ((await Notification.requestPermission()) !== "granted") return null;
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready, raw = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  let sub = await reg.pushManager.getSubscription();
  const same = sub?.options.applicationServerKey && String(new Uint8Array(sub.options.applicationServerKey)) === String(raw);
  if (sub && !same) { await sub.unsubscribe(); sub = null; }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
  const j = sub.toJSON();
  await put((s) => { s.put(b); });
  return { endpoint: sub.endpoint, p256dh: j.keys!.p256dh.replace(/=+$/, ""), auth: j.keys!.auth.replace(/=+$/, "") };
}
