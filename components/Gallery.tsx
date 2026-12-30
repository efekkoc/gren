"use client";
import { zip } from "fflate";
import { useMemo, useState } from "react";
import Can from "./Can";
import Opening from "./Opening";
import Paper from "./Paper";
import Show from "./Show";
import Story from "./Story";
import Video from "./Video";
import Viewer, { clock, fileName } from "./Viewer";
import { doneBy, people, type Info } from "./Party";
import { download } from "@/lib/device";
import type { Look } from "@/lib/grain";
import type { Lang, Words } from "@/lib/i18n";
import type { Recap } from "@/lib/story";
import type { Shot } from "@/lib/store";
import { usePrints, type Print } from "@/lib/usePrints";

type View = "flow" | "table" | "missions";
const FAV = "\u0000fav";

// Aralarında yarım saatten uzun boşluk olan kareler ayrı bir an sayılır.
function moments(list: Print[]) {
  const out: Print[][] = [];
  for (const p of list) { const m = out.at(-1); if (m && p.at - m.at(-1)!.at < 18e5) m.push(p); else out.push([p]); }
  return out;
}
// Bütün kareler aynı boyda durur; oranı rulodaki çoğunluk belirler, böylece çoğu kare kırpılmaz.
const ratio = (list: Print[]) => (list.filter((p) => p.ar < 1).length * 2 >= list.length ? "3/4" : "4/3");

let memo: [string, Recap] = ["", { big: [], rows: [] }];
const recap = (k: string) => (memo[0] === k ? memo : (memo = [k, JSON.parse(k)]))[1];

