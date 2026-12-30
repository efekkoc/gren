// Saat ve yetki kuralları: veritabanında doğrudan.
import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises"; import { PGlite } from "@electric-sql/pglite"; import { KEEP_DAYS } from "../lib/time.ts";
const db = await PGlite.create();
await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
await db.exec(await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8"));
const call = async (fn, ...a) => (await db.query(`select public.gren_${fn}(${a.map((_, i) => `$${i + 1}`)}) v`, a)).rows[0].v;
const no = (p, m) => assert.rejects(p, (e) => (assert.equal(e.message, m), true));
const c = { roll: "roll01", access: "A", host: null, guest: "guest01", secret: "S", gate: true }, now = Date.now(), day = 864e5;
const shot = (id, at) => ({ id, at, info: "i", note: null, file: `f/${id}` });
await call("create", { id: "roll01", access: "A", host: "H", meta: "m", poses: 2, peek: "none", openAt: now + day });
const open = (at) => db.query("update public.gren_rolls set open_at=$1 where id='roll01'", [at]);
test("herkese açık roller hiçbir şeye erişemez", async () => {
  for (const r of ["anon", "authenticated"]) {
    await db.exec(`set role ${r}`);
    for (const t of ["rolls", "guests", "shots", "hits", "tries", "push"]) await assert.rejects(db.query(`select * from public.gren_${t}`), /permission denied/);
    await assert.rejects(call("who", c), /permission denied/); await assert.rejects(call("view", c, null), /permission denied/); await assert.rejects(call("create", {}), /permission denied/);
    await db.exec("reset role");
  }
});
test("tablolarda satır güvenliği açık", async () => { const { rows } = await db.query("select count(*)::int n from pg_class where relname in ('gren_rolls','gren_guests','gren_shots','gren_hits','gren_tries','gren_push') and relrowsecurity"); assert.equal(rows[0].n, 6); });
test("service_role çalışır", async () => { await db.exec("set role service_role"); assert.deepEqual(await call("add", c, shot("shot01", now)), { kept: true }); await db.exec("reset role"); });
test("eksik host özeti ev sahibi sayılmaz", async () => { await no(call("drop_roll", c, true), "gren:403:host"); assert.equal((await call("who", c)).host, false); });
test("geç yükleme bir hafta kabul edilir, sonra kapanır", async () => {
  await open(now - 6 * day);
  await no(call("add", c, shot("shot02", now - day)), "gren:410:closed"); // açılıştan sonra çekilmiş
  assert.deepEqual(await call("add", c, shot("shot02", now - 6.5 * day)), { kept: true });
  await call("drop_shot", c, "shot02", true); await open(now - 8 * day);
  await no(call("add", c, shot("shot02", now - 9 * day)), "gren:410:closed");
});
test("ileri tarihli çekim saati bugüne çekilir", async () => { await open(now + day); await call("add", c, shot("shot03", now + 9 * day)); const v = await call("view", c, null); assert.ok(v.shots.every((s) => s.at <= Date.now() + 1000)); });
test("bildirim: kişi başı tek adres, saati gelince bir kez, fotoğrafsız ruloda hiç", async () => {
  const p = (e) => ({ endpoint: e, p256dh: "k", auth: "a" }), n = async () => (await db.query("select count(*)::int n from public.gren_push")).rows[0].n;
  await open(now + day); await call("push_add", c, p("bir")); await call("push_add", c, p("iki")); assert.equal(await n(), 1);
  assert.equal(await call("ring"), false); assert.deepEqual(await call("push_due", 10), []);
  await open(Date.now() - 1000); assert.equal(await call("ring"), true);
  await no(call("push_add", c, p("geç")), "gren:410:open");
  const d = await call("push_due", 10); assert.deepEqual(d, [{ roll: "roll01", guest: "guest01", ...p("iki") }]); assert.deepEqual(await call("push_due", 10), []); // alınan satır ikinci kez verilmez
  await db.exec("update public.gren_push set claimed = 1"); assert.equal((await call("push_due", 10)).length, 1); // yarıda kalan yeniden denenir
  await call("push_done", d); assert.equal(await n(), 0); assert.equal(await call("ring"), false);
  await open(now + day); await call("push_add", c, p("üç")); await call("push_drop", c); assert.equal(await n(), 0);
  await call("push_add", c, p("dört")); await open(Date.now() - 2 * day); await call("push_due", 10); assert.equal(await n(), 0); // bayat bildirim gitmez
  await call("create", { id: "bos001", access: "A", host: "H", meta: "m", poses: 2, peek: "none", openAt: Date.now() + day }); await call("push_add", { ...c, roll: "bos001" }, p("beş"));
  await db.exec("update public.gren_rolls set open_at = 1 + public.gren_now() - 1000 where id = 'bos001'"); assert.equal(await call("ring"), false); assert.deepEqual(await call("push_due", 10), []);
  await db.exec("delete from public.gren_rolls where id = 'bos001'"); assert.equal(await n(), 0); await open(now + day);
});
test("Supabase zamanlayıcısının komutları çalışır", async () => {
  const cmds = [...(await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8")).matchAll(/\$c\$([\s\S]*?)\$c\$/g)].map((m) => m[1]); assert.equal(cmds.length, 2);
  await db.exec("create schema net; create schema cron; create table cron.job_run_details(end_time timestamptz); create table net.calls(url text); create function net.http_post(url text, body jsonb, timeout_milliseconds int) returns bigint language sql as $$ insert into net.calls values (url) returning 1::bigint $$;");
  await call("push_add", c, { endpoint: "e", p256dh: "k", auth: "a" }); await db.exec(cmds[0]); const n = async () => (await db.query("select url from net.calls")).rows.map((x) => x.url); assert.deepEqual(await n(), []);
  await open(Date.now() - 1000); await db.exec(cmds[0]); assert.deepEqual(await n(), ["https://grencamera.com/api/notify"]); await db.exec(cmds[1]); await call("push_drop", c); await open(now + day);
});
test("misafir sınırı 200", async () => {
  await db.exec("insert into public.gren_guests(roll,guest,secret) select 'roll01','g'||i,'x' from generate_series(1,199) i");
  await no(call("join", { ...c, guest: "yeni001" }, "n"), "gren:409:full"); await call("join", c, "n2");
});
test("saklama süresi ekranda yazanla aynı; dolunca rulo kapanır ve silinir", async () => {
  await open(Date.now() - KEEP_DAYS * day + 60_000);
  await call("who", c); assert.deepEqual(await call("expired", 10), []); await call("expire", "roll01"); await call("who", c); // süresi dolmayan silinmez
  await open(Date.now() - KEEP_DAYS * day - 1000);
  await no(call("who", c), "gren:404:roll"); await no(call("read", c, "shot01"), "gren:404:roll"); assert.deepEqual(await call("expired", 10), ["roll01"]);
  await call("expire", "roll01"); for (const t of ["rolls", "guests", "shots"]) assert.equal((await db.query(`select count(*)::int n from public.gren_${t}`)).rows[0].n, 0);
});
test("günde 30 rulo; bir günlük kayıtlar silinir", async () => {
  const mk = () => call("create", { id: `r${Math.random()}`, access: "A", host: "H", meta: "m", poses: 2, peek: "none", openAt: Date.now() + day, from: "x" }), n = async () => (await db.query("select count(*)::int n from public.gren_hits where who='x'")).rows[0].n;
  await db.query("insert into public.gren_hits select 'x', $1::bigint from generate_series(1,29)", [Date.now() - 5 * 36e5]);
  await mk(); await no(mk(), "gren:429:many"); assert.equal(await n(), 30);
  await db.query("update public.gren_hits set at = at - $1::bigint", [day]); await mk(); assert.equal(await n(), 1);
  await db.query("update public.gren_hits set at = 1"); await call("expired", 1); assert.equal(await n(), 0);
});
test("günde 60 yanlış şifre; bir gün sonra açılır", async () => {
  const id = "kilit1"; await call("create", { id, access: "A", host: "H", meta: "m", poses: 2, peek: "none", openAt: Date.now() + day, from: "y" });
  const t = (access) => call("try", { roll: id, access, from: "z" }), back = (ms) => db.query("update public.gren_tries set at = at - $1::bigint", [ms]);
  for (let k = 0; k < 3; k++) { for (let i = 0; i < 20; i++) assert.equal((await t(`${k}-${i}`)).ok, true); assert.equal((await t("A")).ok, false); await back(16 * 6e4); }
  assert.equal((await t("A")).ok, false); await back(day); assert.equal((await t("A")).ok, true);
  assert.equal((await call("try", { roll: "yok", access: "q", from: "z" })).ok, true); assert.equal((await db.query("select count(*)::int n from public.gren_tries")).rows[0].n, 0);
  await no(call("who", { roll: id, access: "A" }), "gren:428:gate"); await no(call("who", { roll: id, access: "yanlış" }), "gren:428:gate"); // kapıdan geçmeden doğru da yanlış da aynı
});
