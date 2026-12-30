// Gren logosu tek yerden: site, story kartları ve marka dosyaları aynı çizimi kullanır.
// g'nin yuvarlağı objektif, kuyruğu iki kenarı delikli film şeridi.
const hole = (x: number, y: number) => `M${x} ${y}h5v3.6h-5z`;
export const FILL = [
  "M46 9a27 27 0 1 0 0 54a27 27 0 0 0 0-54zM46 22a14 14 0 1 1 0 28a14 14 0 0 1 0-28z",
  "M60 9H77V65C77 81.5 66 92 49 92H15V74.5H49C56 74.5 60 71 60 65Z" + [19.5, 29.5, 39.5, 49.5].map((x) => hole(x, 77.2) + hole(x, 85.7)).join(""),
];
export const DOT = [46, 36, 6.5] as const;
/** [çizgi, kalınlık] */
export const REN: [string, number][] = [
  ["M99.5 63V9M99.5 36C99.5 22 107 16.5 121 16.5", 15],
  ["M173 36A20 20 0 1 0 167.1 50.1", 14], ["M138 36.5H180", 9.5],
  ["M199.5 63V9M199.5 34a17.5 17.5 0 0 1 35 0V63", 15],
];
export const BOX = { mark: [15, 9, 62, 83], word: [15, 9, 227, 83] } as const;

export const markSvg = (ink: string, dot = ink) =>
  FILL.map((d) => `<path fill="${ink}" fill-rule="evenodd" d="${d}"/>`).join("") + `<circle cx="${DOT[0]}" cy="${DOT[1]}" r="${DOT[2]}" fill="${dot}"/>`;
export const wordSvg = (ink: string, dot = ink) =>
  markSvg(ink, dot) + REN.map(([d, w]) => `<path fill="none" stroke="${ink}" stroke-width="${w}" d="${d}"/>`).join("");

/** Canvas'a logoyu yatayda ortalar; h, g'nin kuyruğu dahil yüksekliktir. */
export function drawLogo(c: CanvasRenderingContext2D, cx: number, top: number, h: number, ink: string, dot = ink, kind: keyof typeof BOX = "word") {
  const [x, y, w, bh] = BOX[kind], k = h / bh;
  c.save(); c.translate(cx - (w * k) / 2, top); c.scale(k, k); c.translate(-x, -y);
  c.fillStyle = c.strokeStyle = ink;
  FILL.forEach((d) => c.fill(new Path2D(d), "evenodd"));
  if (kind === "word") REN.forEach(([d, w]) => { c.lineWidth = w; c.stroke(new Path2D(d)); });
  c.fillStyle = dot; c.beginPath(); c.arc(DOT[0], DOT[1], DOT[2], 0, 7); c.fill();
  c.restore();
}
