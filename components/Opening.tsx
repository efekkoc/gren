"use client";
import { useEffect, useRef, useState } from "react";
import Can, { colorOf } from "./Can";
import { clock } from "./Viewer";
import type { Cam } from "@/lib/cam3d";
import { mountCam } from "@/lib/camhost";
import { flash } from "@/lib/flash";
import type { Lang, Words } from "@/lib/i18n";
import { expose, picks, steps } from "@/lib/reel";
import { shutter } from "@/lib/sound";
import type { Print } from "@/lib/usePrints";

const click = () => { if (localStorage.getItem("gren:mute") !== "1") shutter(); };
/** Rulonun açılışı: film kameradan çıkar, kareler tek tek renklenir, son flaşla galeri gelir. */
export default function Opening({ t, lang, name, color, kind, count, crowd, prints, got, onStart, onDone }: {
  t: Words; lang: Lang; name: string; color?: string; kind?: string; count: number; crowd: number; prints: Print[] | null; got: number; onStart: () => void; onDone: () => void;
}) {
  const r = t.room, stand = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), film = useRef<HTMLUListElement>(null), glow = useRef<HTMLDivElement>(null), skip = useRef<HTMLButtonElement>(null), cam = useRef<Cam>(undefined);
  const [state, setState] = useState<"" | "on" | "flat">(""), [go, setGo] = useState(false), [reel, setReel] = useState<Print[] | null>(null);
  const start = useRef(() => {}), done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  start.current = () => {
    if (go) return;
    const a = stand.current!.getBoundingClientRect();
    click(); navigator.vibrate?.(20); onStart(); setGo(true); cam.current?.feed(true);
    // Kamera sayfadaki yerinden açılış ekranındaki yerine süzülür.
    requestAnimationFrame(() => {
      const el = stand.current; if (!el) return;
      const b = el.getBoundingClientRect(), s = a.width / b.width;
      if (!matchMedia("(prefers-reduced-motion:reduce)").matches) el.animate([{ translate: `${a.left + a.width / 2 - b.left - b.width / 2}px ${a.top + a.height / 2 - b.top - b.height / 2}px`, scale: `${s * 1.3}` }, { translate: "0 0", scale: "1.3" }], { duration: 900, easing: "cubic-bezier(.3,.8,.2,1)" });
      skip.current?.focus({ preventScroll: true });
    });
  };
  useEffect(() => {
    let dead = false, off = () => {};
    const [bg, ink] = colorOf(color);
    mountCam(view.current!, { left: count, still: matchMedia("(prefers-reduced-motion:reduce)").matches, word: name, paint: [bg, ink] }, { tap: () => start.current() })
      .then((m) => { if (dead) return m.off(); off = m.off; cam.current = m.cam; setState("on"); if (document.documentElement.dataset.open) m.cam.feed(true); })
      .catch(() => { if (!dead) setState("flat"); /* 3B yoksa film kutusu durur, film ondan çıkar */ });
    return () => { dead = true; off(); cam.current = undefined; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!go) return;
    const root = document.documentElement, esc = (e: KeyboardEvent) => { if (e.key === "Escape") done.current(); };
    root.dataset.open = "1"; addEventListener("keydown", esc);
    return () => { delete root.dataset.open; removeEventListener("keydown", esc); };
  }, [go]);
  useEffect(() => { if (go && prints && !reel) { if (prints.length && !matchMedia("(prefers-reduced-motion:reduce)").matches) setReel(picks(prints)); else done.current(); } }, [go, prints, reel]);
  useEffect(() => {
    if (!reel) return;
    let dead = false; const wait: ReturnType<typeof setTimeout>[] = [], ul = film.current!, li = [...ul.querySelectorAll<HTMLElement>("li")], lights = [...glow.current!.querySelectorAll("canvas")];
    const later = (ms: number, f: () => void) => wait.push(setTimeout(() => { if (!dead) f(); }, ms));
    (async () => {
      await Promise.all(reel.map((p, i) => { const [neg, pos] = li[i].querySelectorAll("canvas"); return expose(p.blob, pos, neg, lights[i]).catch(() => {}); }));
      if (dead) return;
      const each = steps(reel.length), all = each.reduce((a, b) => a + b, 0), h = li[0].offsetHeight, L = ul.offsetHeight, lead = L - h * li.length;
      const keys: Keyframe[] = [{ translate: `0 ${-L}px`, offset: 0, easing: "cubic-bezier(.6,0,.2,1)" }]; let at = 0;
      each.forEach((ms, i) => {
        const from = at; at += ms;
        keys.push({ translate: `0 ${i === li.length - 1 ? 0 : -L + h * (i + 1) + lead * ((i + 1) / li.length)}px`, offset: Math.min(1, at / all), easing: "cubic-bezier(.6,0,.2,1)" });
        const o = { delay: from + ms * 0.62, fill: "both" as const };
        li[i].querySelectorAll("canvas")[1].animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: 1000, easing: "ease-in-out" });
        lights[i].animate(i === li.length - 1 ? [{ opacity: 0 }, { opacity: 0.42 }] : [{ opacity: 0 }, { opacity: 0.42, offset: 0.4 }, { opacity: 0.42, offset: 0.6 }, { opacity: 0 }], { ...o, duration: (each[i + 1] ?? ms) * 2 });
        // Sayaç rulodaki bütün karelere doğru artar.
        later(from + ms * 0.5, () => { cam.current?.count(Math.round((count * (i + 1)) / li.length)); navigator.vibrate?.(8); });
      });
      const run = ul.animate(keys, { duration: all, fill: "both" });
      await run.finished.catch(() => {}); if (dead) return;
      cam.current?.feed(false);
      later(1100, () => {
        const b = stand.current!.getBoundingClientRect(); cam.current?.fire(); click(); navigator.vibrate?.(20);
        later(50, () => flash(b.left + b.width / 2 - b.height * 0.27, b.top + b.height * 0.32)); later(110, () => done.current());
      });
    })();
    return () => { dead = true; wait.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reel]);
  const ar = reel && reel.filter((p) => p.ar < 1).length * 2 >= reel.length ? "3/4" : "4/3";
  return (
    <section className={`opening ${state} ${go ? "go" : ""}`}>
      <div className="lights" ref={glow} aria-hidden="true">{reel?.map((p) => <canvas key={p.id} />)}</div>
      {reel && <div className="chute" style={{ "--ar": ar } as React.CSSProperties} aria-hidden="true"><ul ref={film}>{reel.map((p, i) => <li key={p.id}><div><canvas /><canvas /></div><b>{p.by}</b><span>{clock(p.at, lang)}</span><i>{i + 1}</i></li>)}</ul></div>}
      <div className="cam-box" ref={stand}><div ref={view} aria-hidden="true" />{state === "flat" && <Can color={color} kind={kind} title={name} size="16px" />}</div>
      {go ? <><p className="busy-line" role="status">{reel ? "" : `${r.dev} ${got}/${count}`}</p><button className="btn glass skip" ref={skip} onClick={() => done.current()}>{r.skip}</button></>
        : <><h2>{r.openH}</h2><p>{r.openP(count, crowd)}</p><button className="btn" onClick={() => start.current()}>{r.openGo}</button></>}
    </section>
  );
}
