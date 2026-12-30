import { accessOf, b64, randomId, unb64 } from "./crypto";
import { deviceId, newGuest } from "./device";
import * as local from "./local";
import { KEEP_DAYS } from "./time";
// Rulo sunucuda durur. Çekilen kare önce telefondaki kuyruğa yazılır, sonra gönderilir: internet kesilse de kaybolmaz.
// Dikkat: buradan çıkan her alan "sunucunun görebileceği" alandır. İsim, not ve fotoğraf hep şifreli gider.
export type Roll = {
  id: string;
  meta: ArrayBuffer; // şifreli {name, host, color, missions}
  poses: number;
  openAt: number;
  createdAt: number;
  peek?: "none" | "own" | "all";
};
export type Shot = {
  id: string;
  rollId: string;
  guest: string; // o ruloya özel rastgele kimlik, isim değil
  at: number;
  info: ArrayBuffer; // şifreli {by, look, mission, tint}
  note?: ArrayBuffer; // şifreli; rulo açılmadan başkasına verilmez
  image?: ArrayBuffer; // şifreli JPEG; sunucudakiler gerektiğinde indirilir
  pending?: boolean;
};
export type Guest = { guest: string; name: ArrayBuffer };
export type Snap = { shots: Shot[]; guests: Guest[]; off?: boolean };
type Queued = Shot & { kill?: boolean };

export class Offline extends Error {}
/** Çok fazla yanlış şifre: bir süre beklemek gerekir. */
export class Wait extends Offline {}
export class Refused extends Error { constructor(public status: number, public why: string) { super(why); } }
export const SYNC = "gren:sync";
const tell = (refused?: string) => window.dispatchEvent(new CustomEvent(SYNC, { detail: refused }));

// Telefonun saati yanlış olsa da rulo herkeste aynı anda açılır.
let skew: number | null = null;
export const serverNow = () => Date.now() + (skew ?? 0);
function clock(now: number) { const d = now - Date.now(); if (skew === null || d < skew || d > skew + 1000) skew = d; }

const access = new Map<string, string>(), old = new Set<string>();
const buf = (s: string) => unb64(s).buffer;
const txt = (b: ArrayBuffer) => b64(new Uint8Array(b));

async function api(id: string, path = "", init: RequestInit = {}, wait = 15_000) {
  const h: Record<string, string> = { "x-access": access.get(id) ?? "" };
  const guest = deviceId(id), secret = localStorage.getItem(`gren:secret:${id}`), host = localStorage.getItem(`gren:host:${id}`);
  if (guest && secret) { h["x-guest"] = guest; h["x-secret"] = secret; }
  if (host) h["x-host"] = host;
  let res: Response;
  try { res = await fetch(`/api/rolls/${id}${path}`, { ...init, headers: h, signal: AbortSignal.timeout(wait) }); } catch { throw new Offline(); }
  if (res.status === 429) throw new Wait();
  if (res.status >= 500) throw new Offline();
  if (!res.ok) throw new Refused(res.status, (await res.json().catch(() => ({}))).error ?? "");
  return res;
}

