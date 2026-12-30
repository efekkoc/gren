import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { store } from "./store";
// Sunucunun bildiği her şey buradan geçer. İsim, not ve fotoğraf hep şifreli gelir; anahtar hiç gelmez.
// Kuralların kendisi supabase/schema.sql içindedir; burası isteği denetler ve dosyayı taşır.
export type Peek = "none" | "own" | "all";
const hash = (s: string) => createHash("sha256").update(s).digest("base64url");

export class Fail extends Error { constructor(public status: number, message: string) { super(message); } }
export const ID = /^[\w-]{6,40}$/;
export const isB64 = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max && /^[\w-]+$/.test(v);

/** Hataları tek yerde yanıta çevirir; beklenmeyen hatanın ayrıntısı dışarı sızmaz. */
export const handle = <A extends unknown[]>(f: (...a: A) => Promise<Response>) => async (...a: A) => {
  try { return await f(...a); } catch (e) {
    if (e instanceof Fail) return Response.json({ error: e.message }, { status: e.status, headers: { "Cache-Control": "no-store" } });
    console.error("[gren]", e instanceof Error ? e.message : e);
    return Response.json({ error: "server" }, { status: 500 });
  }
};
export const json = (v: unknown, status = 200) => Response.json(v, { status, headers: { "Cache-Control": "no-store" } });

async function raw<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  try { return (await (await store()).call(`gren_${fn}`, args)) as T; }
  catch (e) {
    const m = /^gren:(\d{3}):(\w+)$/.exec(e instanceof Error ? e.message : "");
    throw m ? new Fail(Number(m[1]), m[2]) : e;
  }
}

/** Tanınmayan biri geldiğinde önce deneme sınırına bakılır, sonra asıl iş yapılır. */
async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  try { return await raw<T>(fn, args); }
  catch (e) {
    if (!(e instanceof Fail && e.status === 428)) throw e;
    if (!(await raw<{ ok: boolean }>("try", { c: args.c })).ok) throw new Fail(429, "tries");
    return raw<T>(fn, { ...args, c: { ...(args.c as Creds), gate: true } });
  }
}

/** İstekle gelen kimlik bilgileri; veritabanına yalnızca özetleri gider. */
export type Creds = { roll: string; access: string; host: string; guest: string | null; secret: string | null; from: string };
export function creds(req: Request, roll: string): Creds {
  if (!ID.test(roll)) throw new Fail(404, "roll");
  const h = (k: string) => req.headers.get(k) ?? "", guest = h("x-guest"), secret = h("x-secret");
  const claim = ID.test(guest) && secret.length >= 20 && secret.length <= 100;
  return { roll, access: hash(h("x-access")), host: hash(h("x-host")), guest: claim ? guest : null, secret: claim ? hash(secret) : null, from: from(req, roll) };
}
const shotId = (id: string) => { if (!ID.test(id)) throw new Fail(404, "shot"); return id; };

/** İsteği yapanın internet adresinin geri çevrilemeyen özeti. Başlığı Vercel yazar, dışarıdan geleni ezer; IPv6'da ev başına tek adres sayılır. */
function from(req: Request, roll = "") {
  // Bilgisayardaki denemede sınır yoktur: her istek ayrı sayılır.
  const ip = process.env.VERCEL ? req.headers.get("x-forwarded-for")?.split(",")[0].trim().toLowerCase() || "?" : crypto.randomUUID();
  return createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "local").update(`${ip.includes(":") ? net64(ip) : ip}|${roll}`).digest("base64url");
}
function net64(ip: string) {
  const v4 = /^::ffff:([\d.]+)$/.exec(ip);
  if (v4) return v4[1];
  const [a, b] = ip.split("::"), l = a ? a.split(":") : [], r = b ? b.split(":") : [];
  const all = b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r];
  return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}

export const who = (c: Creds) => call<{ createdAt: number }>("who", { c });
export const createRoll = (r: { id: string; access: string; host: string; meta: string; poses: number; peek: Peek; openAt: number }, req: Request) =>
  call("create", { p: { ...r, from: from(req), access: hash(r.access), host: hash(r.host) } });
