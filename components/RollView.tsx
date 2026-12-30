"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Can from "./Can";
import Camera from "./Camera";
import Gallery from "./Gallery";
import Logo from "./Logo";
import Missions from "./Missions";
import Party, { doneBy, type Info, type Joined } from "./Party";
import Peek from "./Peek";
import Share from "./Share";
import { keyFromText, openJson, readLink, sealJson, withPass } from "@/lib/crypto";
import { deviceId, forgetRoll, pickLang, saveRoll } from "@/lib/device";
import { homePath, T, type Lang, type Words } from "@/lib/i18n";
import { deleteRoll, endsAt, flush, getRoll, joinRoll, Offline, pull, serverNow, SYNC, Wait, type Roll, type Shot, type Snap } from "@/lib/store";

export type Meta = { name: string; host: string; color?: string; kind?: string; peek?: "none" | "own" | "all"; missions?: string[] };
type State = { roll: Roll; key: CryptoKey; meta: Meta; host: boolean };

export default function RollView({ id }: { id: string }) {
  const [st, setSt] = useState<State | null | "missing" | "offline" | "locked">(null);
  const [lang, setLang] = useState<Lang>("en");
  const [name, setName] = useState("");
  const [now, setNow] = useState(0);
  const [shots, setShots] = useState<Shot[]>([]);
  const [infos, setInfos] = useState<Info[]>([]);
  const [joined, setJoined] = useState<Joined[]>([]);
  const [net, setNet] = useState(true);
  const [lost, setLost] = useState("");
  const snap = useRef<{ s: Snap; out: Info[] }>(undefined);
  const [share, setShare] = useState<"" | "fresh" | "open">("");
  const [mission, setMission] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const t = T[lang], r = t.room;

  const load = useCallback(async (key: CryptoKey) => {
    const s = await pull(id);
    setNet(!s.off);
    if (snap.current?.s === s) return snap.current.out;
    const out: Info[] = [], names: Joined[] = [];
    for (const x of s.shots)
      try {
        const info = await openJson<Omit<Info, "id" | "guest">>(key, x.info, `${id}/${x.id}/info`);
        const note = x.note ? await openJson<string>(key, x.note, `${id}/${x.id}/note`).catch(() => undefined) : info.note;
        out.push({ ...info, note, id: x.id, guest: x.guest });
      } catch { /* galeri açılamayanı sayar */ }
    for (const g of s.guests) try { names.push({ guest: g.guest, by: await openJson<string>(key, g.name, `${id}/${g.guest}/name`) }); } catch { /* adı bozuk misafir gösterilmez */ }
    snap.current = { s, out };
    setInfos(out); setShots(s.shots); setJoined(names);
    return out;
  }, [id]);

  /** text: asıl anahtar. Şifreli partide linkteki değil, şifreyle türetilmiş olan. */
  const enter = useCallback(async (text: string) => {
    const roll = await getRoll(id, text), key = await keyFromText(text);
    if (!roll) return false;
    const meta = await openJson<Meta>(key, roll.meta, `${id}/meta`);
    await load(key);
    setName(localStorage.getItem(`gren:name:${id}`) ?? "");
    setNow(serverNow());
    if (localStorage.getItem(`gren:new:${id}`)) { localStorage.removeItem(`gren:new:${id}`); setShare("fresh"); }
    setSt({ roll, key, meta, host: !!localStorage.getItem(`gren:host:${id}`) });
    return true;
  }, [id, load]);

  useEffect(() => {
    setLang(pickLang());
    (async () => {
      try {
        const link = readLink(location.hash), kept = localStorage.getItem(`gren:lock:${id}`);
        if (!link) throw 0;
        if (link.locked && !kept) return setSt("locked");
        if (!(await enter(link.locked ? kept! : link.text))) throw 0;
      } catch (e) { setSt(e instanceof Offline ? "offline" : "missing"); }
    })();
    const tick = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(tick);
  }, [id, enter]);

  // Katılan herkesin telefonunda rulo listede kalır.
  useEffect(() => {
    if (st && typeof st === "object" && name)
      saveRoll({ id, key: location.hash.slice(1), name: st.meta.name, color: st.meta.color ?? "graphite", kind: st.meta.kind, openAt: st.roll.openAt, poses: st.roll.poses });
  }, [st, name, id]);

  const ready = st && typeof st === "object" ? st : null, opened = !!ready && now >= ready.roll.openAt;
  // Diğerlerinin kareleri kendiliğinden gelir; sekme gizliyken sorulmaz.
  useEffect(() => {
    if (!ready) return;
    let told = false;
    const go = async () => {
      if (document.hidden) return;
      try {
        await load(ready.key);
        if (snap.current?.s.off) return;
        if (name && !told) { await joinRoll(id, await sealJson(ready.key, name, `${id}/${deviceId(id)}/name`)); told = true; }
        void flush(id);
      } catch (e) { if (e instanceof Offline) setNet(false); else setSt("missing"); }
    };
    const sync = (e: Event) => { const why = (e as CustomEvent<string | undefined>).detail; if (why) setLost(why); void load(ready.key).catch(() => {}); };
    void go();
    const every = setInterval(go, opened ? 20_000 : 4_000);
    addEventListener("online", go); addEventListener(SYNC, sync); document.addEventListener("visibilitychange", go);
    return () => { clearInterval(every); removeEventListener("online", go); removeEventListener(SYNC, sync); document.removeEventListener("visibilitychange", go); };
  }, [ready, opened, name, id, load]);

  if (!st) return <main className="room center"><p>{r.finding}</p></main>;
  if (st === "missing") return <main className="room center"><h1>{r.badH}</h1><p>{r.badP}</p><a className="btn" href="/rolls">{r.home}</a></main>;

  if (st === "offline") return <main className="room center"><h1>{r.netH}</h1><p>{r.netP}</p><button className="btn" onClick={() => location.reload()}>{r.retry}</button></main>;

  if (st === "locked") return <Lock t={t} onPass={async (word) => {
    const real = await withPass(readLink(location.hash)!.text, word);
    if (!(await enter(real))) return false;
    localStorage.setItem(`gren:lock:${id}`, real); localStorage.setItem(`gren:pass:${id}`, word.trim());
    return true;
  }} />;

  const { roll, key, meta, host } = st, isOpen = opened, waiting = shots.filter((s) => s.pending).length;
  const refresh = async () => { try { await load(key); } catch (e) { if (!(e instanceof Offline)) throw e; setNet(false); } };
  const missions = meta.missions ?? [], peek = meta.peek ?? "none";
  async function destroy() {
    if (!confirm(r.delAsk)) return;
    try { await deleteRoll(id); } catch { return alert(r.delFail); }
    forgetRoll(id); location.href = "/rolls";
  }
  if (!isOpen && !name) return <Join t={t} meta={meta} onJoin={(n) => { localStorage.setItem(`gren:name:${id}`, n); setName(n); }} />;

  const finished = doneBy(infos, deviceId(id), missions);
  return (
    <main className={isOpen ? "room" : "room live"}>
      <nav><a href="/rolls" className="back">‹ {r.home}</a><a href={homePath(lang)} className="logo" aria-label={r.front}><Logo /></a><button className="btn mini" onClick={() => setShare("open")}>{t.share.btn}</button></nav>
      {!isOpen && <header><h1>{meta.name}</h1></header>}
      {lost && <p role="alert" className="netline">{r.lost}</p>}
      {(!net || waiting > 0) && <p role="status" className="netline">{net ? r.sending(waiting) : r.off(waiting)}</p>}
      {isOpen
        ? <Gallery {...{ id, shots, infos, host, refresh, t, lang }} k={key} name={meta.name} color={meta.color} kind={meta.kind} openAt={roll.openAt} ends={endsAt(roll)} missions={missions} />
        : <div className="floor">
            <Camera {...{ roll, name, shots, refresh, t }} k={key} color={meta.color} kind={meta.kind} done={finished} onMission={setMission} onPick={() => setPicking(true)} {...{ peek, missions, mission }} />
            <Party {...{ t, lang, id, infos, joined, now }} server={endsAt(roll) !== undefined} me={deviceId(id)} name={meta.name} openAt={roll.openAt} onShare={() => setShare("open")} missions={missions} onMissions={() => setPicking(true)}>
              {peek !== "none" && <Peek {...{ t, infos, shots, refresh, host, lang }} k={key} all={peek === "all"} name={meta.name} />}
            </Party>
          </div>}
      {isOpen && <div className="ends"><a className="btn" href={`${homePath(lang)}#start`}>{t.rolls.make}</a><a className="btn ghost" href={homePath(lang)}>{r.front}</a></div>}
      {host && <button className="link danger" onClick={destroy}>{r.del}</button>}
      {picking && <Missions {...{ t, infos, missions, mission, finished }} onPick={(m) => { setMission(m); setPicking(false); }} onClose={() => setPicking(false)} />}
      {share && <Share t={t} pass={localStorage.getItem(`gren:pass:${id}`) ?? undefined} name={meta.name} color={meta.color} kind={meta.kind} fresh={share === "fresh"} onClose={() => setShare("")} />}
    </main>
  );
}

