import "server-only";
import { createClient } from "@supabase/supabase-js";
/** Veritabanı işlevleri ve dosya deposu. Yayında Supabase, bilgisayarda data/ klasörü. */
export type Store = {
  call(fn: string, args: Record<string, unknown>): Promise<unknown>;
  put(file: string, bytes: Uint8Array): Promise<void>;
  get(file: string): Promise<Blob>;
  drop(files: string[]): Promise<void>;
  list(folder: string): Promise<string[]>;
};
export const BUCKET = "gren";

function supabase(url: string, key: string): Store {
  const c = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }), box = () => c.storage.from(BUCKET);
  const ok = <T>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
  return {
    call: async (fn, args) => ok(await c.rpc(fn, args)),
    put: async (file, bytes) => { ok(await box().upload(file, bytes, { contentType: "application/octet-stream", cacheControl: "0", upsert: false })); },
    get: async (file) => ok(await box().download(file))!,
    drop: async (files) => { if (files.length) ok(await box().remove(files)); },
    list: async (folder) => (ok(await box().list(folder, { limit: 1000 })) ?? []).map((x) => `${folder}/${x.name}`),
  };
}

const g = globalThis as { grenStore?: Promise<Store> };
export const store = () => (g.grenStore ??= pick().catch((e) => { g.grenStore = undefined; throw e; }));
async function pick(): Promise<Store> {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  if (url && key) return supabase(url, key);
  // Yayında ayar unutulursa sessizce geçici diske yazmak yerine dur: orada fotoğraflar kaybolur.
  if (url || key || process.env.VERCEL) throw new Error("SUPABASE_URL ve SUPABASE_SECRET_KEY birlikte tanımlanmalı");
  return (await import("./local")).local();
}
