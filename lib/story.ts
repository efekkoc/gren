import { drawLogo } from "./logo";
import { drawMarks } from "./themes";
// 1080x1920 paylaşım kartları. Tamamen cihazda çizilir.
export type Kind = "single" | "strip" | "sheet" | "recap";
export type Recap = { big: [string, string][]; rows: [string, string][] };
export type Bg = "dark" | "light" | "photo";
export const LIMIT: Record<Kind, number> = { single: 1, strip: 4, sheet: 12, recap: 3 };
type C = CanvasRenderingContext2D;
export const FONT = '-apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif';

export function cover(c: C, im: ImageBitmap, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
  c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
}
export function fitText(c: C, s: string, max: number, size: number, weight = 700, font = FONT) {
  do c.font = `${weight} ${size}px ${font}`; while (c.measureText(s).width > max && (size -= 4) > 28);
}

/** El yazısını yükler ve canvas'ta kullanılacak adını verir. */
export async function handFont() {
  const f = getComputedStyle(document.documentElement).getPropertyValue("--hand").trim() || FONT;
  try { await document.fonts.load(`600 40px ${f}`, "aşğİı"); } catch {}
  return f;
}

export function drawStory(cv: HTMLCanvasElement, kind: Kind, bg: Bg, ims: ImageBitmap[], title: string, date: string, extra: { note?: string; hand: string; recap: Recap }) {
  const W = (cv.width = 1080), H = (cv.height = 1920), c = cv.getContext("2d")!;
  const ink = bg === "light" ? "#1d1d1f" : "#fff";
  c.fillStyle = bg === "light" ? "#f5f5f7" : "#0a0a0b"; c.fillRect(0, 0, W, H);
  if (!ims.length) return;
  if (bg === "photo") {
    const t = document.createElement("canvas"); t.width = 18; t.height = 32;
    cover(t.getContext("2d")!, ims[0], 0, 0, 18, 32);
    c.imageSmoothingQuality = "high"; c.drawImage(t, 0, 0, W, H);
    c.fillStyle = "#00000059"; c.fillRect(0, 0, W, H);
  }
  c.textAlign = "center";
  const shadow = (on: boolean) => { c.shadowColor = on ? "#00000066" : "#0000"; c.shadowBlur = on ? 60 : 0; c.shadowOffsetY = on ? 24 : 0; };

  if (kind === "single") {
    const im = ims[0], tall = im.height > im.width, w = tall ? 760 : 900, h = tall ? 1013 : 675, pad = 38, foot = 150;
    c.save(); c.translate(W / 2, 830); c.rotate(-0.025);
    shadow(true); c.fillStyle = "#fffdf8"; c.fillRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad + foot); shadow(false);
    cover(c, im, -w / 2, -h / 2, w, h);
    c.fillStyle = "#1d1d1f"; if (extra.note) fitText(c, extra.note, w - 40, 84, 600, extra.hand); else fitText(c, title, w - 40, 50, 600);
    c.fillText(extra.note ?? title, 0, h / 2 + 94);
    c.restore();
  } else if (kind === "strip") {
    const n = ims.length, h = 330, w = 440, top = 800 - (n * (h + 22)) / 2, x = W / 2 - w / 2;
    shadow(true); c.fillStyle = "#17100d"; c.fillRect(x - 84, top - 50, w + 168, n * (h + 22) + 78); shadow(false);
    c.fillStyle = bg === "light" ? "#f5f5f7" : "#e9e2dc";
    for (let y = top - 34; y < top + n * (h + 22) + 10; y += 46) for (const q of [x - 62, x + w + 34]) { c.beginPath(); c.roundRect(q, y, 28, 24, 6); c.fill(); }
    ims.forEach((im, i) => cover(c, im, x, top + i * (h + 22), w, h));
  } else if (kind === "recap") {
    const n = ims.length, w = n === 1 ? 700 : 520, h = w * 0.75, spots = n === 1 ? [[0, 0, -0.03]] : n === 2 ? [[-210, 0, -0.08], [210, 20, 0.07]] : [[-255, 30, -0.13], [255, 30, 0.12], [0, -10, -0.02]];
    ims.forEach((im, i) => {
      const [x, y, a] = spots[i];
      c.save(); c.translate(W / 2 + x, 430 + y); c.rotate(a);
      shadow(true); c.fillStyle = "#fffdf8"; c.fillRect(-w / 2 - 22, -h / 2 - 22, w + 44, h + 88); shadow(false);
      cover(c, im, -w / 2, -h / 2, w, h); c.restore();
    });
    c.fillStyle = ink; fitText(c, title, 920, 88); c.fillText(title, W / 2, 890);
    c.font = `500 36px ${FONT}`; c.globalAlpha = 0.75; c.fillText(date, W / 2, 950); c.globalAlpha = 1;
    const col = 900 / extra.recap.big.length;
    extra.recap.big.forEach(([v, l], i) => {
      const x = 90 + col * (i + 0.5);
      c.font = `700 150px ${FONT}`; c.fillText(v, x, 1140);
      c.font = `550 38px ${FONT}`; c.globalAlpha = 0.75; c.fillText(l, x, 1198); c.globalAlpha = 1;
    });
    extra.recap.rows.slice(0, 4).forEach(([l, v], i) => {
      const y = 1330 + i * 98;
      c.globalAlpha = 0.18; c.fillRect(90, y - 62, 900, 2); c.globalAlpha = 0.75;
      c.textAlign = "left"; c.font = `500 40px ${FONT}`; c.fillText(l, 90, y);
      c.globalAlpha = 1; c.textAlign = "right"; fitText(c, v, 480, 44); c.fillText(v, 990, y);
    });
    c.textAlign = "center";
  } else {
    const col = ims.length > 4 ? 3 : 2, w = (W - 120 - (col - 1) * 20) / col, h = w * 0.75, rows = Math.ceil(ims.length / col), top = 800 - (rows * (h + 62)) / 2;
    c.textAlign = "left";
    ims.forEach((im, i) => {
      const x = 60 + (i % col) * (w + 20), y = top + Math.floor(i / col) * (h + 62);
      c.fillStyle = "#17100d"; c.fillRect(x - 6, y - 6, w + 12, h + 50);
      cover(c, im, x, y, w, h);
      c.fillStyle = "#ff9a4d"; c.font = "600 24px ui-monospace, monospace"; c.fillText(`${i + 1}  GREN`, x + 8, y + h + 32);
    });
    c.textAlign = "center";
  }
  c.fillStyle = ink;
  if (kind === "recap") return drawLogo(c, W / 2, 1745, 70, ink);
  if (kind !== "single" || extra.note) { fitText(c, title, 920, 72); c.fillText(title, W / 2, 1620); }
  c.font = `500 36px ${FONT}`; c.globalAlpha = 0.75; c.fillText(date, W / 2, kind === "single" && !extra.note ? 1620 : 1682); c.globalAlpha = 1;
  drawLogo(c, W / 2, 1735, 70, ink);
}