function Lock({ t, onPass }: { t: Words; onPass: (word: string) => Promise<boolean> }) {
  const [w, setW] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), r = t.room;
  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (!w.trim() || busy) return;
    setBusy(true); setErr("");
    try { if (await onPass(w)) return; setErr(r.lockBad); } catch (x) { setErr(x instanceof Wait ? r.lockWait : x instanceof Offline ? r.lockNet : r.lockBad); }
    setBusy(false);
  }
  return (
    <main className="room center">
      <Can color="graphite" title="Gren" size="15px" />
      <h1>{r.lockH}</h1><p>{r.lockP}</p>
      <form onSubmit={go}>
        <label htmlFor="word">{r.lockL}</label>
        <input id="word" value={w} onChange={(e) => { setW(e.target.value); setErr(""); }} maxLength={40} required autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? r.lockBusy : r.lockGo}</button>
      </form>
    </main>
  );
}

function Join({ t, meta, onJoin }: { t: Words; meta: Meta; onJoin: (n: string) => void }) {
  const [n, setN] = useState("");
  return (
    <main className="room center">
      <Can color={meta.color} kind={meta.kind} title={meta.name} size="15px" />
      <h1>{meta.name}</h1><p>{t.room.invited(meta.host)}</p>
      <p className="note">{meta.peek === "all" ? t.peek.joinAll : meta.peek === "own" ? t.peek.joinOwn : t.peek.joinNone}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (n.trim()) onJoin(n.trim()); }}>
        <label htmlFor="guest">{t.room.name}</label>
        <input id="guest" value={n} onChange={(e) => setN(e.target.value)} maxLength={24} required autoComplete="given-name" />
        <button className="btn">{t.room.join}</button>
        <p className="small">{t.room.joinP}</p>
      </form>
    </main>
  );
}
