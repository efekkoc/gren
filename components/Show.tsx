"use client";
import { useEffect, useRef, useState } from "react";
import { clock } from "./Viewer";
import type { Look } from "@/lib/grain";
import type { Lang, Words } from "@/lib/i18n";
import type { Print } from "@/lib/usePrints";

// Tam ekran gösterim. Süreyi ilerleme çubuğunun animasyonu tutar, duraklatınca ikisi birlikte durur.
export default function Show({ t, lang, list, title, onClose }: { t: Words; lang: Lang; list: Print[]; title: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const [stop, setStop] = useState(false);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.focus(); return () => d.close(); }, []);
  const go = (d: number) => {
    if (i + d >= list.length) return onClose();
    setI(Math.max(0, i + d));
  };
  const p = list[i];
  return (
    <dialog ref={ref} tabIndex={-1} className={stop ? "show stop" : "show"} aria-label={t.g.play} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
      <img className="haze" src={p.url} alt="" />
      <div className="frame" key={p.id}><img src={p.url} alt={t.room.alt(p.by, i + 1)} /></div>
      <button className="zone back" tabIndex={-1} onClick={() => go(-1)} aria-label={t.room.prev} />
      <button className="zone next" tabIndex={-1} onClick={() => go(1)} aria-label={t.room.next} />
      <div className="ticks">
        {list.length <= 30 ? list.map((x, n) => <u key={x.id}><i key={`${n === i}`} className={n < i ? "full" : n === i ? "run" : ""} onAnimationEnd={() => go(1)} /></u>)
          : <u><i key={i} className="run" onAnimationEnd={() => go(1)} /></u>}
      </div>
      <div className="show-top"><b>{title}</b><span>{i + 1}/{list.length}</span>
        <button className="round" onClick={() => setStop(!stop)} aria-label={stop ? t.g.resume : t.g.pause}>{stop ? <svg viewBox="0 0 24 24"><path d="M8 5.500v13l10.500-6.500z" /></svg> : <svg viewBox="0 0 24 24"><path d="M8.500 6v12M15.500 6v12" /></svg>}</button>
        <button className="round" onClick={onClose} aria-label={t.room.close}>×</button>
      </div>
      <div className="show-cap" key={`c${p.id}`}><strong>{p.by}</strong><span>{clock(p.at, lang)}, {t.looks[p.look as Look]}</span>{p.note && <b className="hand">{p.note}</b>}{p.mission && <em>{p.mission}</em>}</div>
    </dialog>
  );
}
