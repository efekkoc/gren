"use client";
import { useEffect, useRef, useState } from "react";
import Can from "./Can";
import FilmPicker from "./FilmPicker";
import { randomId, seal, sealJson } from "@/lib/crypto";
import { deviceId } from "@/lib/device";
import { FILMS, filmLook, LOOKS, toneScene, type Look, type Tone } from "@/lib/grain";
import type { Words } from "@/lib/i18n";
import type { Scene } from "@/lib/scenes";
import { beep, shutter } from "@/lib/sound";
import { deleteShot, putNote, putShot, serverNow, type Roll, type Shot } from "@/lib/store";
import { stamp } from "@/lib/time";

const DEMO: [Scene, Tone][] = [["pasta", "gunes"], ["top", "gece"], ["kadeh", "aksam"], ["vapur", "deniz"], ["bogaz", "aksam"]];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Camera({ roll, k, name, color, kind, peek, missions, done: finished, mission, onMission, onPick, shots, refresh, t }: {
  roll: Roll; k: CryptoKey; name: string; color?: string; kind?: string; peek: string; missions: string[]; done: string[]; mission: string | null;
  onMission: (m: string | null) => void; onPick: () => void; shots: Shot[]; refresh: () => Promise<void>; t: Words;
}) {
  const r = t.room;
  const video = useRef<HTMLVideoElement>(null), hold = useRef<HTMLCanvasElement>(null), track = useRef<MediaStreamTrack>(undefined);
  const [cam, setCam] = useState<"wait" | "on" | "off">("wait");
  const [source, setSource] = useState<MediaTrackConstraints>({ facingMode: "environment" });
  const [many, setMany] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [tall, setTall] = useState(false);
  const [look, setLook] = useState<Look>("gunes");
  const [phase, setPhase] = useState<"idle" | "snap" | "wind">("idle");
  const [timer, setTimer] = useState(0);
  const [count, setCount] = useState(0);
  const [mute, setMute] = useState(false);
  const [msg, setMsg] = useState("");
  const [last, setLast] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const mine = shots.filter((s) => s.guest === deviceId(roll.id));
  const remaining = Math.max(0, roll.poses - mine.length), done = remaining === 0;
  const showCamera = !done || phase !== "idle";

  // Telefon dik tutulur; kamera açılana kadar da vizör dik dursun, ekran zıplamasın.
  useEffect(() => setTall(matchMedia("(pointer: coarse) and (orientation: portrait)").matches), []);
  useEffect(() => {
    setMute(localStorage.getItem("gren:mute") === "1");
    const l = localStorage.getItem("gren:look") as Look; // son seçilen film hatırlanır
    if (LOOKS.includes(l)) setLook(l);
  }, []);
  useEffect(() => {
    if (!showCamera) return;
    let stream: MediaStream | undefined, dead = false;
    setCam("wait");
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...source, width: { ideal: 1920 }, height: { ideal: 1440 } } });
        if (dead) return stream.getTracks().forEach((x) => x.stop());
        const v = video.current!;
        track.current = stream.getVideoTracks()[0];
        v.srcObject = stream;
        await v.play();
        const phone = matchMedia("(pointer: coarse)").matches, facing = track.current.getSettings().facingMode;
        // bilgisayar kameraları yön bildirmez; kullanıcıya baktıkları için ayna gibi gösterilir
        setMirror(facing ? facing === "user" : !phone);
        setTall(v.videoHeight > v.videoWidth);
        const all = await navigator.mediaDevices.enumerateDevices();
        if (dead) return;
        setMany(all.filter((d) => d.kind === "videoinput").length > 1);
        setCam("on");
      } catch { if (!dead) setCam("off"); }
    })();
    return () => { dead = true; stream?.getTracks().forEach((x) => x.stop()); };
  }, [source, showCamera]);

  async function flip() {
    const now = track.current?.getSettings();
    if (now?.facingMode) return setSource({ facingMode: now.facingMode === "user" ? "environment" : "user" });
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
    const i = cams.findIndex((d) => d.deviceId === now?.deviceId);
    setSource({ deviceId: { exact: cams[(i + 1) % cams.length].deviceId } });
  }

  async function saveNote() {
    if (!last || !note.trim()) return;
    try {
      await putNote(roll.id, last, await sealJson(k, note.trim(), `${roll.id}/${last}/note`));
      setLast(null); setNote(""); setMsg(t.note.ok); await refresh();
    } catch { setMsg(t.note.fail); }
  }

  async function shoot() {
    if (phase !== "idle" || done) return;
    if (last && note.trim()) await saveNote(); // yazılıp gönderilmemiş not kaybolmasın
    setLast(null); setNote("");
    const v = video.current, live = cam === "on" && v;
    const W = tall ? 1080 : 1440, H = tall ? 1440 : 1080;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d", { willReadFrequently: true })!;
    if (live) {
      const s = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * s, h = v.videoHeight * s;
      c.drawImage(v, (W - w) / 2, (H - h) / 2, w, h);
    } else c.drawImage(toneScene(...DEMO[mine.length % DEMO.length], W, H, 0), 0, 0);
    const h = hold.current!; h.width = W / 2; h.height = H / 2;
    const hc = h.getContext("2d")!;
    if (live && mirror) { hc.translate(h.width, 0); hc.scale(-1, 1); }
    hc.drawImage(cv, 0, 0, h.width, h.height);

    if (!mute) shutter();
    navigator.vibrate?.([14, 50, 9]);
    setMsg(""); setPhase("snap");
    await sleep(420); // donmuş kare bir an görünsün
    try {
      const at = serverNow();
      filmLook(c, look, stamp(at));
      const mini = document.createElement("canvas"); mini.width = 4; mini.height = 3;
      mini.getContext("2d")!.drawImage(cv, 0, 0, 4, 3); // kilitli duvarda görünen 12 piksellik renk izi
      const blob = await new Promise<Blob>((ok, no) => cv.toBlob((b) => (b ? ok(b) : no()), "image/jpeg", 0.9));
      const id = randomId(), ctx = `${roll.id}/${id}`;
      const info = { by: name, look, mission: mission ?? undefined, tint: mini.toDataURL() };
      await putShot({
        id, rollId: roll.id, guest: deviceId(roll.id), at,
        info: await sealJson(k, info, `${ctx}/info`),
        image: await seal(k, await blob.arrayBuffer(), `${ctx}/image`),
      });
      setPhase("wind");
      await refresh();
      await sleep(950);
      setLast(id);
      if (mission) {
        const now = new Set([...finished, mission]);
        onMission(null); // sıradaki görevi kişi kendisi seçer
        setMsg(now.size === missions.length ? t.m.allDone : t.m.done(now.size, missions.length));
      } else setMsg(remaining === 2 ? r.last : peek === "none" ? r.locked[mine.length % r.locked.length] : r.locked[0]);
    } catch { setMsg(r.fail); }
    setPhase("idle");
  }
  // Sayım bittiğinde o anki film, görev ve notla çekilsin.
  const fire = useRef(shoot);
  useEffect(() => { fire.current = shoot; });
  useEffect(() => {
    if (!count) return;
    const id = setTimeout(() => { if (count === 1) { setCount(0); void fire.current(); } else { setCount(count - 1); if (!mute) beep(count <= 4); } }, 1000);
    return () => clearTimeout(id);
  }, [count, mute]);
  function press() {
    if (count) return setCount(0);
    if (!timer) return void shoot();
    setMsg(""); setCount(timer);
    if (!mute) beep(timer <= 3);
  }
  async function undo() {
    if (!confirm(r.undoAsk)) return;
    await deleteShot(roll.id, mine[mine.length - 1].id); setLast(null); setNote(""); await refresh(); setMsg(r.undone);
  }

  return (
    <section className={`camera ${phase}`}>
      <div className={tall ? "stage tall" : "stage"}>
        {showCamera ? (
          <div className="finder">
            <video ref={video} muted playsInline hidden={cam !== "on"} style={{ filter: FILMS[look].css, transform: mirror ? "scaleX(-1)" : undefined }} />
            {cam === "on" && <i className={`over ${look}`} />}
            {cam === "wait" && <p>{r.perm}</p>}
            {cam === "off" && <p>{r.noCam}</p>}
          </div>
        ) : <div className="finder center"><Can color={color} size="9px" /><h2>{r.doneH}</h2><p>{r.doneP}</p></div>}
        <canvas ref={hold} className="hold" style={{ filter: phase === "snap" ? FILMS[look].css : undefined }} aria-hidden="true" />
        {count > 0 && <div className="tminus" role="timer"><b key={count}>{count}</b><span>{t.timer.go}</span></div>}
        <i className="blink" />
        {last && phase === "idle" && !count && (
          <form className="notebox" onSubmit={(e) => { e.preventDefault(); void saveNote(); }}>
            <label htmlFor="note" className="sr">{t.note.l}</label>
            <input id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={48} placeholder={t.note.l} autoComplete="off" enterKeyHint="done" />
            {note.trim() ? <button className="btn">{t.note.go}</button> : <button type="button" className="skip" onClick={() => setLast(null)} aria-label={t.note.skip}>×</button>}
          </form>
        )}
      </div>
      {missions.length > 0 && !done && (
        <div className={mission ? "mission on" : "mission"}>
          <span><small>{mission ? `${t.m.now} · ${t.m.progress(finished.length, missions.length)}` : t.m.progress(finished.length, missions.length)}</small><b key={mission}>{mission ?? t.m.free}</b></span>
          <button className="btn mini ghost" onClick={onPick} disabled={phase !== "idle"}>{mission ? t.m.swap : t.m.pick}</button>
        </div>
      )}
      <div className="reel" aria-hidden="true">
        <Can color={color} kind={kind} size="6.4px" />
        <div className="strip"><div style={{ transform: `translateX(${-mine.length * 62}px)` }}>{Array.from({ length: roll.poses }, (_, i) => <i key={i}>{i + 1}</i>)}</div></div>
      </div>
      {!done && (
        <>
          <div className="controls">
            <div className="tools start">
              <div className="count"><strong key={remaining}>{remaining}</strong> {r.left}</div>
              <button className={timer ? "round on" : "round"} onClick={() => setTimer(timer === 0 ? 3 : timer === 3 ? 10 : 0)} disabled={phase !== "idle" || count > 0} aria-label={timer ? t.timer.on(timer) : t.timer.off} title={timer ? t.timer.on(timer) : t.timer.off}>
                {timer ? <b>{timer}</b> : <svg viewBox="0 0 24 24"><path d="M12 6.500a7 7 0 1 0 .01 0ZM12 10v3.500l2.200 1.500M9.500 3h5" /></svg>}
              </button>
            </div>
            <button className={count ? "shutter stop" : "shutter"} onClick={press} disabled={phase !== "idle" || cam === "wait"} aria-label={count ? t.timer.stop : cam === "on" ? r.shoot : r.sample} />
            <div className="tools">
              <button className="round" onClick={() => { localStorage.setItem("gren:mute", mute ? "0" : "1"); setMute(!mute); }} aria-label={mute ? r.soundOff : r.soundOn} title={mute ? r.soundOff : r.soundOn}>
                <svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" />{mute ? <path d="m16 9.500 5 5m0-5-5 5" /> : <path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />}</svg>
              </button>
              {cam === "on" && many && (
                <button className="round" onClick={flip} disabled={phase !== "idle" || count > 0} aria-label={r.flip} title={r.flip}>
                  <svg viewBox="0 0 24 24"><path d="M4.500 11a7.600 7.600 0 0 1 13.500-3.500l1.500 1.700M19.500 5v4.200h-4.200M19.500 13A7.600 7.600 0 0 1 6 16.500l-1.500-1.700M4.500 19v-4.200h4.200" /></svg>
                </button>
              )}
            </div>
          </div>
          <FilmPicker t={t} look={look} onPick={(l) => { setLook(l); localStorage.setItem("gren:look", l); }} />
        </>
      )}
      <p role="status" className="status">{msg || (done ? "" : t.about[look])}</p>
      {mine.length > 0 && phase === "idle" && !count && <button className="link" onClick={undo}>{r.undo}</button>}
    </section>
  );
}
