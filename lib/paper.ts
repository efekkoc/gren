import { cover, fitText, FONT } from "./story";
// A4 baskı sayfaları: 300 dpi, tamamen cihazda çizilir. Ölçüler milimetredir.
export type Size = "big" | "mid" | "mini";
export type Item = { blob: Blob; text: string; hand: boolean };
export const PER: Record<Size, number> = { big: 2, mid: 4, mini: 9 };
const A4 = [210, 297], GRID = { big: [1, 2, 180, 135], mid: [2, 2, 96, 128], mini: [3, 3, 62, 86] } as const;

export async function drawPage(cv: HTMLCanvasElement, items: Item[], size: Size, hand: string, width = 2480) {
  const ims = await Promise.all(items.map((i) => createImageBitmap(i.blob)));
  const u = width / A4[0], c = ((cv.width = width), (cv.height = Math.round(A4[1] * u)), cv.getContext("2d")!);
  const [cols, rows, w, h] = GRID[size], gap = size === "big" ? 8 : 3;
  const left = (A4[0] - cols * w - (cols - 1) * gap) / 2, top = (A4[1] - rows * h - (rows - 1) * gap) / 2;
  c.imageSmoothingQuality = "high"; c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height);
  ims.forEach((im, i) => {
    const x = (left + (i % cols) * (w + gap)) * u, y = (top + Math.floor(i / cols) * (h + gap)) * u, W = w * u, H = h * u;
    c.save(); c.translate(x + W / 2, y + H / 2);
    if (size === "mini") {
      const pad = 4 * u, s = W - pad * 2, it = items[i];
      c.strokeStyle = "#c7c7cc"; c.lineWidth = 0.15 * u; c.strokeRect(-W / 2, -H / 2, W, H); // kesim çizgisi
      cover(c, im, -W / 2 + pad, -H / 2 + pad, s, s);
      c.fillStyle = "#1d1d1f"; c.textAlign = "center"; c.textBaseline = "middle";
      // yazı boyu önizlemede de aynı oranda kalsın diye 2480 birimlik ölçekte çizilir
      const k = width / 2480; c.scale(k, k);
      fitText(c, it.text, s / k, it.hand ? 92 : 62, 600, it.hand ? hand : FONT);
      c.fillText(it.text, 0, (H / 2 - (H - s - pad) / 2) / k, s / k);
    } else {
      // fotoğraf kâğıttaki yuvaya yan geliyorsa çevrilir, kırpılmaz
      const turn = im.width > im.height !== W > H;
      if (turn) c.rotate(Math.PI / 2);
      const a = turn ? H : W, b = turn ? W : H;
      cover(c, im, -a / 2, -b / 2, a, b);
    }
    c.restore(); im.close();
  });
}

export async function makePages(items: Item[], size: Size, hand: string, step: (n: number) => void) {
  const cv = document.createElement("canvas"), out: Blob[] = [];
  for (let i = 0; i < items.length; i += PER[size]) {
    await drawPage(cv, items.slice(i, i + PER[size]), size, hand);
    out.push(await new Promise<Blob>((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("page"))), "image/jpeg", 0.92)));
    step(out.length);
  }
  cv.width = cv.height = 0; // telefonda belleği hemen bırak
  return out;
}

/** Her sayfası tek JPEG olan en yalın PDF. */
export function toPdf(pages: Blob[], pw = 2480, ph = Math.round((A4[1] * 2480) / A4[0])) {
  const parts: (string | Blob)[] = [], at: number[] = [];
  let size = 0;
  const add = (p: string | Blob) => { parts.push(p); size += typeof p === "string" ? p.length : p.size; };
  const obj = (n: number, ...body: (string | Blob)[]) => { at[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add("\nendobj\n"); };
  add("%PDF-1.4\n");
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  const draw = "q 595.28 0 0 841.89 0 0 cm /I Do Q";
  pages.forEach((b, i) => {
    const n = 3 + i * 3;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
    obj(n + 1, `<</Type/XObject/Subtype/Image/Width ${pw}/Height ${ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.size}>>\nstream\n`, b, "\nendstream");
    obj(n + 2, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  });
  const start = size;
  add(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}
