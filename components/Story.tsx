"use client";
import { useEffect, useRef, useState } from "react";
import Sheet from "./Sheet";
import { shareOrSave } from "@/lib/device";
import { drawStory, handFont, LIMIT, type Bg, type Kind, type Recap } from "@/lib/story";
import type { Words } from "@/lib/i18n";

export type Pic = { id: string; url: string; blob: Blob; note?: string };
export default function Story({ t, pics, first, kind: start = "single", recap, title, date, onClose }: { t: Words; pics: Pic[]; first: string; kind?: Kind; recap: Recap; title: string; date: string; onClose: () => void }) {
  const s = t.story, cv = useRef<HTMLCanvasElement>(null);
  const [kind, setKind] = useState<Kind>(start);
  const [bg, setBg] = useState<Bg>("photo");
  const [ids, setIds] = useState(() => [first, ...pics.map((p) => p.id).filter((i) => i !== first)].slice(0, LIMIT[start]));
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(!!navigator.canShare?.({ files: [new File([""], "a.jpg", { type: "image/jpeg" })] })), []);
  useEffect(() => {
    let dead = false;
    (async () => {
      const hand = await handFont();
      const ims = await Promise.all(ids.map((id) => createImageBitmap(pics.find((p) => p.id === id)!.blob)));
      if (!dead && cv.current) drawStory(cv.current, kind, bg, ims, title, date, { note: pics.find((p) => p.id === ids[0])?.note, hand, recap });
      ims.forEach((i) => i.close());
    })();
    return () => { dead = true; };
  }, [ids, kind, bg, pics, title, date, recap]);

  function change(k: Kind) {
    setKind(k);
    // şablon değişince boş kalan yerleri sıradaki karelerle doldur
    const rest = pics.map((p) => p.id).filter((i) => !ids.includes(i));
    setIds([...ids, ...rest].slice(0, LIMIT[k]));
  }
  function toggle(id: string) {
    if (kind === "single") return setIds([id]);
    setIds(ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id].slice(-LIMIT[kind]));
  }
  return (
    <Sheet onClose={onClose} closeLabel={t.room.close} label={s.h} wide>
      <div className="story">
        <canvas ref={cv} role="img" aria-label={s.h} />
        <div>
          <h2>{s.h}</h2>
          <div className="seg four" role="group">{(["single", "strip", "sheet", "recap"] as Kind[]).map((k) => <label key={k}><input type="radio" name="kind" checked={kind === k} onChange={() => change(k)} /><span>{s[k]}</span></label>)}</div>
          <h3>{s.bg}</h3>
          <div className="seg" role="group">{(["photo", "dark", "light"] as Bg[]).map((k) => <label key={k}><input type="radio" name="bg" checked={bg === k} onChange={() => setBg(k)} /><span>{s[k]}</span></label>)}</div>
          <h3>{s.pick}</h3>
          <div className="thumbs">{pics.map((p, i) => <button key={p.id} aria-pressed={ids.includes(p.id)} aria-label={`${i + 1}`} onClick={() => toggle(p.id)}><img src={p.url} alt="" /></button>)}</div>
          {ids.length ? <button className="btn" onClick={() => cv.current!.toBlob((b) => b && void shareOrSave(b, "gren-story.jpg"), "image/jpeg", 0.92)}>{canShare ? s.go : s.save}</button> : <p>{s.none}</p>}
        </div>
      </div>
    </Sheet>
  );
}
