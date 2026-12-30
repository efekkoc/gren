// Çalışan siteye karşı uçtan uca kurallar. BASE ile adres verilir.
import test from "node:test"; import assert from "node:assert/strict"; import { randomBytes } from "node:crypto";
const B = process.env.BASE, rid = (n = 12) => randomBytes(n).toString("base64url"), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Her rulo ayrı adresten açılır; sınırın kendi testi aşağıda.
const ip = () => ({ "x-forwarded-for": [10, ...randomBytes(3)].join(".") });
const J = async (p, o = {}) => { const r = await fetch(B + p, o); return { s: r.status, b: await r.json().catch(() => null), h: r.headers }; };
async function roll(o = {}) {
  const r = { id: rid(), access: rid(32), host: rid(24) };
  const x = await J("/api/rolls", { method: "POST", headers: ip(), body: JSON.stringify({ ...r, meta: "bWV0YQ", poses: 3, peek: "none", openAt: Date.now() + 36e5, ...o }) });
  assert.equal(x.s, 201, JSON.stringify(x.b)); return r;
}
const me = (r, host) => ({ "x-access": r.access, "x-guest": rid(), "x-secret": rid(24), ...(host ? { "x-host": r.host } : {}) });
const U = (r, s) => `/api/rolls/${r.id}${s ? `/shots/${s}` : ""}`;
const send = (r, h, s, o = {}) => { const f = new FormData(); f.set("at", String(o.at ?? Date.now())); f.set("info", o.info ?? "aW5mbw"); if (o.note) f.set("note", o.note); f.set("image", new Blob([o.img ?? new Uint8Array(500).fill(7)])); return J(U(r, s), { method: "PUT", headers: h, body: f }); };
const get = (r, h, rev) => J(U(r) + (rev ? `?rev=${rev}` : ""), { headers: h });
const img = (r, h, s) => fetch(B + U(r, s), { headers: h });
const patch = (r, h, s, note) => J(U(r, s), { method: "PATCH", headers: h, body: JSON.stringify({ note }) });
const del = (r, h, s) => J(U(r, s), { method: "DELETE", headers: h });
const name = (r, h, n = "bmFtZQ") => J(U(r), { method: "PUT", headers: h, body: JSON.stringify({ name: n }) });
const T = (n, o, f = o) => test(n, { concurrency: false, ...(f === o ? {} : o) }, f);

