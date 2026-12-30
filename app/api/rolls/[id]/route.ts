import { body, creds, dropRoll, Fail, handle, isB64, join, json, view, who } from "@/lib/server/db";
type Ctx = { params: Promise<{ id: string }> };
export const GET = handle(async (req: Request, { params }: Ctx) => json(await view(creds(req, (await params).id), new URL(req.url).searchParams.get("rev"))));
/** Katıl: misafirin şifreli adını bırakır. */
export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const c = creds(req, (await params).id);
  await who(c);
  const b = await body(req);
  if (!isB64(b.name, 600)) throw new Fail(400, "name");
  await join(c, b.name);
  return json({ ok: true });
});
export const DELETE = handle(async (req: Request, { params }: Ctx) => { await dropRoll(creds(req, (await params).id)); return json({ ok: true }); });