export default function Gallery({ id, shots, infos, k, host, name, color, kind, openAt, ends, missions, refresh, t, lang }: {
  id: string; shots: Shot[]; infos: Info[]; k: CryptoKey; host: boolean; name: string; color?: string; kind?: string; openAt: number; ends?: number; missions: string[]; refresh: () => Promise<void>; t: Words; lang: Lang;
}) {
  const r = t.room, g = t.g, favKey = `gren:fav:${id}`;
  const [seen, setSeen] = useState(() => localStorage.getItem(`gren:seen:${id}`) === "1");
  const { prints, bad, got } = usePrints(shots, infos, k, true); // düğmeye basılınca beklenmesin diye önceden iner
  const [fresh, setFresh] = useState(false);
  const [view, setView] = useState<View>("flow");
  const [who, setWho] = useState("");
  const [at, setAt] = useState<string | null>(null);
  const [story, setStory] = useState<{ id: string; kind?: "recap" } | null>(null);
  const [play, setPlay] = useState(false);
  const [video, setVideo] = useState(false);
  const [paper, setPaper] = useState(false);
  const [packing, setPacking] = useState(false);
  const [favs, setFavs] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(favKey) ?? "[]"); } catch { return []; } });
  const all = prints ?? [];
  // story yaparken favoriler önde gelsin
  const forStory = useMemo(() => [...(prints ?? [])].sort((a, b) => +favs.includes(b.id) - +favs.includes(a.id)), [prints, favs]);

  if (!shots.length) return <section className="reveal"><Can color={color} kind={kind} title={name} size="16px" /><h2>{name}</h2><p>{r.empty}</p></section>;
  const crowd = people(infos);
  if (!seen)
    return <Opening {...{ t, lang, name, color, kind, prints, got }} count={shots.length} crowd={crowd.length} onStart={() => localStorage.setItem(`gren:seen:${id}`, "1")} onDone={() => { setSeen(true); setFresh(true); scrollTo({ top: 0, behavior: "instant" }); }} />;
  if (!prints) return <section className="reveal"><Can color={color} kind={kind} title={name} size="16px" className="busy" /><p>{r.dev} {got}/{shots.length}</p></section>;
  if (!all.length) return <p role="alert">{r.bad(bad)}</p>;

  const shown = who === FAV ? all.filter((p) => favs.includes(p.id)) : who ? all.filter((p) => p.guest === who) : all;
  const first = all[0], last = all.at(-1)!, cover = all.find((p) => favs.includes(p.id)) ?? all.find((p) => p.mission) ?? all[Math.floor(all.length / 2)];
  const date = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(first.at);
  const span = clock(first.at, lang) === clock(last.at, lang) ? clock(first.at, lang) : `${clock(first.at, lang)} – ${clock(last.at, lang)}`;

  const tally = new Map<string, number>();
  all.forEach((p) => tally.set(p.look, (tally.get(p.look) ?? 0) + 1));
  const [film, uses] = [...tally].sort((a, b) => b[1] - a[1])[0];
  const champ = crowd.map((p) => ({ ...p, d: doneBy(infos, p.guest, missions).length })).sort((a, b) => b.d - a.d)[0];
  const by = (guest: string) => all.filter((p) => p.guest === guest);
  const used = new Set([first.id, last.id, cover.id]);
  // Kartlar mümkünse birbirinden farklı kare göstersin.
  const pickOne = (list: Print[]) => { const p = list.find((x) => !used.has(x.id)) ?? list[0]; if (p) used.add(p.id); return p; };
  const hours = new Map<number, number>();
  all.forEach((p) => { const h = new Date(p.at).setMinutes(0, 0, 0); hours.set(h, (hours.get(h) ?? 0) + 1); });
  const busy = [...hours].sort((a, b) => b[1] - a[1])[0][0], met = missions.filter((m) => infos.some((i) => i.mission === m)).length;
  const cards: [string, string, string, Print | undefined][] = [[g.first, first.by, clock(first.at, lang), first]];
  if (crowd.length > 1) cards.push([g.top, crowd[0].by, g.photos(crowd[0].n), pickOne(by(crowd[0].guest))]);
  if (champ?.d) cards.push([g.champ, champ.by, `${champ.d}/${missions.length}`, pickOne(by(champ.guest).filter((p) => p.mission))]);
  cards.push([g.film, t.looks[film as Look], g.photos(uses), pickOne(all.filter((p) => p.look === film))]);
  if (all.length > 1) cards.push([g.last, last.by, clock(last.at, lang), last]);

  // Kimlik sabit kalsın ki kart her çizimde yeniden üretilmesin.
  const recapKey = JSON.stringify({
    big: [[`${all.length}`, g.photosL], [`${crowd.length}`, g.peopleL], ...(met ? [[`${met}/${missions.length}`, g.missionsL]] : [])],
    rows: [...(crowd.length > 1 ? [[g.top, crowd[0].by]] : []), ...(champ?.d ? [[g.champ, champ.by]] : []), [g.film, t.looks[film as Look]], [g.hour, `${clock(busy, lang)} – ${clock(busy + 36e5, lang)}`]],
  });

  function like(p: string) {
    const n = favs.includes(p) ? favs.filter((x) => x !== p) : [...favs, p];
    setFavs(n); localStorage.setItem(favKey, JSON.stringify(n));
  }
  async function saveAll() {
    setPacking(true);
    try {
      const files: Record<string, Uint8Array> = {};
      for (const [i, p] of shown.entries()) files[fileName(p, i + 1)] = new Uint8Array(await p.blob.arrayBuffer());
      const data = await new Promise<Uint8Array>((ok, no) => zip(files, { level: 0 }, (e, d) => (e ? no(e) : ok(d))));
      download(new Blob([data as Uint8Array<ArrayBuffer>], { type: "application/zip" }), "gren.zip");
    } finally { setPacking(false); }
  }
  const heart = (p: Print) => (
    <button className="heart" aria-pressed={favs.includes(p.id)} aria-label={favs.includes(p.id) ? g.unlike : g.like} onClick={() => like(p.id)}><svg viewBox="0 0 24 24"><path d="M12 20S3.500 15 3.500 8.900A4.600 4.600 0 0 1 12 6.500a4.600 4.600 0 0 1 8.500 2.400C20.500 15 12 20 12 20z" /></svg></button>
  );
  const tile = (p: Print) => (
    <figure key={p.id}>
      <button className="open" onClick={() => setAt(p.id)}><img src={p.url} alt={r.alt(p.by, all.indexOf(p) + 1)} /></button>
      <figcaption><b>{p.by}</b>{p.note ? <span className="hand">{p.note}</span> : <span>{p.mission ?? t.looks[p.look as Look]}</span>}</figcaption>
      {heart(p)}
    </figure>
  );
  const shape = { "--ar": ratio(all) } as React.CSSProperties;
  const views: View[] = missions.length ? ["flow", "table", "missions"] : ["flow", "table"];

  return (
    <>
      <header className="cover">
        <img src={cover.url} alt="" />
        <div>
          <p>{date}, {span}</p>
          <h1>{name}</h1>
          <p>{g.photos(all.length)}, {g.people(crowd.length)}</p>
          <div className="cta">
            <button className="btn" onClick={() => setPlay(true)}><svg viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>{g.play}</button>
            <button className="btn glass" onClick={() => setStory({ id: forStory[0].id })}>{t.story.btn}</button>
            <button className="btn glass" onClick={() => setStory({ id: cover.id, kind: "recap" })}>{g.recap}</button>
            <button className="btn glass" onClick={() => setVideo(true)}>{t.video.btn}</button>
          </div>
        </div>
      </header>

      {ends && <p className="netline">{r.ends(new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(ends))}</p>}
      {bad > 0 && <p role="alert">{r.bad(bad)}</p>}
      <section aria-label={g.highlights} className="best">
        {cards.map(([label, big, small, p]) => p && <button key={label} onClick={() => setAt(p.id)}><img src={p.url} alt="" /><span>{label}</span><b>{big}</b><small>{small}</small></button>)}
      </section>

      <div className="bar">
        <div className="seg" role="group">{views.map((v) => <label key={v}><input type="radio" name="view" checked={view === v} onChange={() => setView(v)} /><span>{g[v]}</span></label>)}</div>
        <div className="chips" role="group">
          <button aria-pressed={!who} onClick={() => setWho("")}>{r.all} <span>{all.length}</span></button>
          <button aria-pressed={who === FAV} onClick={() => setWho(FAV)}>{g.fav} <span>{all.filter((p) => favs.includes(p.id)).length}</span></button>
          {crowd.length > 1 && crowd.map((p) => <button key={p.guest} aria-pressed={who === p.guest} onClick={() => setWho(p.guest)}>{p.by} <span>{p.n}</span></button>)}
        </div>
        <button className="btn ghost" onClick={() => setPaper(true)} disabled={!shown.length}>{t.paper.btn}</button>
        <button className="btn ghost" onClick={saveAll} disabled={packing || !shown.length}>{packing ? r.zipping : r.zip}</button>
      </div>

      {!shown.length && <p className="hintbox">{g.noFav}</p>}
      {view === "flow" && moments(shown).map((m) => (
        <section className="moment" key={m[0].id}>
          <h2>{clock(m[0].at, lang)}<span>{g.photos(m.length)}</span></h2>
          <div className={fresh ? "mrow fresh" : "mrow"} style={shape}>{m.map(tile)}</div>
        </section>
      ))}
      {view === "table" && <div className="table">{shown.map((p, i) => <button key={p.id} style={{ rotate: `${[-3, 2, -1.5, 3.500, -2.500, 1][i % 6]}deg` }} onClick={() => setAt(p.id)}><img src={p.url} alt={r.alt(p.by, all.indexOf(p) + 1)} /><b className={p.note ? "hand" : ""}>{p.note ?? p.mission ?? p.by}</b><span>{p.note || p.mission ? p.by : clock(p.at, lang)}</span></button>)}</div>}
      {view === "missions" && missions.map((m) => {
        const got = shown.filter((p) => p.mission === m);
        return <section className={got.length ? "moment" : "moment none"} key={m}><h2>{m}<span>{got.length ? g.photos(got.length) : g.undone}</span></h2>{got.length > 0 && <div className="mrow" style={shape}>{got.map(tile)}</div>}</section>;
      })}

      {at && <Viewer {...{ t, lang, host, refresh }} list={shown.some((p) => p.id === at) ? shown : all} id={at} onId={setAt}>{(p) => <>{heart(p)}<button className="btn mini" onClick={() => { setStory({ id: p.id }); setAt(null); }}>{t.story.btn}</button></>}</Viewer>}
      {story && <Story t={t} pics={forStory} first={story.id} kind={story.kind} recap={recap(recapKey)} title={name} date={date} onClose={() => setStory(null)} />}
      {paper && <Paper t={t} list={all} start={shown.map((p) => p.id)} onClose={() => setPaper(false)} />}
      {video && <Video {...{ t, favs, date }} list={all} title={name} onClose={() => setVideo(false)} />}
      {play && <Show {...{ t, lang }} list={shown.length ? shown : all} title={name} onClose={() => setPlay(false)} />}
    </>
  );
}
