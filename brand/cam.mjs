// Ana sayfada 3B kamera hazır olana kadar duran resim: node brand/cam.mjs
// 3B kameranın ilk karesinin aynısıdır; lib/cam3d.ts değişince yeniden çalıştırılır, yoksa geçişte iki kamera görünür.
import { execFileSync } from "node:child_process"; import { readFile, writeFile } from "node:fs/promises"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { chrome } from "./cdp.mjs";
const root = new URL("..", import.meta.url).pathname.replaceAll("%20", " "), out = join(tmpdir(), "gren-cam.js");
execFileSync("npx", ["--yes", "esbuild", "lib/cam3d.ts", "--bundle", "--format=iife", "--global-name=G", `--outfile=${out}`, "--log-level=error"], { cwd: root });
const b = await chrome(["--use-angle=metal", "--enable-gpu"]), p = await b.page(1400, 1100, 1); await p.run(await readFile(out, "utf8") + ";window.G=G;1");
// 25:19, kameranın dar ve geniş ekranda aynı büyüklükte durduğu orandır (cam3d.ts, size).
for (const [word, file] of [["Party camera", "cam"], ["Parti kamerası", "cam-tr"]]) {
  const u = await p.run(async (word) => { const c = document.createElement("canvas"); await G.makeCam(c, { left: 5, still: true, word, w: 1300, h: 988, dpr: 1 }); return c.toDataURL("image/webp", 0.86); }, word);
  const buf = Buffer.from(u.split(",")[1], "base64"); await writeFile(join(root, "public", `${file}.webp`), buf); console.log(file, Math.round(buf.length / 1024), "KB");
}
await b.close(); process.exit(0);
