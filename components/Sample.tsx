"use client";
import { useEffect, useState } from "react";
import Can from "./Can";
import Gallery from "./Gallery";
import type { Info } from "./Party";
import { newKey, seal, sealJson } from "@/lib/crypto";
import { filmLook, toneScene, type Look, type Tone } from "@/lib/grain";
import { homePath, T, type Lang } from "@/lib/i18n";
import type { Scene } from "@/lib/scenes";
import type { Shot } from "@/lib/store";
import { stamp } from "@/lib/time";

// Örnek rulo: çizimler bu cihazda filme işlenir, gerçek galeriyle açılır. Depoya hiçbir şey yazılmaz.
const ID = "sample";
// [sahne, ton, film, kişi, dakika, dikey mi, görev]
const ROLL: [Scene, Tone, Look, number, number, boolean, number?][] = [
  ["bogaz", "aksam", "gunes", 0, 0, false], ["hediye", "aksam", "pastel", 1, 9, false], ["balon", "aksam", "pastel", 2, 14, true],
  ["masa", "gunes", "vintage", 3, 62, false, 2], ["kadeh", "aksam", "flas", 0, 68, true, 1], ["kedi", "gece", "gece", 4, 75, false, 3],
  ["pasta", "gunes", "gunes", 1, 131, false, 0], ["plak", "deniz", "vintage", 3, 139, false], ["ayakkabi", "aksam", "flas", 2, 146, false, 6],
  ["top", "gece", "gece", 4, 188, true], ["eller", "siyah", "siyah", 0, 193, false, 4], ["havai", "aksam", "flas", 1, 258, true],
  ["ates", "gunes", "vintage", 3, 312, false], ["kahve", "deniz", "gunes", 2, 735, false],
];
export default function Sample({ lang }: { lang: Lang }) {
  const t = T[lang], s = t.sample;
  const [data, setData] = useState<{ shots: Shot[]; infos: Info[]; k: CryptoKey } | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let dead = false;
    localStorage.removeItem(`gren:seen:${ID}`);
    (async () => {
      const { key } = await newKey(), shots: Shot[] = [], infos: Info[] = [];
      const start = new Date(); start.setDate(start.getDate() - 1); start.setHours(19, 42, 0, 0);
      for (const [i, [scene, tone, look, who, min, tall, m]] of ROLL.entries()) {
        const id = `s${i}`, at = +start + min * 6e4, cv = toneScene(scene, tone, tall ? 810 : 1080, tall ? 1080 : 810, 0);
        filmLook(cv.getContext("2d")!, look, stamp(at));
        const blob = await new Promise<Blob>((ok) => cv.toBlob((b) => ok(b!), "image/jpeg", 0.88));
        const info = { by: s.people[who], look, mission: m === undefined ? undefined : s.missions[m], note: s.notes[i] };
        shots.push({ id, rollId: ID, guest: `p${who}`, at, info: await sealJson(key, info, `${ID}/${id}/info`), image: await seal(key, await blob.arrayBuffer(), `${ID}/${id}/image`) });
        infos.push({ ...info, id, guest: `p${who}` });
        if (dead) return;
        setN(i + 1); await new Promise((ok) => setTimeout(ok));
      }
      setData({ shots, infos, k: key });
    })();
    return () => { dead = true; };
  }, [s]);
  return (
    <main className="room">
      <nav><a href={homePath(lang)} className="back">‹ gren</a><a className="btn mini" href={`${homePath(lang)}#start`}>{t.nav.start}</a></nav>
      <p className="note sample-note">{s.note}</p>
      {data ? <Gallery {...data} id={ID} host={false} name={s.name} color="butter" kind="birthday" openAt={0} missions={s.missions} refresh={async () => {}} t={t} lang={lang} />
        : <section className="reveal"><Can color="butter" title={s.name} size="16px" className="busy" /><p>{t.room.dev} {n}/{ROLL.length}</p></section>}
      {data && <section className="sample-end"><h2>{s.end}</h2><a className="btn" href={`${homePath(lang)}#start`}>{t.nav.start}</a></section>}
    </main>
  );
}
