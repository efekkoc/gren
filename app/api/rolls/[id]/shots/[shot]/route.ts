import { addShot, body, creds, dropShot, Fail, handle, isB64, json, readShot, setNote, sized, who } from "@/lib/server/db";
type Ctx = { params: Promise<{ id: string; shot: string }> };
const MAX = 4_000_000; // Vercel 4,5 MB üstü isteği kabul etmez; bizim karelerimiz (1440×1080) bunun çok altında
export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const { id, shot } = await params, c = creds(req, id), w = await who(c); // linki bilmeyenin dosyası hiç okunmaz
  sized(req, MAX + 20_000);
  const f = await req.formData().catch(() => { throw new Fail(400, "form"); });
  const at = Number(f.get("at")), info = f.get("info"), note = f.get("note"), image = f.get("image");
  if (!Number.isInteger(at) || at < w.createdAt - 6e5 || !isB64(info, 12_000) || (note !== null && !isB64(note, 1200)) || !(image instanceof Blob) || image.size < 29 || image.size > MAX) throw new Fail(400, "fields");
  await addShot(c, shot, { at, info, note }, new Uint8Array(await image.arrayBuffer()));
  return json({ ok: true }, 201);
});
export const GET = handle(async (req: Request, { params }: Ctx) => {
  const { id, shot } = await params;
  return new Response((await readShot(creds(req, id), shot)).stream(), { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
});
export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const { id, shot } = await params, c = creds(req, id);
  await who(c);
  const b = await body(req);
  if (!isB64(b.note, 1200)) throw new Fail(400, "note");
  await setNote(c, shot, b.note);
  return json({ ok: true });
});
export const DELETE = handle(async (req: Request, { params }: Ctx) => { const { id, shot } = await params; await dropShot(creds(req, id), shot); return json({ ok: true }); });
