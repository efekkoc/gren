import { drawScene, type Scene } from "./scenes";

// Gri tonlu sahneyi koyudan açığa beş duraklı bir renk geçişine çevirir ve ince gren ekler.
export const TONES = {
  aksam: ["#0c1024", "#3b3160", "#b4657d", "#f5ad80", "#fff2de"],
  gunes: ["#1a0e09", "#6d3719", "#cf8040", "#f8c883", "#fff7e4"],
  gece: ["#050a16", "#123248", "#2f7b8d", "#a3d6d1", "#f5fffa"],
  siyah: ["#0a0a0b", "#414143", "#88888a", "#cfcfd1", "#fbfbfb"],
  deniz: ["#14263a", "#4b7791", "#9fc1cd", "#f4dfc6", "#fffaf0"],
};
export type Tone = keyof typeof TONES;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function toneScene(scene: Scene, tone: Tone, w: number, h: number, amount = 26) {
  const cv = drawScene(scene, w, h), c = cv.getContext("2d")!;
  const im = c.getImageData(0, 0, w, h), d = im.data, stops = TONES[tone].map(rgb);
  for (let i = 0; i < d.length; i += 4) {
    const f = (d[i] / 255) * 4, a = Math.min(3, Math.floor(f)), t = f - a;
    const n = (Math.random() + Math.random() - 1) * amount;
    for (let j = 0; j < 3; j++) d[i + j] = stops[a][j] + (stops[a + 1][j] - stops[a][j]) * t + n;
  }
  c.putImageData(im, 0, 0);
  return cv;
}

export type Look = "sade" | "gunes" | "vintage" | "gece" | "flas" | "pastel" | "siyah";
type Film = {
  sat: number; con: number; gain: number[]; lift: number[]; // renk eğrisi
  grain: number; vig: number; halo: number; aged?: boolean;
  css: string; // vizördeki canlı önizleme
  can: string; // kutunun rengi
};
export const FILMS: Record<Look, Film> = {
  sade: { sat: 1, con: 1, gain: [1, 1, 1], lift: [0, 0, 0], grain: 0, vig: 0, halo: 0, css: "none", can: "clear" }, // filtresiz: filmLook hiç dokunmaz
  gunes: { sat: 1.12, con: 1.05, gain: [1.06, 1, 0.86], lift: [10, 4, 6], grain: 30, vig: 0.6, halo: 0.35, css: "sepia(.22) saturate(1.25)", can: "butter" },
  vintage: { sat: 0.82, con: 0.96, gain: [1.06, 0.97, 0.78], lift: [26, 17, 26], grain: 38, vig: 0.95, halo: 0.3, aged: true, css: "sepia(.42) contrast(.85) saturate(.85) brightness(1.06)", can: "peach" },
  gece: { sat: 0.95, con: 1.12, gain: [0.88, 1.02, 1.08], lift: [0, 6, 18], grain: 40, vig: 0.8, halo: 0.6, css: "contrast(1.12) hue-rotate(-8deg) saturate(.95)", can: "teal" },
  flas: { sat: 1.15, con: 1.32, gain: [1.06, 1.02, 1.06], lift: [6, 2, 8], grain: 14, vig: 1.5, halo: 0.2, css: "contrast(1.3) saturate(1.2) brightness(1.05)", can: "lilac" },
  pastel: { sat: 0.7, con: 0.78, gain: [1.02, 1.03, 1], lift: [36, 38, 40], grain: 20, vig: 0.2, halo: 0.25, css: "contrast(.78) saturate(.72) brightness(1.14)", can: "sky" },
  siyah: { sat: 0, con: 1.3, gain: [1, 1, 1], lift: [0, 0, 0], grain: 42, vig: 0.8, halo: 0.15, css: "grayscale(1) contrast(1.25)", can: "graphite" },
};
export const LOOKS = Object.keys(FILMS) as Look[];

// Kareye seçilen filmin rengini, parlama halesini, grenini ve yaşını verir. Vizördeki css bunun hızlı bir taklidi.
export function filmLook(c: CanvasRenderingContext2D, look: Look, stamp?: string) {
  if (look === "sade") return; // renk, gren ve tarih eklenmez
  const { width: w, height: h } = c.canvas, f = FILMS[look];

  // Hale: parlak yerler küçültülüp büyütülerek yumuşar, kızıl bir ışık olarak geri eklenir.
  const sw = Math.max(8, Math.round(w / 22)), sh = Math.max(8, Math.round(h / 22));
  const small = document.createElement("canvas"); small.width = sw; small.height = sh;
  const s = small.getContext("2d")!;
  s.drawImage(c.canvas, 0, 0, sw, sh);
  const hi = s.getImageData(0, 0, sw, sh);
  for (let i = 0; i < hi.data.length; i += 4) {
    const k = Math.max(0, (hi.data[i] + hi.data[i + 1] + hi.data[i + 2]) / 3 - 165) / 90;
    hi.data[i] = 255 * k; hi.data[i + 1] = (f.sat ? 120 : 255) * k; hi.data[i + 2] = (f.sat ? 70 : 255) * k;
  }
  s.putImageData(hi, 0, 0);

  const im = c.getImageData(0, 0, w, h), d = im.data;
  for (let y = 0, i = 0; y < h; y++) {
    const dy = y / h - 0.5;
    for (let x = 0; x < w; x++, i += 4) {
      const dx = x / w - 0.5, l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      const v = 1 - (dx * dx + dy * dy) * f.vig;
      const n = (Math.random() + Math.random() - 1) * f.grain * (1 - Math.abs(l - 115) / 220);
      for (let j = 0; j < 3; j++) d[i + j] = ((l + (d[i + j] - l) * f.sat - 128) * f.con + 128) * f.gain[j] * v + f.lift[j] + n;
    }
  }
  c.putImageData(im, 0, 0);
  c.save();
  c.globalCompositeOperation = "screen"; c.globalAlpha = f.halo;
  c.imageSmoothingQuality = "high"; c.drawImage(small, 0, 0, w, h);
  if (f.aged) {
    // ışık sızıntısı, toz ve çizik: her karede başka yerde
    const left = Math.random() > 0.5, x = left ? 0 : w, y = h * Math.random(), g = c.createRadialGradient(x, y, 0, x, y, w * 0.55);
    g.addColorStop(0, "#ff7a2f"); g.addColorStop(0.45, "#c0362466"); g.addColorStop(1, "#0000");
    c.globalAlpha = 0.6; c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.5; c.strokeStyle = c.fillStyle = "#fff3dc"; c.lineWidth = w / 1300;
    for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h, (Math.random() * w) / 750, 0, 7); c.fill(); }
    for (let i = 0; i < 3; i++) { const q = Math.random() * w; c.beginPath(); c.moveTo(q, Math.random() * h * 0.5); c.lineTo(q + (Math.random() - 0.5) * w * 0.02, h * (0.5 + Math.random() * 0.5)); c.stroke(); }
  }
  c.restore();
  if (!stamp) return;
  const m = Math.min(w, h);
  c.font = `600 ${Math.round(m * 0.042)}px ui-monospace, monospace`;
  c.textAlign = "right"; c.fillStyle = "#ff9a4d"; c.shadowColor = "#ff5a00"; c.shadowBlur = m * 0.012;
  c.fillText(stamp, w - m * 0.06, h - m * 0.06);
  c.shadowBlur = 0;
}
