"use client";
import { useEffect, useRef, useState } from "react";
import { pic } from "./Pic";
import type { Cam } from "@/lib/cam3d";
import { mountCam } from "@/lib/camhost";
import type { Look, Tone } from "@/lib/grain";
import { T, type Lang } from "@/lib/i18n";
import type { Scene } from "@/lib/scenes";

// Gecenin beş karesi: sahne, ışık, film ve gece yarısından sayılan dakika.
const SHOTS: readonly [Scene, Tone, Look, number][] = [["havai", "aksam", "gunes", -128], ["pasta", "gunes", "vintage", -89], ["eller", "aksam", "flas", -52], ["top", "gece", "gece", 20], ["ates", "gunes", "gunes", 107]];
const START = -150, OPEN = 600; // 21:30, ertesi gün 10:00
type Phase = "" | "night" | "dawn" | "open";

/** Ana sayfanın başındaki kısa hikâye: arkadaşlar gece çeker, sabah olur, rulo açılır. Kendiliğinden bir kez oynar, ses çıkarmaz. */
export default function Tale({ lang }: { lang: Lang }) {
  const d = T[lang].tale, who = T[lang].sample.people, box = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), time = useRef<HTMLElement>(null), cam = useRef<Cam>(undefined), stop = useRef(() => {});
  const [state, setState] = useState<"" | "on" | "flat">(""), [phase, setPhase] = useState<Phase>(""), [n, setN] = useState(0);
  const at = (min: number) => new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(Date.UTC(2026, 0, 2, 0, min));

  function play(wait: number) {
    stop.current();
    let dead = false; const ids: ReturnType<typeof setTimeout>[] = [], later = (ms: number, f: () => void) => ids.push(setTimeout(() => { if (!dead) f(); }, ms));
    stop.current = () => { dead = true; ids.forEach(clearTimeout); };
    const show = (min: number) => { if (time.current) time.current.textContent = `${min < OPEN ? d.tonight : d.tomorrow} ${at(min)}`; };
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) { setN(5); setPhase("open"); show(OPEN); return; }
    setN(0); setPhase("night"); show(START); cam.current?.count(5);
    SHOTS.forEach(([, , , min], i) => later(wait + i * 640, () => { setN(i + 1); show(min); cam.current?.fire(); }));
    const dawn = wait + SHOTS.length * 640 + 350;
    later(dawn, () => {
      setPhase("dawn");
      const from = SHOTS[4][3], t0 = performance.now(), run = (t: number) => { if (dead) return; const q = Math.min(1, Math.max(0, (t - t0) / 1300)), e = q * q * (3 - 2 * q); show(q === 1 ? OPEN : Math.min(OPEN - 5, Math.round((from + (OPEN - from) * e) / 5) * 5)); if (q < 1) requestAnimationFrame(run); };
      requestAnimationFrame(run);
    });
    later(dawn + 1550, () => setPhase("open"));
  }
  const again = useRef(() => {});
  useEffect(() => { again.current = () => { if (phase === "open") play(500); }; });

  useEffect(() => {
    const el = box.current!, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let dead = false, off = () => {};
    // Küçük ekranda kamera aşağıda kalabilir; hikâye ancak yarısı görününce başlar.
    let io: IntersectionObserver | undefined;
    const begin = (wait: number) => { io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io!.disconnect(); play(wait); } }, { threshold: 0.5 }); io.observe(el.firstElementChild!); };
    async function start() {
      try {
        const m = await mountCam(view.current!, { left: 5, still, word: d.word }, { tap: () => again.current(), scroll: () => Math.min(1, Math.max(0, scrollY / Math.max(1, el.offsetTop + el.offsetHeight - 80))) });
        if (dead) return m.off();
        cam.current = m.cam; off = m.off; setState("on"); // resim ile 3B aynı pozda: tek karede yer değiştirir, dönüş sonra başlar
        begin(1900);
      } catch { if (!dead) { setState("flat"); begin(600); } /* 3B desteklenmiyorsa hikâye hazır resimle oynar */ }
    }
    // Yazı ve düğmeler önce gelir, 3B parça ardından iner.
    const w = window as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number }, go = () => void start();
    if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 200);
    return () => { dead = true; io?.disconnect(); stop.current(); off(); cam.current = undefined; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`tale ${state} ${phase}`} ref={box}>
      <div className="scene" aria-hidden="true">
        <i className="sky-n" /><i className="sky-d" />
        <div className="belt"><ul>{SHOTS.map(([scene, tone, look, min], i) => { const src = pic(scene, tone, look, "dik"); return <li key={scene} style={{ "--i": Math.abs(i - 2) } as React.CSSProperties}><div><img className="ng" src={src} alt="" loading="lazy" decoding="async" /><img className="ps" src={src} alt="" loading="lazy" decoding="async" /></div><span><b>{who[i]}</b> {at(min)}</span></li>; })}</ul></div>
        <div className="stand"><img src={lang === "tr" ? "/cam-tr.webp" : "/cam.webp"} alt="" fetchPriority="high" /><div ref={view} /></div>
        {who.slice(0, 5).map((x, i) => <span key={x} className={i < n && phase === "night" ? "who on" : "who"}><i />{d.took(x)}</span>)}
      </div>
      <p className="when" aria-hidden="true"><b ref={time} suppressHydrationWarning>{`${d.tonight} ${at(START)}`}</b><span>{phase === "open" ? d.open : n ? d.locked(n) : d.empty}</span></p>
      <button className="link replay" onClick={() => again.current()} disabled={phase !== "open"}>{d.again}</button>
    </div>
  );
}