T("bozuk rulolar açılmaz, aynı kimlik ikinci kez alınamaz", async () => {
  const good = { id: rid(), access: rid(32), host: rid(24), meta: "bQ", poses: 3, peek: "none", openAt: Date.now() + 36e5 }, post = (b) => J("/api/rolls", { method: "POST", headers: ip(), body: typeof b === "string" ? b : JSON.stringify(b) });
  for (const bad of [{ poses: 0 }, { poses: 51 }, { poses: 1.5 }, { peek: "x" }, { openAt: 1 }, { openAt: Date.now() + 500 * 864e5 }, { access: "kisa" }, { id: "../x" }, { meta: "a b" }]) assert.equal((await post({ ...good, ...bad })).s, 400, JSON.stringify(bad));
  assert.equal((await post("{")).s, 400);
  assert.equal((await post(good)).s, 201); assert.equal((await post(good)).s, 409);
});
T("yanlış anahtar ve olmayan rulo aynı yanıtı alır", async () => {
  const r = await roll(), h = me(r), a = await get(r, { ...h, "x-access": rid(32) }), b = await get({ id: rid() }, h);
  assert.deepEqual([a.s, a.b], [404, { error: "roll" }]); assert.deepEqual([b.s, b.b], [404, { error: "roll" }]);
  for (const f of [name, (r, h) => send(r, h, rid()), del]) assert.equal((await f(r, { ...h, "x-access": "x" })).s, 404);
});
T("katılım, isimler, değişmeyen durum", async () => {
  const r = await roll(), h = me(r);
  assert.equal((await name(r, h)).s, 200); assert.equal((await name(r, h, "a b")).s, 400);
  const v = await get(r, h); assert.deepEqual(v.b.guests, [{ guest: h["x-guest"], name: "bmFtZQ" }]); assert.equal(v.h.get("cache-control"), "no-store");
  assert.equal((await get(r, h, v.b.rev)).b.same, true);
  assert.deepEqual(Object.keys(v.b.roll).sort(), ["createdAt", "id", "meta", "openAt", "peek", "poses"]); assert.ok(!JSON.stringify(v.b).includes("secret"));
  await name(r, h, "eWVuaQ"); const n = await get(r, h, v.b.rev); assert.equal(n.b.guests[0].name, "eWVuaQ");
  assert.equal((await get(r, { ...h, "x-secret": rid(24) })).s, 403);
});
T("kilitli rulo: fotoğraf ve not açılıştan önce kimseye verilmez", async () => {
  const r = await roll({ openAt: Date.now() + 5000 }), a = me(r, true), b = me(r), s = rid(), px = randomBytes(900_000);
  assert.equal((await send(r, a, s, { note: "bm90", img: px })).s, 201);
  for (const h of [a, b]) { const v = await get(r, h); assert.equal(v.b.shots.length, 1); assert.equal(v.b.shots[0].note, undefined); assert.equal(v.b.shots[0].file, undefined); const i = await img(r, h, s); assert.equal(i.status, 403); }
  const before = (await get(r, b)).b.rev;
  await sleep(5200);
  const v = await get(r, b, before); assert.equal(v.b.same, undefined); assert.equal(v.b.shots[0].note, "bm90");
  const i = await img(r, b, s); assert.equal(i.status, 200); assert.ok(Buffer.from(await i.arrayBuffer()).equals(px));
  assert.deepEqual((await send(r, b, rid())).b, { error: "closed" });
  assert.equal((await send(r, b, rid(), { at: Date.now() - 6000 })).s, 201);
});
T("own: herkes kendininkini, all: hepsini görür", async () => {
  const o = await roll({ peek: "own" }), a = me(o), b = me(o), s = rid(); await send(o, a, s, { note: "bg" });
  assert.equal((await img(o, a, s)).status, 200); assert.equal((await img(o, b, s)).status, 403); assert.equal((await get(o, b)).b.shots[0].note, undefined); assert.equal((await get(o, a)).b.shots[0].note, "bg");
  assert.equal((await img(o, { "x-access": o.access }, s)).status, 403);
  const l = await roll({ peek: "all" }), c = me(l), z = rid(); await send(l, c, z); assert.equal((await img(l, me(l), z)).status, 200);
});
T("aynı anda 8 kare: poz sınırı aşılmaz, tekrar gönderim çoğaltmaz", async () => {
  const r = await roll({ poses: 2 }), h = me(r), ids = Array.from({ length: 8 }, () => rid());
  const x = await Promise.all(ids.map((i) => send(r, h, i))); assert.equal(x.filter((y) => y.s === 201).length, 2); assert.ok(x.every((y) => y.s === 201 || y.b.error === "poses"));
  const ok = (await get(r, h)).b.shots.map((s) => s.id); assert.equal(ok.length, 2);
  assert.equal((await send(r, h, ok[0], { note: "bg" })).s, 201); assert.equal((await get(r, h)).b.shots.length, 2);
  assert.equal((await del(r, h, ok[0])).s, 200); assert.equal((await send(r, h, rid())).s, 201);
});
T("başkasının karesine dokunulmaz", async () => {
  const r = await roll({ peek: "all" }), a = me(r), b = me(r), s = rid(), px = randomBytes(300); await send(r, a, s, { img: px });
  assert.equal((await send(r, b, s, { img: randomBytes(300) })).s, 403); assert.equal((await patch(r, b, s, "eA")).s, 403); assert.equal((await del(r, b, s)).s, 403);
  assert.equal((await send(r, { ...a, "x-secret": rid(24) }, rid())).s, 403); assert.equal((await send(r, { "x-access": r.access }, rid())).s, 400);
  assert.ok(Buffer.from(await (await img(r, b, s)).arrayBuffer()).equals(px)); assert.equal((await patch(r, a, s, "eA")).s, 200);
});
T("boyut, biçim ve yol hileleri", async () => {
  const r = await roll(), h = me(r);
  assert.equal((await send(r, h, rid(), { img: new Uint8Array(4_100_000) })).s, 413); assert.equal((await send(r, h, rid(), { img: new Uint8Array(4_005_000) })).s, 400); assert.equal((await send(r, h, rid(), { img: new Uint8Array(3) })).s, 400);
  assert.equal((await send(r, h, rid(), { info: "a b" })).s, 400); assert.equal((await send(r, h, rid(), { at: 5 })).s, 400);
  for (const p of ["..%2F..%2Fpg", "a.b.c.d", "x"]) { assert.ok([400, 404].includes((await send(r, h, p)).s)); assert.equal((await img(r, h, p)).status, 404); }
  assert.equal((await send(r, h, rid(), { img: new Uint8Array(3_900_000) })).s, 201);
});
T("silme: ev sahibi hepsini, misafir yalnızca kendininkini", async () => {
  const r = await roll({ peek: "all" }), host = me(r, true), a = me(r), s1 = rid(), s2 = rid(); await send(r, a, s1); await send(r, a, s2);
  assert.equal((await del(r, a)).s, 403); assert.equal((await del(r, host, s1)).s, 200); assert.equal((await del(r, host, s1)).s, 404); assert.equal((await img(r, a, s1)).status, 404);
  assert.equal((await del(r, host)).s, 200); assert.equal((await get(r, a)).s, 404); assert.equal((await img(r, a, s2)).status, 404);
});
T("aynı internetten saatte 10 rulo; başka adres etkilenmez", { skip: !process.env.LIMIT }, async () => {
  const mk = (a) => J("/api/rolls", { method: "POST", headers: { "x-forwarded-for": a }, body: JSON.stringify({ id: rid(), access: rid(32), host: rid(24), meta: "bQ", poses: 3, peek: "none", openAt: Date.now() + 36e5 }) });
  const x = await Promise.all(Array.from({ length: 16 }, () => mk("203.0.113.9"))), no = x.filter((y) => y.s === 429);
  assert.equal(x.filter((y) => y.s === 201).length, 10); assert.equal(no.length, 6); assert.deepEqual(no[0].b, { error: "many" });
  assert.equal((await mk("203.0.113.10")).s, 201);
  const six = await Promise.all(Array.from({ length: 12 }, (_, i) => mk(i % 2 ? `2001:db8:0:7::${i}` : `2001:0db8:0:7:1:2:3:${i}`))); assert.equal(six.filter((y) => y.s === 201).length, 10); // aynı ev, farklı uçlar
  assert.equal((await mk("2001:db8:0:8::1")).s, 201);
});
T("20 yanlış şifreden sonra bekletir; katılmış olan etkilenmez", { skip: !process.env.LIMIT }, async () => {
  const r = await roll(), at = (h, a) => ({ ...h, "x-forwarded-for": a }), a = me(r), host = me(r, true), W = "198.51.100.7"; await name(r, at(a, W));
  const same = await Promise.all(Array.from({ length: 30 }, () => get(r, at({ ...me(r), "x-access": "hep-ayni" }, W)))); assert.ok(same.every((x) => x.s === 404)); // aynı yanlış bir kez sayılır
  const x = await Promise.all(Array.from({ length: 60 }, () => get(r, at({ ...me(r), "x-access": rid(32) }, W))));
  assert.equal(x.filter((y) => y.s === 404).length, 19); assert.equal(x.filter((y) => y.s === 429).length, 41);
  const ok = await get(r, at(me(r), W)); assert.deepEqual([ok.s, ok.b], [429, { error: "tries" }]); // doğru şifre de bekler
  assert.equal((await get(r, at({ ...a, "x-secret": rid(24) }, W))).s, 429);
  assert.equal((await get(r, at(a, W))).s, 200); const s = rid(); assert.equal((await send(r, at(a, W), s)).s, 201); assert.equal((await del(r, at(host, W), s)).s, 200);
  assert.equal((await get(r, at(me(r), "198.51.100.8"))).s, 200); const o = await roll(); assert.equal((await get(o, at(me(o), W))).s, 200);
});