// --- gönderim kuyruğu ---
let qdb: Promise<IDBDatabase> | undefined;
const openQ = () => (qdb ??= new Promise((ok, no) => {
  const r = indexedDB.open("gren-queue", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("q", { keyPath: "id" });
  r.onsuccess = () => ok(r.result); r.onerror = () => { qdb = undefined; no(r.error); };
}));
async function q<R>(mode: IDBTransactionMode, f: (s: IDBObjectStore, out: (v: R) => void) => void) {
  const t = (await openQ()).transaction("q", mode);
  return new Promise<R>((ok, no) => {
    let v: R; f(t.objectStore("q"), (x) => (v = x));
    t.oncomplete = () => ok(v); t.onerror = t.onabort = () => no(t.error);
  });
}
const queued = async (rollId: string) =>
  (await q<Queued[]>("readonly", (s, out) => { const r = s.getAll(); r.onsuccess = () => out(r.result); })).filter((x) => x.rollId === rollId).sort((a, b) => a.at - b.at);
const enqueue = (x: Queued) => q<void>("readwrite", (s) => { s.put(x); });
const dequeue = (id: string) => q<void>("readwrite", (s) => { s.delete(id); });

const busy = new Map<string, Promise<void>>(), again = new Set<string>();
/** Bekleyen silme ve çekimleri sırayla yollar. Aynı anda tek sefer çalışır; o sırada gelen iş için bir tur daha döner. */
export function flush(id: string): Promise<void> {
  if (old.has(id)) return Promise.resolve();
  const now = busy.get(id);
  if (now) { again.add(id); return now; }
  const p = send(id).catch((e) => { if (!(e instanceof Offline)) throw e; again.delete(id); }).finally(() => { busy.delete(id); if (again.delete(id)) void flush(id); });
  busy.set(id, p);
  return p;
}
async function send(id: string) {
  const list = await queued(id);
  // Silmeler önce gider ki geri kazanılan poz hakkı sunucuda da açılsın.
  for (const x of [...list.filter((y) => y.kill), ...list.filter((y) => !y.kill)]) {
    let why: string | undefined;
    try {
      if (x.kill) await api(id, `/shots/${x.id}`, { method: "DELETE" });
      else {
        const f = new FormData();
        f.set("at", String(x.at)); f.set("info", txt(x.info)); if (x.note) f.set("note", txt(x.note)); f.set("image", new Blob([x.image!]));
        await api(id, `/shots/${x.id}`, { method: "PUT", body: f }, 90_000);
        // Gönderirken not eklenmiş ya da kare silinmiş olabilir; o halde kayıt kuyrukta kalır.
        const late = (await queued(id)).find((y) => y.id === x.id);
        if (late?.kill) { again.add(id); tell(); continue; }
        if (late?.note && !x.note) await api(id, `/shots/${x.id}`, { method: "PATCH", body: JSON.stringify({ note: txt(late.note) }) });
      }
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      if (!x.kill) why = e.why || "refused";
    }
    await dequeue(x.id);
    tell(why);
  }
}

// --- rulo ---
const snaps = new Map<string, { rev: string; roll: Roll; shots: Shot[]; guests: Guest[]; view?: Snap; sig?: string }>();
type Wire = { same?: true; now: number; rev: string; roll: Omit<Roll, "meta"> & { meta: string }; guests: { guest: string; name: string }[]; shots: { id: string; guest: string; at: number; info: string; note?: string }[] };

let chain: Promise<unknown> = Promise.resolve();
/** Son durumu getirir. Değişen bir şey yoksa aynı nesneyi döndürür, ekran boşuna yenilenmez. */
export function pull(id: string): Promise<Snap> {
  const p = chain.catch(() => {}).then(() => pull1(id));
  chain = p;
  return p;
}
async function pull1(id: string): Promise<Snap> {
  if (old.has(id)) return { shots: await local.listShots(id), guests: [] };
  const mine = await queued(id); // sunucudan önce okunur: o arada giden kare iki yerde de görünmez olmasın
  let s = snaps.get(id);
  // Bağlantı yoksa bilinen son durum bekleyen karelerle birlikte gösterilir; poz sayacı internetsizken de doğru kalır.
  const w: Wire | null = await api(id, s ? `?rev=${s.rev}` : "").then((r) => r.json()).catch((e) => { if (s && !(e instanceof Refused)) return null; throw e instanceof Refused || e instanceof Offline ? e : new Offline(); });
  if (w) clock(w.now);
  if (w && !w.same) {
    s = { rev: w.rev, roll: { ...w.roll, meta: buf(w.roll.meta) }, guests: w.guests.map((g) => ({ guest: g.guest, name: buf(g.name) })), shots: w.shots.map((x) => ({ ...x, rollId: id, info: buf(x.info), note: x.note ? buf(x.note) : undefined })) };
    snaps.set(id, s);
  }
  const sig = `${s!.rev}|${w ? "" : "off"}|${mine.map((x) => x.id + (x.kill ? "-" : x.note ? "+" : "")).join()}`;
  if (s!.view && s!.sig === sig) return s!.view;
  const ids = new Set(s!.shots.map((x) => x.id)), gone = new Set(mine.filter((x) => x.kill).map((x) => x.id));
  const shots = [...s!.shots, ...mine.filter((x) => !ids.has(x.id)).map((x) => ({ ...x, pending: true }))].filter((x) => !gone.has(x.id)).sort((a, b) => a.at - b.at);
  s!.sig = sig;
  return (s!.view = { shots, guests: s!.guests, off: !w });
}
/** Sunucudaki rulonun silineceği an. Yalnızca bu telefonda duran eski rulolar silinmez. */
export const endsAt = (r: Roll) => (old.has(r.id) ? undefined : r.openAt + KEEP_DAYS * 864e5);
/** Bulunamazsa undefined, bağlantı yoksa Offline. */
export async function getRoll(id: string, key: string): Promise<Roll | undefined> {
  const mine = await local.getRoll(id).catch(() => undefined);
  if (mine) {
    old.add(id);
    if (!deviceId(id)) localStorage.setItem(`gren:guest:${id}`, localStorage.getItem("gren:guest") ?? randomId());
    return mine;
  }
  access.set(id, await accessOf(key));
  newGuest(id);
  try { await pull(id); return snaps.get(id)!.roll; }
  catch (e) { if (e instanceof Refused) return undefined; throw e; }
}
/** Ruloyu açar; dönen değer yalnızca ev sahibinin telefonunda duran silme yetkisidir. */
export async function putRoll(r: Omit<Roll, "createdAt">, key: string) {
  const host = randomId(24);
  let res: Response;
  try {
    res = await fetch("/api/rolls", { method: "POST", signal: AbortSignal.timeout(15_000), body: JSON.stringify({ id: r.id, access: await accessOf(key), host, meta: txt(r.meta), poses: r.poses, openAt: r.openAt, peek: r.peek ?? "none" }) });
  } catch { throw new Offline(); }
  if (!res.ok) throw new Refused(res.status, "create");
  return host;
}
export async function joinRoll(id: string, name: ArrayBuffer) {
  if (!old.has(id)) await api(id, "", { method: "PUT", body: JSON.stringify({ name: txt(name) }) });
}
/** Açılış bildirimi için adres bırakır; null verilirse kaldırır. */
export async function setPush(id: string, sub: { endpoint: string; p256dh: string; auth: string } | null) {
  await api(id, "/push", sub ? { method: "PUT", body: JSON.stringify(sub) } : { method: "DELETE" });
}
export async function deleteRoll(id: string) {
  if (old.has(id)) return void (await local.deleteRoll(id));
  await api(id, "", { method: "DELETE" });
  for (const x of await queued(id)) await dequeue(x.id);
}

// --- kareler ---
export async function putShot(s: Shot) {
  if (old.has(s.rollId)) return void (await local.putShot(s));
  await enqueue(s);
  void flush(s.rollId);
}
export async function putNote(rollId: string, id: string, note: ArrayBuffer) {
  if (old.has(rollId)) return void (await local.putNote(id, note));
  const waiting = await q<boolean>("readwrite", (s, out) => {
    const r = s.get(id);
    out(false);
    r.onsuccess = () => { if (r.result && !r.result.kill) { s.put({ ...r.result, note }); out(true); } };
  });
  if (!waiting) await api(rollId, `/shots/${id}`, { method: "PATCH", body: JSON.stringify({ note: txt(note) }) });
}
/** Silme isteği de kuyruğa girer: internetsizken silinen kare sonradan ortaya çıkmaz. */
export async function deleteShot(rollId: string, id: string) {
  if (old.has(rollId)) return void (await local.deleteShot(id));
  await enqueue({ id, rollId, guest: "", at: 0, info: new ArrayBuffer(0), kill: true });
  void flush(rollId);
}
export async function getImage(s: Shot) {
  return s.image ?? (await (await api(s.rollId, `/shots/${s.id}`, {}, 60_000)).arrayBuffer());
}
