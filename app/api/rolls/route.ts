import { body, createRoll, Fail, handle, ID, isB64, json, type Peek } from "@/lib/server/db";
export const POST = handle(async (req: Request) => {
  const b = await body(req), now = Date.now();
  if (typeof b.id !== "string" || !ID.test(b.id) || !isB64(b.access, 100) || !isB64(b.host, 100) || b.access.length < 40 || b.host.length < 30 || !isB64(b.meta, 24_000)) throw new Fail(400, "fields");
  if (!Number.isInteger(b.poses) || (b.poses as number) < 1 || (b.poses as number) > 50 || !["none", "own", "all"].includes(b.peek as string)) throw new Fail(400, "fields");
  if (!Number.isInteger(b.openAt) || (b.openAt as number) <= now || (b.openAt as number) > now + 400 * 864e5) throw new Fail(400, "date");
  await createRoll({ id: b.id, access: b.access, host: b.host, meta: b.meta, poses: b.poses as number, peek: b.peek as Peek, openAt: b.openAt as number }, req);
  return json({ ok: true }, 201);
});
