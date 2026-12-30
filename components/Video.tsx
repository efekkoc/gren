"use client";
import { useEffect, useRef, useState } from "react";
import Sheet from "./Sheet";
import { shareOrSave } from "@/lib/device";
import type { Words } from "@/lib/i18n";
import { LIMIT, recordNight } from "@/lib/night";
import type { Print } from "@/lib/usePrints";

/** Favoriler önce; kalan yer geceye eşit yayılan karelerle dolar. */
function choose(list: Print[], favs: string[]) {
  const liked = list.filter((p) => favs.includes(p.id)).slice(0, LIMIT), rest = list.filter((p) => !liked.includes(p)), n = Math.min(LIMIT - liked.length, rest.length);
  return [...liked, ...Array.from({ length: n }, (_, i) => rest[Math.floor((i * rest.length) / n)])].sort((a, b) => a.at - b.at);
}
export default function Video({ t, list, favs, title, date, onClose }: { t: Words; list: Print[]; favs: string[]; title: string; date: string; onClose: () => void }) {
  const v = t.video, cv = useRef<HTMLCanvasElement>(null), clips = useRef(choose(list, favs));
  const [p, setP] = useState(0);
  const [out, setOut] = useState<{ blob: Blob; url: string } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    const stop = new AbortController(); let url = "";
    recordNight(cv.current!, clips.current.map((x) => ({ blob: x.blob, by: x.by, note: x.note ?? x.mission, hand: !!x.note })), title, date, setP, stop.signal)
      .then((blob) => { if (!stop.signal.aborted) setOut({ blob, url: (url = URL.createObjectURL(blob)) }); })
      .catch(() => { if (!stop.signal.aborted) setErr(true); });
    return () => { stop.abort(); if (url) URL.revokeObjectURL(url); };
  }, [title, date]);
  return (
    <Sheet onClose={onClose} closeLabel={t.room.close} label={v.h}>
      <div className="nightvid">
        <h2>{v.h}</h2>
        {out ? <video src={out.url} controls autoPlay muted loop playsInline /> : <canvas ref={cv} aria-hidden="true" />}
        {err ? <p role="alert">{v.err}</p> : out
          ? <><p>{v.done}</p><button className="btn" onClick={() => void shareOrSave(out.blob, `gren.${out.blob.type.endsWith("mp4") ? "mp4" : "webm"}`)}>{v.save}</button></>
          : <><progress max={1} value={p} aria-label={v.busy} /><p>{v.busy}</p></>}
      </div>
    </Sheet>
  );
}
