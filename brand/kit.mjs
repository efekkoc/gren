// Marka dosyalarını üretir: `node brand/kit.mjs`, sonra http://localhost:4599 adresini tarayıcıda aç.
// Tanıtım videosu: http://localhost:4599/video?hepsi (ffmpeg gerekir).
// Çizimler sitedeki film motoruyla yapılır; sayfa bitince bütün dosyalar brand/ ve app/ içine yazılır.
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import sharp from "sharp";
import { markSvg, wordSvg, BOX } from "../lib/logo.ts";
const root = join(import.meta.dirname, "..");
const YEL = "#f0c75e", INK = "#1d1d1f";
const save = async (p, b) => { await mkdir(dirname(join(root, p)), { recursive: true }); await writeFile(join(root, p), b); };
const svg = (vb, body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${body}</svg>`;
// Karenin ortasında işaret; k, işaretin kenara göre yüksekliği.
const icon = (bg, ink, dot, k, rx = 0) => { const s = 83 / k, x = 47 - s / 2, y = 50.5 - s / 2; return svg(`${x} ${y} ${s} ${s}`, `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * rx}" fill="${bg}"/>${markSvg(ink, dot)}`, 1024, 1024); };
const png = (s, size) => sharp(Buffer.from(s), { density: 72 }).resize(size).flatten({ background: YEL }).png().toBuffer();

for (const [n, ink, dot] of [["siyah", INK, INK], ["beyaz", "#ffffff", "#ffffff"], ["beyaz-sari", "#ffffff", YEL]])
  for (const [kind, draw] of [["simge", markSvg], ["yazi", wordSvg]]) {
    const b = BOX[kind === "simge" ? "mark" : "word"], s = svg(b.join(" "), draw(ink, dot), b[2] * 10, b[3] * 10);
    await save(`brand/logo/gren-${kind}-${n}.svg`, s); await save(`brand/logo/gren-${kind}-${n}.png`, await sharp(Buffer.from(s)).png().toBuffer());
  }
await save("brand/profil/profil-sari.png", await png(icon(YEL, INK, INK, 0.52), 1080));
await save("brand/profil/profil-siyah.png", await sharp(Buffer.from(icon("#0a0a0b", "#fff", YEL, 0.52))).resize(1080).removeAlpha().png().toBuffer());
await save("brand/uygulama/app-store-1024.png", await sharp(await png(icon(YEL, INK, INK, 0.62), 1024)).removeAlpha().png().toBuffer());
await save("brand/uygulama/google-play-512.png", await png(icon(YEL, INK, INK, 0.62), 512));
await save("app/icon.svg", icon(YEL, INK, INK, 0.76, 0.22));
await save("app/apple-icon.png", await png(icon(YEL, INK, INK, 0.62), 180));
for (const n of [192, 512]) await save(`public/icon-${n}.png`, await png(icon(YEL, INK, INK, 0.62), n));
await save("public/icon-maskable.png", await png(icon(YEL, INK, INK, 0.5), 512));

// Önce `npm run build`: yalnızca ana yazı tipinin (Inter) parçaları alınır, el yazısı karışmaz.
const fonts = [], stat = join(root, ".next/static");
for (const f of await readdir(stat, { recursive: true })) if (f.endsWith(".css"))
  for (const [face] of (await readFile(join(stat, f), "utf8")).matchAll(/@font-face\s*{[^}]*}/g))
    if (/font-family:\s*["']?Inter["']?\s*;/.test(face)) { const u = join(stat, "media", face.match(/([^/"')]+\.woff2)/)[1]); if (!fonts.includes(u)) fonts.push(u); }
if (!fonts.length) throw new Error("Yazı tipi yok: önce npm run build");
let left = 0;
const reel = join(tmpdir(), "gren-video"), run = promisify(execFile);
// Kareleri ve sesi tek dosyada birleştirir.
async function video(l) {
  const d = join(reel, l); await mkdir(join(root, "brand/video"), { recursive: true });
  await run("ffmpeg", ["-y", "-v", "error", "-framerate", "30", "-i", join(d, "%04d.jpg"), "-i", join(d, "ses.wav"), "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", join(root, `brand/video/tanitim-${l}.mp4`)]);
}
createServer(async (q, r) => {
  const u = decodeURIComponent(q.url.slice(1).split("?")[0]);
  try {
    if (q.method === "POST") {
      const m = /^video\/(tr|en)\/(\d{4}\.jpg|ses\.wav|bitti)$/.exec(u);
      if (m) {
        if (m[2] === "bitti") { await video(m[1]); console.log("video", m[1]); return r.end("ok"); }
        const b = []; for await (const c of q) b.push(c);
        await mkdir(join(reel, m[1]), { recursive: true }); await writeFile(join(reel, m[1], m[2]), Buffer.concat(b)); return r.end("ok");
      }
      // Yalnızca aşağıdaki üç klasöre, düz dosya adlarıyla yazar.
      if (!/^(brand\/(kapak|gonderi|story)\/[\w-]+\.(png|jpg)|app\/\((en|tr|room)\)\/opengraph-image\.jpg)$/.test(u)) throw new Error("path");
      const b = []; for await (const c of q) b.push(c);
      await save(u, Buffer.concat(b)); console.log(++left, u); return r.end("ok");
    }
    if (u === "video") return r.setHeader("content-type", "text/html; charset=utf-8"), r.end(await readFile(join(root, "brand/video.html")));
    if (!u) return r.setHeader("content-type", "text/html; charset=utf-8"), r.end(await readFile(join(root, "brand/kit.html")));
    if (/^font\d+$/.test(u)) return r.setHeader("content-type", "font/woff2"), r.end(await readFile(fonts[+u.slice(4)]));
    if (u === "fonts") return r.end(String(fonts.length));
    if (/^lib\/\w+$/.test(u)) return r.setHeader("content-type", "text/javascript; charset=utf-8"), r.end(stripTypeScriptTypes(await readFile(join(root, u + ".ts"), "utf8")));
    r.statusCode = 404; r.end();
  } catch (e) { r.statusCode = 400; r.end(String(e)); }
}).listen(4599, "127.0.0.1", () => console.log("http://localhost:4599"));
