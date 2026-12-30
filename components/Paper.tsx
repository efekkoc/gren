"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Sheet from "./Sheet";
import { download } from "@/lib/device";
import type { Words } from "@/lib/i18n";
import { drawPage, makePages, PER, toPdf, type Size } from "@/lib/paper";
import { handFont } from "@/lib/story";
import type { Print } from "@/lib/usePrints";

/** Seçilen kareleri A4 sayfalara dizer; yazdırır ya da PDF olarak indirir. */
export default function Paper({ t, list, start, onClose }: { t: Words; list: Print[]; start: string[]; onClose: () => void }) {
  const s = t.paper, cv = useRef<HTMLCanvasElement>(null), sheet = useRef<HTMLElement>(undefined), urls = useRef<string[]>([]);
  const [size, setSize] = useState<Size>("mini");
  const [ids, setIds] = useState(start);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(0);
  const [fail, setFail] = useState(false);
  const items = useMemo(() => list.filter((p) => ids.includes(p.id)).map((p) => ({ blob: p.blob, text: p.note ?? p.mission ?? p.by, hand: !!p.note })), [list, ids]);
  const pages = Math.ceil(items.length / PER[size]), now = Math.min(page, Math.max(0, pages - 1));

  useEffect(() => {
    let dead = false;
    (async () => {
      const off = document.createElement("canvas");
      await drawPage(off, items.slice(now * PER[size], (now + 1) * PER[size]), size, await handFont(), 744);
      const c = cv.current;
      if (dead || !c) return;
      c.width = off.width; c.height = off.height; c.getContext("2d")!.drawImage(off, 0, 0);
    })().catch(() => {});
    return () => { dead = true; };
  }, [items, size, now]);

  function clear() { sheet.current?.remove(); sheet.current = undefined; urls.current.forEach((u) => URL.revokeObjectURL(u)); urls.current = []; }
  useEffect(() => clear, []);

  async function run(how: "print" | "pdf") {
    setFail(false); setBusy(1);
    try {
      const out = await makePages(items, size, await handFont(), (n) => setBusy(Math.min(n + 1, pages)));
      if (how === "pdf") return download(toPdf(out), "gren.pdf");
      clear();
      const box = document.createElement("div"); box.className = "paper";
      box.innerHTML = "<style>@page{size:A4;margin:0}</style>";
      const ims = out.map((b) => { const im = new Image(); im.src = URL.createObjectURL(b); urls.current.push(im.src); box.append(im); return im; });
      document.body.append(box); sheet.current = box;
      await Promise.all(ims.map((im) => im.decode()));
      window.print();
    } catch { setFail(true); } finally { setBusy(0); }
  }

  return (
    <Sheet onClose={onClose} closeLabel={t.room.close} label={s.h} wide>
      <div className="story a4">
        <div>
          <canvas ref={cv} role="img" aria-label={s.preview} />
          {pages > 1 && <div className="pager"><button className="round" onClick={() => setPage(now - 1)} disabled={!now} aria-label={t.room.prev}>‹</button><span>{s.page(now + 1, pages)}</span><button className="round" onClick={() => setPage(now + 1)} disabled={now === pages - 1} aria-label={t.room.next}>›</button></div>}
        </div>
        <div>
          <h2>{s.h}</h2>
          <h3>{s.size}</h3>
          <div className="pick three" role="group">{(["mini", "mid", "big"] as Size[]).map((k) => <label key={k}><input type="radio" name="size" checked={size === k} onChange={() => { setSize(k); setPage(0); }} /><span><b>{s[k]}</b><small>{s.per(PER[k])}</small></span></label>)}</div>
          <div className="pickhead"><h3>{s.photos(ids.length)}</h3><button className="link" onClick={() => setIds(ids.length === list.length ? [] : list.map((p) => p.id))}>{ids.length === list.length ? s.none : s.all}</button></div>
          <div className="thumbs">{list.map((p, i) => <button key={p.id} aria-pressed={ids.includes(p.id)} aria-label={t.room.alt(p.by, i + 1)} onClick={() => setIds(ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id])}><img src={p.url} alt="" /></button>)}</div>
          {items.length > 0 ? <div className="two"><button className="btn" onClick={() => run("print")} disabled={!!busy}>{s.print}</button><button className="btn glass" onClick={() => run("pdf")} disabled={!!busy}>{s.pdf}</button></div> : <p>{t.story.none}</p>}
          <p role="status" className="sub">{busy ? s.busy(busy, pages) : fail ? s.fail : s.tip}</p>
        </div>
      </div>
    </Sheet>
  );
}
