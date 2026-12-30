"use client";
import Sheet from "./Sheet";
import { deviceId, download } from "@/lib/device";
import type { Look } from "@/lib/grain";
import type { Lang, Words } from "@/lib/i18n";
import { deleteShot } from "@/lib/store";
import type { Print } from "@/lib/usePrints";

export const clock = (at: number, lang: Lang) => new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(at);
export const fileName = (p: Print, n: number) => `gren-${n}-${p.by.replace(/[^\p{L}\p{N}]+/gu, "-")}.jpg`;
export default function Viewer({ t, lang, list, id, onId, host, refresh, children }: { t: Words; lang: Lang; list: Print[]; id: string; onId: (id: string | null) => void; host: boolean; refresh: () => Promise<void>; children?: (p: Print) => React.ReactNode }) {
  const r = t.room, i = list.findIndex((p) => p.id === id), p = list[i];
  if (!p) return null;
  const many = list.length > 1, move = (d: number) => onId(list[(i + d + list.length) % list.length].id);
  async function remove() {
    if (!confirm(r.rmAsk)) return;
    onId(null); await deleteShot(p.rollId, p.id); await refresh();
  }
  return (
    <Sheet onClose={() => onId(null)} closeLabel={r.close} label={r.alt(p.by, i + 1)} wide onKeyDown={(e) => { if (many && e.key === "ArrowRight") move(1); if (many && e.key === "ArrowLeft") move(-1); }}>
      <div className="viewer">
        <img src={p.url} alt={r.alt(p.by, i + 1)} />
        {p.note && <p className="hand">{p.note}</p>}
        {p.mission && <p className="tag">{t.m.now}: {p.mission}</p>}
        <div className="row">
          {many && <><button className="round" onClick={() => move(-1)} aria-label={r.prev}>‹</button><button className="round" onClick={() => move(1)} aria-label={r.next}>›</button></>}
          <span><b>{p.by}</b> {clock(p.at, lang)}, {t.looks[p.look as Look]}</span>
          {(host || p.guest === deviceId(p.rollId)) && <button className="link" onClick={remove}>{r.rm}</button>}
          <button className="link" onClick={() => download(p.blob, fileName(p, i + 1))}>{r.save}</button>
          {children?.(p)}
        </div>
      </div>
    </Sheet>
  );
}
