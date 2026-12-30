"use client";
import { useMemo, useState } from "react";
import Viewer from "./Viewer";
import type { Info } from "./Party";
import { deviceId } from "@/lib/device";
import type { Lang, Words } from "@/lib/i18n";
import type { Shot } from "@/lib/store";
import { usePrints } from "@/lib/usePrints";

// Rulo açılmadan bakma: kapalı gelir, isteyen açar.
export default function Peek({ t, lang, shots, infos, k, all, host, refresh }: { t: Words; lang: Lang; shots: Shot[]; infos: Info[]; k: CryptoKey; all: boolean; host: boolean; name: string; refresh: () => Promise<void> }) {
  const [on, setOn] = useState(false);
  const [at, setAt] = useState<string | null>(null);
  const list = useMemo(() => (all ? shots : shots.filter((s) => s.guest === deviceId(s.rollId))), [shots, all]);
  const { prints } = usePrints(list, infos, k, on);
  if (!list.length) return null;
  return (
    <div className="card">
      <div className="row"><h2>{all ? t.peek.live : t.peek.mine}</h2>{on && <button className="link" onClick={() => setOn(false)}>{t.peek.hide}</button>}</div>
      {!on ? <><p>{t.peek.hint}</p><button className="btn ghost full" onClick={() => setOn(true)}>{t.peek.show(list.length)}</button></>
        : !prints ? <p>{t.room.dev}</p>
        : <div className="peek">{prints.map((p, i) => <button key={p.id} onClick={() => setAt(p.id)}><img src={p.url} alt={t.room.alt(p.by, i + 1)} /></button>)}</div>}
      {at && prints && <Viewer {...{ t, lang, host, refresh }} list={prints} id={at} onId={setAt} />}
    </div>
  );
}
