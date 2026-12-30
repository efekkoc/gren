import type { Color } from "@/components/Can";
// Etkinlik temaları: kutu rengi ve küçük işaretler. İşaretler 100x100 kutuda çizili; kutuda SVG, kartlarda canvas olur.
export type Mark = { fill?: string; line?: string };
const M = {
  balloon: { fill: "M50 8C70 8 82 24 82 42C82 62 66 76 54 79L58 87H42L46 79C34 76 18 62 18 42C18 24 30 8 50 8Z", line: "M50 87Q42 93 50 99" },
  hat: { fill: "M50 20L82 90Q50 100 18 90ZM50 4a9 9 0 1 0 .01 0Z" },
  burst: { line: Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, r = i % 2 ? 34 : 46, p = (k: number) => `${(50 + Math.cos(a) * k).toFixed(1)} ${(50 + Math.sin(a) * k).toFixed(1)}`; return `M${p(15)}L${p(r)}`; }).join("") },
  spark: { fill: "M50 5C54 38 62 46 95 50C62 54 54 62 50 95C46 62 38 54 5 50C38 46 46 38 50 5Z" },
  note: { fill: "M38 18L84 8V66A14 12 0 1 1 74 55V30L48 36V78A14 12 0 1 1 38 67Z" },
  heart: { fill: "M50 88S10 62 10 36A21 21 0 0 1 50 28A21 21 0 0 1 90 36C90 62 50 88 50 88Z" },
  rings: { line: "M62 52A24 24 0 1 1 14 52A24 24 0 1 1 62 52M86 52A24 24 0 1 1 38 52A24 24 0 1 1 86 52" },
  cap: { fill: "M50 18L98 40L50 62L2 40ZM24 56L50 68L76 56V74Q50 90 24 74Z", line: "M90 44V72" },
  sun: { fill: "M50 30a20 20 0 1 0 .01 0Z", line: Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, p = (k: number) => `${(50 + Math.cos(a) * k).toFixed(1)} ${(50 + Math.sin(a) * k).toFixed(1)}`; return `M${p(31)}L${p(44)}`; }).join("") },
  wave: { line: "M5 38Q20 23 35 38T65 38T95 38M5 62Q20 47 35 62T65 62T95 62" },
  lens: { fill: "M50 38a12 12 0 1 0 .01 0Z", line: "M50 14a36 36 0 1 0 .01 0Z" },
} satisfies Record<string, Mark>;

export const THEMES = {
  birthday: { color: "butter", marks: [M.balloon, M.hat] },
  newyear: { color: "graphite", marks: [M.burst, M.spark] },
  party: { color: "lilac", marks: [M.note, M.spark] },
  wedding: { color: "rose", marks: [M.rings, M.heart] },
  graduation: { color: "mint", marks: [M.cap, M.spark] },
  trip: { color: "peach", marks: [M.sun, M.wave] },
  other: { color: "sky", marks: [M.lens, M.spark] },
} as const satisfies Record<string, { color: Color; marks: readonly [Mark, Mark] }>;
export type Kind = keyof typeof THEMES;
export const themeOf = (k?: string) => (k && Object.hasOwn(THEMES, k) ? THEMES[k as Kind] : undefined);

/** Kartın boş kenarlarına tema işaretlerini serper; başlık, kod ve logo alanlarına girmez. */
export function drawMarks(c: CanvasRenderingContext2D, kind: string | undefined, ink: string, accent: string) {
  const th = themeOf(kind), { width: W, height: H } = c.canvas;
  if (!th) return;
  [[0.11, 0.055, 1.1], [0.37, 0.04, 0.6], [0.65, 0.047, 0.7], [0.89, 0.06, 1.1], [0.09, 0.27, 0.7], [0.1, 0.42, 1], [0.09, 0.56, 0.7], [0.91, 0.25, 0.8], [0.9, 0.4, 0.7], [0.91, 0.55, 1], [0.13, 0.9, 1.15], [0.87, 0.9, 1.15]].forEach(([x, y, k], i) => {
    const m: Mark = th.marks[i % 2], s = (W * 0.085 * k) / 100;
    c.save(); c.translate(W * x, H * y); c.rotate(((i * 37) % 50 - 25) / 90); c.scale(s, s); c.translate(-50, -50);
    c.fillStyle = c.strokeStyle = i % 3 === 1 ? accent : ink; c.lineWidth = 8; c.lineCap = "round";
    if (m.fill) c.fill(new Path2D(m.fill)); if (m.line) c.stroke(new Path2D(m.line));
    c.restore();
  });
}
