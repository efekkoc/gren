import { clean, handle, json, onlyCron } from "@/lib/server/db";
export const maxDuration = 60;
/** Vercel her gece bir kez çağırır (vercel.json). */
export const GET = handle(async (req: Request) => {
  onlyCron(req);
  const r = await clean(Date.now() + 45_000);
  return json(r, r.failed ? 500 : 200);
});
