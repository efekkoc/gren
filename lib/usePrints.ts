"use client";
import { useEffect, useRef, useState } from "react";
import type { Info } from "@/components/Party";
import { open } from "./crypto";
import { getImage, Offline, type Shot } from "./store";
type Made = { url: string; blob: Blob; ar: number };
export type Print = Info & Made & { at: number; rollId: string };

// Fotoğraflar yalnızca gerçekten gösterilecekken (on) indirilip çözülür. Sonradan gelen kare için hepsi baştan yüklenmez.
export function usePrints(shots: Shot[], infos: Info[], k: CryptoKey, on: boolean) {
  const made = useRef(new Map<string, Made | null>());
  const [prints, setPrints] = useState<Print[] | null>(null);
  const [bad, setBad] = useState(0);
  const [got, setGot] = useState(0);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const m = made.current;
    return () => { m.forEach((x) => x && URL.revokeObjectURL(x.url)); m.clear(); };
  }, [on]);
  useEffect(() => {
    if (!on) return setPrints(null);
    const m = made.current, todo = shots.filter((s) => !m.has(s.id));
    let dead = false, off = false, retry: ReturnType<typeof setTimeout> | undefined;
    async function work() {
      for (let s = todo.shift(); s && !dead && !off; s = todo.shift()) {
        let x: Made | null = null;
        try {
          const blob = new Blob([await open(k, await getImage(s), `${s.rollId}/${s.id}/image`)], { type: "image/jpeg" });
          const b = await createImageBitmap(blob);
          x = { blob, ar: b.width / b.height, url: "" };
          b.close();
        } catch (e) { if (e instanceof Offline) { off = true; return; } }
        if (dead) return;
        if (x) x.url = URL.createObjectURL(x.blob);
        m.set(s.id, x); setGot(m.size);
      }
    }
    void Promise.all([work(), work(), work(), work()]).then(() => {
      if (dead) return;
      const out = shots.flatMap((s) => { const x = m.get(s.id), info = infos.find((i) => i.id === s.id); return x && info ? [{ ...info, ...x, at: s.at, rollId: s.rollId }] : []; });
      if (off) retry = setTimeout(() => setTurn((n) => n + 1), 4000); // bağlantı gelince kaldığı yerden sürer
      if (!off || out.length) setPrints(out);
      setBad(off ? 0 : shots.length - out.length);
      const live = new Set(shots.map((s) => s.id));
      m.forEach((x, id) => { if (!live.has(id)) { if (x) URL.revokeObjectURL(x.url); m.delete(id); } });
    });
    return () => { dead = true; clearTimeout(retry); };
  }, [shots, infos, k, on, turn]);
  return { prints, bad, got };
}
