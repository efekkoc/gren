"use client";
import { useEffect, useRef } from "react";
import type { Scene } from "@/lib/scenes";
import { filmLook, toneScene, type Look, type Tone } from "@/lib/grain";

// Çizimler sırayla yapılır; kaydırma sürerken ekranda olmayanlar bekler, sayfa takılmaz.
type Job = { el: Element; run: () => void };
const jobs = new Set<Job>();
let busy = false, moved = 0;
if (typeof window !== "undefined") addEventListener("scroll", () => { moved = performance.now(); }, { passive: true });
function next() {
  const seen = (j: Job) => { const r = j.el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const all = [...jobs], j = all.find(seen) ?? (performance.now() - moved > 200 ? all[0] : undefined);
  if (j) { jobs.delete(j); j.run(); }
  if (jobs.size) setTimeout(next, j ? 16 : 120); else busy = false;
}
function queue(j: Job) { jobs.add(j); if (!busy) { busy = true; setTimeout(next, 0); } }

export default function Grain({ scene, tone, look, label, stamp }: { scene: Scene; tone: Tone; look?: Look; label?: string; stamp?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    let lw = 0, lh = 0, job: Job | undefined;
    const ro = new ResizeObserver(([e]) => {
      const k = Math.min(devicePixelRatio, 2, 1300 / e.contentRect.width);
      const w = Math.round(e.contentRect.width * k), h = Math.round(e.contentRect.height * k);
      if (!w || !h || (w === lw && h === lh)) return;
      lw = w; lh = h; if (job) jobs.delete(job);
      queue(job = { el: cv, run: () => {
      cv.width = w; cv.height = h;
      const c = cv.getContext("2d", { willReadFrequently: true })!;
      c.drawImage(toneScene(scene, tone, w, h, look ? 0 : 26), 0, 0);
      if (look) filmLook(c, look, stamp);
      } });
    });
    ro.observe(cv);
    return () => { ro.disconnect(); if (job) jobs.delete(job); };
  }, [scene, tone, look, stamp]);
  return <canvas ref={ref} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
