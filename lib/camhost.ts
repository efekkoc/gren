import type { Cam, CamOpt } from "./cam3d";
type Opt = Omit<CamOpt, "w" | "h" | "dpr">;
/** Kamerayı ayrı kolda açar; tarayıcı bunu bilmiyorsa sayfanın içinde kurar. */
export async function openCam(canvas: () => HTMLCanvasElement, o: Opt): Promise<Cam> {
  const cv = canvas(), opt: CamOpt = { ...o, w: cv.clientWidth, h: cv.clientHeight, dpr: devicePixelRatio };
  if ("transferControlToOffscreen" in cv && typeof Worker !== "undefined") {
    const w = new Worker(new URL("./cam.worker.ts", import.meta.url), { type: "module" });
    const ok = await new Promise<boolean>((done) => {
      const t = setTimeout(() => done(false), 12_000), end = (v: boolean) => { clearTimeout(t); done(v); };
      w.onmessage = (e) => end(e.data === "ok"); w.onerror = () => end(false);
      try { const off = cv.transferControlToOffscreen(); w.postMessage({ canvas: off, opt }, [off]); } catch { end(false); }
    });
    if (ok) {
      const say = (k: keyof Cam) => (...a: unknown[]) => w.postMessage([k, a]);
      return { fire: say("fire"), count: say("count"), look: say("look"), scroll: say("scroll"), feed: say("feed"), spin: say("spin"), drop: say("drop"), size: say("size"), show: say("show"), end: () => w.terminate() };
    }
    w.terminate();
  }
  return (await import("./cam3d")).makeCam(canvas(), opt);
}
/** Kamerayı bir kutuya yerleştirir: çevirme, dokunma, boyut ve görünürlük burada izlenir. */
export async function mountCam(slot: HTMLElement, o: Opt, on: { tap: () => void; scroll?: () => number }): Promise<{ cam: Cam; off: () => void }> {
  const c = await openCam(() => { slot.replaceChildren(); return slot.appendChild(document.createElement("canvas")); }, o);
  let seen = true, from: { x: number; y: number; px: number; py: number; moved: boolean } | null = null;
  const show = () => c.show(seen && !document.hidden), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; show(); }), ro = new ResizeObserver(() => c.size(slot.clientWidth, slot.clientHeight, devicePixelRatio));
  // Kameranın kapladığı alan; çevresindeki boşluk sayfaya aittir.
  const hit = (e: PointerEvent) => { const r = slot.getBoundingClientRect(), u = r.height / 3.8; return Math.abs(e.clientX - r.left - r.width / 2) < u * 2 && Math.abs(e.clientY - r.top - r.height / 2) < u * 1.5; };
  const move = (e: PointerEvent) => {
    if (from) { const dx = e.clientX - from.px, dy = e.clientY - from.py; if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) from.moved = true; if (from.moved) c.spin(dx, dy); from.px = e.clientX; from.py = e.clientY; }
    else if (seen && e.pointerType === "mouse") { c.look((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); slot.style.cursor = hit(e) ? "grab" : ""; }
  };
  const down = (e: PointerEvent) => { if (!hit(e)) return; from = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: false }; slot.setPointerCapture(e.pointerId); };
  const up = (e: PointerEvent) => { if (!from) return; const tap = !from.moved && e.type === "pointerup"; from = null; c.drop(); if (tap) on.tap(); };
  const scroll = () => { if (seen && on.scroll) c.scroll(on.scroll()); };
  addEventListener("pointermove", move, { passive: true }); slot.addEventListener("pointerdown", down); slot.addEventListener("pointerup", up); slot.addEventListener("pointercancel", up); addEventListener("scroll", scroll, { passive: true }); document.addEventListener("visibilitychange", show);
  io.observe(slot); ro.observe(slot); scroll(); show();
  return { cam: c, off: () => { io.disconnect(); ro.disconnect(); removeEventListener("pointermove", move); removeEventListener("scroll", scroll); document.removeEventListener("visibilitychange", show); slot.removeEventListener("pointerdown", down); slot.removeEventListener("pointerup", up); slot.removeEventListener("pointercancel", up); c.end(); } };
}
