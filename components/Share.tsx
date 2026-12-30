"use client";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import Sheet from "./Sheet";
import { colorOf } from "./Can";
import { shareOrSave } from "@/lib/device";
import { drawInvite, drawTable } from "@/lib/story";
import type { Words } from "@/lib/i18n";

export default function Share({ t, name, color, kind, pass, fresh, onClose }: { t: Words; pass?: string; name: string; color?: string; kind?: string; fresh: boolean; onClose: () => void }) {
  const s = t.share, qr = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const [canSend, setCanSend] = useState(false);
  useEffect(() => {
    // QR cihazda çizilir; link hiçbir QR servisine gönderilmez.
    void QRCode.toCanvas(qr.current!, location.href, { width: 640, margin: 1, errorCorrectionLevel: "M", color: { dark: "#1d1d1f", light: "#ffffff" } });
    setCanSend(!!navigator.share);
  }, []);
  async function copy() {
    try { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { prompt(s.ask, location.href); }
  }
  function card() {
    const cv = document.createElement("canvas"), [bg, ink] = colorOf(color);
    drawInvite(cv, qr.current!, name, pass ? s.cardLock : s.cardP, bg, ink, kind);
    cv.toBlob((b) => b && void shareOrSave(b, "gren-qr.png"), "image/png");
  }
  function table() {
    const cv = document.createElement("canvas"), [bg, ink] = colorOf(color);
    drawTable(cv, qr.current!, name, pass ? [t.table.steps[0], t.table.locked, t.table.steps[2]] : t.table.steps, bg, ink, kind);
    cv.toBlob((b) => b && void shareOrSave(b, "gren-table.png"), "image/png");
  }
  return (
    <Sheet onClose={onClose} closeLabel={t.room.close} label={s.h}>
      <div className="share">
        <h2>{fresh ? s.ready : s.h}</h2>
        <div className="qr" style={{ background: colorOf(color)[0] }}><canvas ref={qr} role="img" aria-label={s.h} /></div>
        <p>{pass ? s.lockP : s.p}</p>
        {pass && <p className="pass"><span>{s.pass}</span><b>{pass}</b></p>}
        {canSend && <button className="btn" onClick={() => navigator.share({ title: name, url: location.href }).catch(() => {})}>{s.send}</button>}
        <div className="two"><button className="btn ghost" onClick={copy}>{copied ? s.copied : s.copy}</button><button className="btn ghost" onClick={card}>{s.card}</button></div>
        <button className="btn ghost" onClick={table}>{t.table.btn}</button>
      </div>
    </Sheet>
  );
}