export function drawInvite(cv: HTMLCanvasElement, qr: HTMLCanvasElement, title: string, line: string, color: string, ink: string, kind?: string) {
  const W = (cv.width = 1080), H = (cv.height = 1440), c = cv.getContext("2d")!;
  c.fillStyle = color; c.fillRect(0, 0, W, H); drawMarks(c, kind, ink, ink === "#ffffff" ? "#f0c75e" : "#ffffff");
  c.fillStyle = "#fff"; c.beginPath(); c.roundRect(190, 400, 700, 700, 56); c.fill();
  c.imageSmoothingEnabled = false; c.drawImage(qr, 235, 445, 610, 610);
  c.fillStyle = ink; c.textAlign = "center";
  fitText(c, title, 900, 104); c.fillText(title, W / 2, 250);
  c.font = `550 44px ${FONT}`; c.fillText(line, W / 2, 1200);
  drawLogo(c, W / 2, 1275, 84, ink);
}

/** A5 masa kartı, 300 dpi. */
export function drawTable(cv: HTMLCanvasElement, qr: HTMLCanvasElement, title: string, steps: string[], color: string, ink: string, kind?: string) {
  const W = (cv.width = 1748), H = (cv.height = 2480), c = cv.getContext("2d")!;
  c.fillStyle = color; c.fillRect(0, 0, W, H); drawMarks(c, kind, ink, ink === "#ffffff" ? "#f0c75e" : "#ffffff");
  c.fillStyle = ink; c.textAlign = "center";
  fitText(c, title, 1480, 168); c.fillText(title, W / 2, 350);
  c.fillStyle = "#fff"; c.beginPath(); c.roundRect(374, 480, 1000, 1000, 80); c.fill();
  c.imageSmoothingEnabled = false; c.drawImage(qr, 434, 540, 880, 880);
  c.textAlign = "left"; c.font = `650 72px ${FONT}`;
  const wide = Math.max(...steps.map((s) => c.measureText(s).width)) + 130, x = (W - wide) / 2;
  steps.forEach((s, i) => {
    const y = 1660 + i * 140;
    c.fillStyle = ink; c.beginPath(); c.arc(x + 44, y - 24, 44, 0, 7); c.fill();
    c.fillStyle = color; c.textAlign = "center"; c.font = `700 52px ${FONT}`; c.fillText(`${i + 1}`, x + 44, y - 5);
    c.fillStyle = ink; c.textAlign = "left"; c.font = `650 72px ${FONT}`; c.fillText(s, x + 130, y);
  });
  drawLogo(c, W / 2, 2160, 150, ink);
}