export const join = (c: Creds, name: string) => call("join", { c, p_name: name });
export const view = (c: Creds, rev: string | null) => call("view", { c, p_rev: rev });
export const setNote = (c: Creds, id: string, note: string) => call("note", { c, p_id: shotId(id), p_note: note });

export async function addShot(c: Creds, id: string, s: { at: number; info: string; note: string | null }, image: Uint8Array) {
  if (!ID.test(id)) throw new Fail(400, "id");
  if (!c.guest) throw new Fail(400, "guest");
  // Her gönderim kendi dosyasına yazılır: kimse başkasının karesinin üstüne yazamaz.
  const st = await store(), file = `${c.roll}/${id}.${crypto.randomUUID()}`;
  await st.put(file, image);
  let kept: boolean;
  try { ({ kept } = await call<{ kept: boolean }>("add", { c, p: { ...s, id, file } })); }
  catch (e) {
    // Reddedildiyse dosya çöptür. Başka hatada kayıt yapılmış olabilir, dosyaya dokunulmaz; rulo silinince o da gider.
    if (e instanceof Fail) await st.drop([file]);
    throw e;
  }
  if (!kept) await st.drop([file]);
}
export async function readShot(c: Creds, id: string) {
  const { file } = await call<{ file: string }>("read", { c, p_id: shotId(id) });
  return (await store()).get(file);
}
export async function dropShot(c: Creds, id: string) {
  const { file } = await call<{ file: string }>("drop_shot", { c, p_id: shotId(id), p_done: false });
  await (await store()).drop([file]);
  await call("drop_shot", { c, p_id: id, p_done: true });
}
export async function dropRoll(c: Creds) {
  await call("drop_roll", { c, p_done: false });
  await wipe(c.roll, () => call("drop_roll", { c, p_done: true }));
}
export type Sub = { endpoint: string; p256dh: string; auth: string };
export type Due = Sub & { roll: string; guest: string };
export const pushAdd = (c: Creds, p: Sub) => { if (!c.guest) throw new Fail(400, "guest"); return call("push_add", { c, p }); };
export const pushDrop = (c: Creds) => call("push_drop", { c });
export const pushDue = (n: number) => raw<Due[]>("push_due", { p_limit: n });
export const pushDone = (list: { roll: string; guest: string }[]) => raw("push_done", { p_list: list });
/** Dosyalar gitmeden kayıt silinmez; yarıda kalırsa sonraki deneme kaldığı yerden sürer. */
async function wipe(roll: string, forget: () => Promise<unknown>) {
  const st = await store();
  const sweep = async () => {
    for (let i = 0; i < 40; i++) { const f = await st.list(roll); if (!f.length) return; await st.drop(f); }
    throw new Error("rulo dosyaları bitmedi");
  };
  await sweep();
  await forget();
  await sweep(); // silme sürerken yüklenen kare varsa
}
/** Saklama süresi dolan ruloları siler. Biri takılırsa diğerleri yine silinir. */
export async function clean(until: number) {
  const list = await call<string[]>("expired", { p_limit: 1000 });
  let deleted = 0, failed = 0;
  for (const id of list) {
    if (Date.now() > until) break; // kalanlar yarına
    try { await wipe(id, () => call("expire", { p_roll: id })); deleted++; } catch (e) { failed++; console.error("[gren] temizlik", e instanceof Error ? e.message : e); }
  }
  return { deleted, failed, left: list.length - deleted - failed };
}
export function onlyCron(req: Request) {
  const key = process.env.CRON_SECRET, d = (s: string) => createHash("sha256").update(s).digest();
  if (!key || !timingSafeEqual(d(req.headers.get("authorization") ?? ""), d(`Bearer ${key}`))) throw new Fail(401, "cron");
}
/** Küçük JSON gövdesi; uzunluğu bildirilmeyen ya da büyük olan okunmaz. */
export async function body(req: Request, max = 32_000): Promise<Record<string, unknown>> {
  sized(req, max);
  try { const v = await req.json(); if (v && typeof v === "object") return v; } catch {}
  throw new Fail(400, "json");
}
export function sized(req: Request, max: number) {
  const n = Number(req.headers.get("content-length") ?? NaN);
  if (!(n >= 0)) throw new Fail(411, "length");
  if (n > max) throw new Fail(413, "size");
}
