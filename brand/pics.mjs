// Ana sayfadaki çizimleri public/pic/ altına hazır görsel olarak basar: node brand/pics.mjs
// Sahne ya da film ayarı (lib/scenes.ts, lib/grain.ts) değişince yeniden çalıştırılır.
import { execFileSync } from "node:child_process"; import { mkdir, readFile, writeFile } from "node:fs/promises"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { chrome } from "./cdp.mjs";
const LOOKS = ["sade", "gunes", "vintage", "gece", "flas", "pastel", "siyah"], root = new URL("..", import.meta.url).pathname.replaceAll("%20", " "), out = join(tmpdir(), "gren-grain.js");
const LIST = [...LOOKS.map((l) => ["bogaz", "aksam", l, 1280, 800, "genis"]), ["bogaz", "aksam", "gunes", 600, 760], ["top", "gece", "vintage", 480, 360], ["pasta", "gunes", "gunes", 520, 520], ["kadeh", "aksam", "siyah", 480, 360], ["kadeh", "aksam", "vintage", 520, 520],
  ["havai", "aksam", "flas", 1000, 560], ["plak", "deniz", "vintage", 520, 520], ["kedi", "gece", "gece", 520, 520], ["ates", "gunes", "vintage", 520, 520], ["kahve", "deniz", "gunes", 520, 520],
  ["havai", "aksam", "gunes", 330, 440, "dik"], ["pasta", "gunes", "vintage", 330, 440, "dik"], ["eller", "aksam", "flas", 330, 440, "dik"], ["top", "gece", "gece", 330, 440, "dik"], ["ates", "gunes", "gunes", 330, 440, "dik"]];
execFileSync("npx", ["--yes", "esbuild", "lib/grain.ts", "--bundle", "--format=iife", "--global-name=G", `--outfile=${out}`, "--log-level=error"], { cwd: root });
await mkdir(join(root, "public/pic"), { recursive: true });
const b = await chrome(), p = await b.page(400, 400, 1); await p.run(await readFile(out, "utf8") + ";window.G=G;1"); let total = 0;
for (const [s, t, l, w, h, tag] of LIST) {
  const u = await p.run((s, t, l, w, h) => { const c = G.toneScene(s, t, w, h, 0); G.filmLook(c.getContext("2d"), l); return c.toDataURL("image/webp", 0.6); }, s, t, l, w, h);
  const buf = Buffer.from(u.split(",")[1], "base64"); total += buf.length; await writeFile(join(root, "public/pic", `${[s, t, l, tag].filter(Boolean).join("-")}.webp`), buf);
}
console.log(LIST.length, "görsel", Math.round(total / 1024), "KB"); await b.close(); process.exit(0);
