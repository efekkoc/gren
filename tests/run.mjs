// npm run build && npm test — aynı kurallar iki depoda da: bilgisayardaki ve Supabase (taklit).
import { spawn } from "node:child_process"; import { mkdtemp, readdir, rm } from "node:fs/promises"; import { tmpdir } from "node:os"; import path from "node:path"; import http from "node:http"; import { createECDH, randomBytes } from "node:crypto"; import * as webpush from "web-push"; import * as ece from "http_ece"; import { fakeSupabase } from "./fake-supabase.mjs";
const dir = await mkdtemp(path.join(tmpdir(), "gren-")), key = "sb_secret_test", fake = await fakeSupabase(3203, key), kids = [];
const vapid = webpush.generateVAPIDKeys(), got = [], pushSrv = http.createServer(async (q, r) => { const b = []; for await (const x of q) b.push(x); got.push({ url: q.url, h: q.headers, b: Buffer.concat(b) }); r.writeHead(q.url === "/bozuk" ? 500 : q.url === "/yok" ? 410 : 201); r.end(); }).listen(3205, "127.0.0.1");
const clean = { ...process.env }; for (const k of ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "VERCEL", "CRON_SECRET", "PUSH_PRIVATE_KEY", "GREN_PUSH_TEST"]) delete clean[k];
const site = (port, env) => { const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], { env: { ...clean, ...env }, stdio: ["ignore", "ignore", "inherit"] }); kids.push(p); };
site("3201", { GREN_DATA: dir }); site("3202", { SUPABASE_URL: "http://127.0.0.1:3203", SUPABASE_SECRET_KEY: key, CRON_SECRET: "gece", VERCEL: "1", PUSH_PRIVATE_KEY: vapid.privateKey, GREN_PUSH_TEST: "http://127.0.0.1:3205" }); site("3204", { VERCEL: "1" });
const up = async (p) => { for (let i = 0; i < 100; i++) { try { await fetch(`http://127.0.0.1:${p}/`); return; } catch { await new Promise((r) => setTimeout(r, 150)); } } throw new Error(`site açılmadı: ${p}`); };
const run = (f, env = {}) => new Promise((ok) => { let o = ""; const p = spawn(process.execPath, ["--test", "--test-reporter=spec", f], { env: { ...clean, ...env } }); p.stdout.on("data", (d) => (o += d)); p.stderr.on("data", (d) => (o += d)); p.on("close", (c) => { console.log(`\n== ${f} ${env.BASE ?? ""}\n${o}`); ok(c); }); });
let bad = 1;
try {
  await Promise.all([up(3201), up(3202), up(3204)]);
  bad = (await Promise.all([run("tests/schema.test.mjs"), run("tests/pass.test.mjs"), run("tests/api.test.mjs", { BASE: "http://127.0.0.1:3201" }), run("tests/api.test.mjs", { BASE: "http://127.0.0.1:3202", LIMIT: "1" })])).filter(Boolean).length;
  const eq = (n, a, b) => { console.log(a === b ? "✔" : "✖", n, a); if (a !== b) bad++; };
  const rows = (await fake.db.query("select count(*)::int n from public.gren_shots")).rows[0].n;
  eq("depoda sahipsiz dosya yok (Supabase)", fake.files.size, rows);
  eq("depoda sahipsiz dosya yok (bilgisayar)", (await readdir(path.join(dir, "files"), { recursive: true, withFileTypes: true })).filter((x) => x.isFile()).length, rows);
  eq("Vercel'de ayar yoksa rulo açılmaz", (await fetch("http://127.0.0.1:3204/api/rolls", { method: "POST", body: JSON.stringify({ id: "abcdef1", access: "a".repeat(43), host: "h".repeat(32), meta: "bQ", poses: 3, peek: "none", openAt: Date.now() + 36e5 }) })).status, 500);
  const mk = () => fetch("http://127.0.0.1:3201/api/rolls", { method: "POST", body: JSON.stringify({ id: crypto.randomUUID(), access: "a".repeat(43), host: "h".repeat(32), meta: "bQ", poses: 3, peek: "none", openAt: Date.now() + 36e5 }) }).then((r) => r.status);
  eq("bilgisayarda sınır yok", (await Promise.all(Array.from({ length: 14 }, mk))).every((x) => x === 201), true);
  const hits = (await fake.db.query("select * from public.gren_hits")).rows;
  eq("adres açık yazılmaz, saat yuvarlanır", hits.length > 20 && hits.every((x) => /^[\w-]{43}$/.test(x.who) && Number(x.at) % 600000 === 0), true);
  // Süresi dolan rulo: kayıt da dosya da gider, diğerlerine dokunulmaz.
  const old = (await fake.db.query("select roll, count(*)::int n from public.gren_shots group by roll order by n desc limit 1")).rows[0];
  await fake.db.query("update public.gren_rolls set open_at = 1 where id = $1", [old.roll]); fake.files.set(`${old.roll}/yarim.kalmis`, Buffer.from("x"));
  const clean = async (p, a) => { const r = await fetch(`http://127.0.0.1:${p}/api/clean`, { headers: a ? { authorization: a } : {} }); return `${r.status} ${JSON.stringify(await r.json())}`; };
  const deny = '401 {"error":"cron"}';
  eq("temizliği yabancı başlatamaz", [await clean(3202), await clean(3202, "Bearer x"), await clean(3201, "Bearer undefined")].join(), [deny, deny, deny].join());
  eq("temizlik süresi dolanı siler", await clean(3202, "Bearer gece"), '200 {"deleted":1,"failed":0,"left":0}');
  eq("dosyaları da gitti, diğerleri duruyor", `${[...fake.files.keys()].some((f) => f.startsWith(old.roll))} ${fake.files.size}`, `false ${rows - old.n}`);
  eq("ikinci temizlikte iş yok", await clean(3202, "Bearer gece"), '200 {"deleted":0,"failed":0,"left":0}');
  // Açılış bildirimi: sahte bir bildirim sunucusuna gerçekten şifrelenip gider.
  const S = "http://127.0.0.1:3202", N = () => fetch(`${S}/api/notify`, { method: "POST" }).then(async (r) => `${r.status} ${await r.text()}`);
  eq("açık anahtar gizli anahtardan türer", (await (await fetch(`${S}/api/notify`)).json()).key, vapid.publicKey);
  eq("anahtar yoksa bildirim kapalı", (await fetch("http://127.0.0.1:3201/api/notify")).status, 404);
  const rid = (n = 12) => randomBytes(n).toString("base64url"), ro = { id: rid(), access: rid(32), host: rid(24) }, ec = createECDH("prime256v1"); ec.generateKeys(); const auth = randomBytes(16);
  await fetch(`${S}/api/rolls`, { method: "POST", headers: { "x-forwarded-for": "10.9.9.9" }, body: JSON.stringify({ ...ro, meta: "bQ", poses: 3, peek: "none", openAt: Date.now() + 36e5 }) });
  const who = () => ({ "x-access": ro.access, "x-guest": rid(), "x-secret": rid(24) }), put = (h, endpoint, o = {}) => fetch(`${S}/api/rolls/${ro.id}/push`, { method: "PUT", headers: h, body: JSON.stringify({ endpoint, p256dh: ec.getPublicKey("base64url"), auth: auth.toString("base64url"), ...o }) }).then((r) => r.status);
  const A = who(), bads = ["http://169.254.169.254/x", "https://example.com/x", "https://fcm.googleapis.com.evil.com/x", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "https://evilpush.apple.com/x", "file:///etc/passwd", 5];
  eq("yabancı adres kabul edilmez", (await Promise.all(bads.map((e) => put(A, e)))).join(), bads.map(() => 400).join());
  eq("bozuk anahtar ve yanlış link reddedilir", [await put(A, "http://127.0.0.1:3205/x", { auth: "a" }), await put({ ...A, "x-access": "x" }, "http://127.0.0.1:3205/x")].join(), "400,404");
  eq("gerçek bildirim adresleri kabul edilir", (await Promise.all(["https://fcm.googleapis.com/fcm/send/x", "https://web.push.apple.com/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-db5p.notify.windows.com/w/?token=x"].map(async (e) => { const h = who(), s = await put(h, e); await fetch(`${S}/api/rolls/${ro.id}/push`, { method: "DELETE", headers: h }); return s; }))).join(), "200,200,200,200");
  for (const p of ["iyi", "bozuk", "yok"]) await put(p === "iyi" ? A : who(), `http://127.0.0.1:3205/${p}`);
  await N(); eq("saati gelmeden gitmez", got.length, 0);
  const f = new FormData(); f.set("at", String(Date.now())); f.set("info", "aW5mbw"); f.set("image", new Blob([new Uint8Array(500)])); await fetch(`${S}/api/rolls/${ro.id}/shots/${rid()}`, { method: "PUT", headers: A, body: f });
  await fake.db.query("update public.gren_rolls set open_at = public.gren_now() - 1000 where id = $1", [ro.id]);
  const all = await Promise.all([N(), N(), N()]); eq("dışarıya sayı sızmaz", all.join(), Array(3).fill('200 {"ok":true}').join());
  eq("aynı anda üç çağrıda herkese bir kez gider", got.map((x) => x.url).sort().join(), "/bozuk,/iyi,/yok");
  const g = got.find((x) => x.url === "/iyi"); eq("içinde yalnızca rulo kimliği var", ece.decrypt(g.b, { version: "aes128gcm", privateKey: ec, authSecret: auth.toString("base64url") }).toString(), JSON.stringify({ id: ro.id }));
  eq("yalnızca ulaşamayan kalır", (await fake.db.query("select endpoint from public.gren_push")).rows.map((x) => x.endpoint).join(), "http://127.0.0.1:3205/bozuk");
} finally { pushSrv.close(); for (const p of kids) p.kill(); fake.close(); await rm(dir, { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);
