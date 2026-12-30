// Supabase'in kullandığımız uçlarını taklit eder: aynı schema.sql, service_role yetkisiyle. Yalnızca test için.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
export async function fakeSupabase(port, key) {
  const db = await PGlite.create();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint);");
  const sql = await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8");
  await db.exec(sql); await db.exec(sql); // ikinci çalıştırma da zararsız olmalı
  await db.exec("set role service_role");
  const files = new Map();
  const srv = http.createServer(async (q, r) => {
    const send = (s, v, t = "application/json") => { r.writeHead(s, { "content-type": t }); r.end(t === "application/json" ? JSON.stringify(v) : v); };
    const parts = []; for await (const x of q) parts.push(x);
    const raw = Buffer.concat(parts), p = decodeURIComponent(q.url.split("?")[0]);
    if (q.headers.apikey !== key) return send(401, { message: "key" });
    try {
      if (p.startsWith("/rest/v1/rpc/")) {
        const a = JSON.parse(raw), k = Object.keys(a), fn = p.slice(13);
        const { rows } = await db.query(`select public.${fn}(${k.map((n, i) => `${n} => $${i + 1}`)}) v`, Object.values(a));
        return send(200, rows[0].v);
      }
      if (p === "/storage/v1/object/list/gren") { const b = JSON.parse(raw), d = `${b.prefix}/`; return send(200, [...files.keys()].filter((f) => f.startsWith(d)).slice(0, b.limit).map((f) => ({ name: f.slice(d.length) }))); }
      if (p === "/storage/v1/object/gren" && q.method === "DELETE") { for (const f of JSON.parse(raw).prefixes) files.delete(f); return send(200, []); }
      const f = p.replace("/storage/v1/object/gren/", "");
      if (q.method === "POST") { if (files.has(f)) return send(400, { message: "Duplicate" }); files.set(f, raw); return send(200, { Id: "x", Key: `gren/${f}` }); }
      return files.has(f) ? send(200, files.get(f), "application/octet-stream") : send(400, { message: "not found" });
    } catch (e) { send(400, { code: e.code, message: e.message }); }
  });
  await new Promise((ok) => srv.listen(port, "127.0.0.1", ok));
  return { db, files, close: () => srv.close() };
}
