import "server-only";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Store } from "./store";
/** Bilgisayarda deneme için: gerçek Postgres (PGlite) ve data/ klasörü. Aynı klasörü aynı anda tek sunucu kullanabilir. */
export async function local(): Promise<Store> {
  const root = path.resolve(/* turbopackIgnore: true */ process.env.GREN_DATA ?? "data"), at = (f: string) => path.join(root, "files", f);
  await mkdir(path.join(root, "files"), { recursive: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const db = await PGlite.create(path.join(root, "pg"));
  await db.exec(`do $$ declare r text; begin foreach r in array array['anon','authenticated','service_role'] loop
    if not exists (select 1 from pg_roles where rolname = r) then execute format('create role %I', r); end if; end loop; end $$;`);
  await db.exec(await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), "supabase/schema.sql"), "utf8"));
  return {
    async call(fn, args) {
      const k = Object.keys(args);
      const r = await db.query<{ v: unknown }>(`select public.${fn}(${k.map((n, i) => `${n} => $${i + 1}`).join()}) v`, Object.values(args));
      return r.rows[0].v;
    },
    async put(f, bytes) { await mkdir(path.dirname(at(f)), { recursive: true }); await writeFile(at(f), bytes, { flag: "wx" }); },
    async get(f) { return new Blob([new Uint8Array(await readFile(at(f)))]); },
    async drop(files) { for (const f of files) await rm(at(f), { force: true }); },
    async list(d) { return (await readdir(at(d)).catch(() => [] as string[])).map((n) => `${d}/${n}`); },
  };
}
