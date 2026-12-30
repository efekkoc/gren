import "server-only";
import { createECDH } from "node:crypto";
import { generateRequestDetails } from "web-push";
import { CONTACT } from "../contact";
import { pushDone, pushDue, type Due } from "./db";
// "Rulo açıldı" bildirimi. İçinde yalnızca rulonun kimliği gider; adını ve linkini telefon kendi hafızasından ekler (public/sw.js).
const priv = () => process.env.PUSH_PRIVATE_KEY ?? "";
/** Telefonun ihtiyaç duyduğu açık anahtar. Ayar yoksa boş döner ve düğme görünmez. */
export function publicKey() {
  if (!priv()) return "";
  const e = createECDH("prime256v1"); e.setPrivateKey(Buffer.from(priv(), "base64url"));
  return e.getPublicKey("base64url");
}
// Adresi telefon söyler, isteği biz atarız: yalnızca tarayıcıların bilinen bildirim sunucularına gidilir.
const HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)+push\.apple\.com|([\w-]+\.)+notify\.windows\.com)$/;
export function allowed(s: unknown): s is string {
  if (typeof s !== "string" || s.length > 1200) return false;
  try { const u = new URL(s); return (u.protocol === "https:" && !u.port && !u.username && HOSTS.test(u.hostname)) || u.origin === process.env.GREN_PUSH_TEST; } catch { return false; }
}
/** true: iş bitti (gitti ya da adres artık yok). false: sonra yeniden denenir. */
async function send(d: Due) {
  try {
    if (!allowed(d.endpoint)) return true;
    const q = generateRequestDetails({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify({ id: d.roll }), {
      TTL: 43_200, urgency: "high", vapidDetails: { subject: CONTACT ? `mailto:${CONTACT}` : "https://grencamera.com", publicKey: publicKey(), privateKey: priv() },
    });
    const r = await fetch(d.endpoint, { method: "POST", headers: q.headers as Record<string, string>, body: new Uint8Array(q.body), redirect: "error", signal: AbortSignal.timeout(8_000) });
    if (!r.ok && r.status !== 404 && r.status !== 410) console.error("[gren] bildirim", r.status, new URL(d.endpoint).hostname);
    return r.ok || r.status === 404 || r.status === 410;
  } catch (e) { console.error("[gren] bildirim", e instanceof Error ? e.name : "hata"); return false; }
}
export async function notify(until: number) {
  let sent = 0, failed = 0;
  while (priv() && Date.now() < until) {
    const list = await pushDue(100);
    const ok = await Promise.all(list.map(send)), done = list.filter((_, i) => ok[i]);
    if (done.length) await pushDone(done.map(({ roll, guest }) => ({ roll, guest })));
    sent += done.length; failed += list.length - done.length;
    if (list.length < 100) break;
  }
  return { sent, failed };
}
