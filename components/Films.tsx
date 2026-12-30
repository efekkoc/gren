"use client";
import { useEffect, useRef, useState } from "react";
import Pic, { pic } from "./Pic";
import FilmPicker from "./FilmPicker";
import { download } from "@/lib/device";
import { filmLook, LOOKS, type Look } from "@/lib/grain";
import { T, type Lang } from "@/lib/i18n";
export default function Films({ lang }: { lang: Lang }) {
  const [look, setLook] = useState<Look>("vintage");
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [bad, setBad] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const t = T[lang], y = t.tryit;
  // Seçilen fotoğraf yalnızca bu sayfada işlenir, hiçbir yere gönderilmez.
  useEffect(() => {
    if (!photo || !cv.current) return;
    const k = Math.min(1, 1500 / Math.max(photo.width, photo.height)), c = cv.current.getContext("2d", { willReadFrequently: true })!;
    c.canvas.width = Math.round(photo.width * k); c.canvas.height = Math.round(photo.height * k);
    c.imageSmoothingQuality = "high"; c.drawImage(photo, 0, 0, c.canvas.width, c.canvas.height);
    filmLook(c, look);
  }, [photo, look]);
  async function pick(f?: File) {
    if (!f) return;
    try { setPhoto(await createImageBitmap(f)); setBad(false); } catch { setBad(true); }
  }
  return (
    <div className="films">
      {photo ? <canvas ref={cv} className="mine" role="img" aria-label={y.alt} /> : <Pic scene="bogaz" tone="aksam" look={look} tag="genis" label={t.phone.alt} />}
      <div className="films-bar" onPointerEnter={() => LOOKS.forEach((l) => { new Image().src = pic("bogaz", "aksam", l, "genis"); })}><FilmPicker t={t} look={look} onPick={setLook} /><p aria-live="polite">{t.about[look]}</p></div>
      <div className="tryit">
        <label className="btn"><input type="file" accept="image/*" className="sr" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />{photo ? y.again : y.go}</label>
        {photo && <><button className="btn ghost" onClick={() => cv.current!.toBlob((b) => b && download(b, `gren-${look}.jpg`), "image/jpeg", 0.92)}>{t.room.save}</button><button className="btn ghost" onClick={() => setPhoto(null)}>{y.back}</button></>}
        <p>{bad ? y.bad : y.p}</p>
      </div>
    </div>
  );
}
