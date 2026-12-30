import { body, creds, Fail, handle, isB64, json, pushAdd, pushDrop, who } from "@/lib/server/db";
import { allowed } from "@/lib/server/push";
type Ctx = { params: Promise<{ id: string }> };
/** Açılınca haber ver: telefonun bildirim adresini bırakır. */
export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const c = creds(req, (await params).id);
  await who(c);
  const b = await body(req, 4000);
  if (!allowed(b.endpoint) || !isB64(b.p256dh, 87) || b.p256dh.length !== 87 || !isB64(b.auth, 22) || b.auth.length !== 22) throw new Fail(400, "push");
  await pushAdd(c, { endpoint: b.endpoint, p256dh: b.p256dh, auth: b.auth });
  return json({ ok: true });
});
export const DELETE = handle(async (req: Request, { params }: Ctx) => { await pushDrop(creds(req, (await params).id)); return json({ ok: true }); });
