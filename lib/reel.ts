// Rulo açılırken kameradan çıkan film: hangi kareler görünür, ne zaman çıkar, negatifi nasıl olur.
import type { Print } from "./usePrints";
export const MAX = 10;
/** Herkesten sırayla birer kare; sonra çekildikleri saate göre dizilir. */
export function picks(list: Print[]) {
  const by = new Map<string, Print[]>(), out: Print[] = [];
  for (const p of list) by.set(p.guest, [...(by.get(p.guest) ?? []), p]);
  const rows = [...by.values()];
  while (out.length < Math.min(MAX, list.length)) for (const r of rows) { const p = r.splice(Math.floor(r.length / 2), 1)[0]; if (p && out.length < MAX) out.push(p); }
  return out.sort((a, b) => a.at - b.at);
}
/** Her karenin çıkış süresi (ms): ilk ve son kare ağır, aradakiler hızlı. */
export const steps = (n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? 1300 : i === n - 1 ? 1250 : Math.max(820, 1150 - i * 90)));
/** Fotoğrafı ve turuncu negatifini aynı boyda çizer. */
export async function expose(blob: Blob, pos: HTMLCanvasElement, neg: HTMLCanvasElement, glow: HTMLCanvasElement) {
  const b = await createImageBitmap(blob), W = Math.round(pos.clientWidth * Math.min(2, devicePixelRatio)), H = Math.round(pos.clientHeight * Math.min(2, devicePixelRatio)), k = Math.max(W / b.width, H / b.height);
  pos.width = neg.width = W; pos.height = neg.height = H;
  pos.getContext("2d")!.drawImage(b, (W - b.width * k) / 2, (H - b.height * k) / 2, b.width * k, b.height * k);
  // Odaya vuran ışık: kare birkaç piksele küçültülüp adım adım büyütülür, köşesiz bir leke kalır.
  let small = document.createElement("canvas"); small.width = 6; small.height = 4; small.getContext("2d")!.drawImage(b, 0, 0, 6, 4); b.close();
  for (const w of [12, 24, 48, 96]) { const n = w === 96 ? glow : document.createElement("canvas"); n.width = w; n.height = (w * 2) / 3; const g = n.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(small, 0, 0, small.width, small.height, -w * 0.04, -w * 0.03, w * 1.08, (w * 2) / 3 + w * 0.06); small = n; }
  const c = neg.getContext("2d")!; c.drawImage(pos, 0, 0);
  c.globalCompositeOperation = "saturation"; c.fillStyle = "#808080"; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "difference"; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "multiply"; c.fillStyle = "#d8743a"; c.fillRect(0, 0, W, H);
}
