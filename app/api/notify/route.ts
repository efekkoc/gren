import { Fail, handle, json } from "@/lib/server/db";
import { notify, publicKey } from "@/lib/server/push";
export const maxDuration = 60;
export const GET = handle(async () => { const key = publicKey(); if (!key) throw new Fail(404, "push"); return json({ key }); });
/** Supabase'deki zamanlayıcı çağırır (schema.sql). Anahtar istemez: yalnızca saati gelmiş bildirimleri yollar, her biri bir kez gider. */
export const POST = handle(async () => { const r = await notify(Date.now() + 40_000); if (r.sent || r.failed) console.log("[gren] bildirim", JSON.stringify(r)); return json({ ok: true }); });
