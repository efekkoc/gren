"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Can, { COLORS, type Color } from "./Can";
import { LEAVE } from "@/lib/stay";
import { saveRoll } from "@/lib/device";
import { foldPass, keyFromText, newKey, randomId, sealJson, withPass } from "@/lib/crypto";
import { Offline, putRoll, Refused } from "@/lib/store";
import { fmt } from "@/lib/time";
import { T, type Lang } from "@/lib/i18n";
import { THEMES, type Kind } from "@/lib/themes";

const POSES = [5, 10, 15, 20];
const WHENS = ["noon", "six", "test", "custom"] as const;
// "1 dakika sonra" yalnızca geliştirirken görünür.
const SHOWN = WHENS.filter((w) => w !== "test" || process.env.NODE_ENV === "development");
export type Peek = "none" | "own" | "all";
type When = (typeof WHENS)[number];

function openTime(when: When, custom: string) {
  if (when === "custom") return custom ? new Date(custom).getTime() : NaN;
  if (when === "six") return Date.now() + 6 * 36e5;
  if (when === "test") return Date.now() + 6e4;
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(12, 0, 0, 0);
  return d.getTime();
}

// Yılbaşı rulosu 1 Ocak öğlen açılır; "yarın" seçeneği erken açılan ruloda partiden önceye denk gelirdi.
const newYear = () => `${new Date().getFullYear() + 1}-01-01T12:00`;

// datetime-local alanının beklediği yerel saat yazımı
// "Tarih seç" bugünden ve şu anki saatten başlar; formu doldururken geçmişte kalmasın diye 10 dakika ileriden.
const SOON = 6e5;
const local = (t: number) => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

export default function CreateRoll({ lang }: { lang: Lang }) {
  const c = T[lang].create, m = T[lang].m, pk = T[lang].peek;
  const [kind, setKind] = useState<Kind>("other");
  const [color, setColor] = useState<Color>(THEMES.other.color);
  const [prompts, setPrompts] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [own, setOwn] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [peek, setPeek] = useState<Peek>("own");
  const [name, setName] = useState("");
  const [host, setHost] = useState("");
  const [poses, setPoses] = useState(10);
  const [when, setWhen] = useState<When>("noon");
  const [custom, setCustom] = useState("");
  const [label, setLabel] = useState("");
  const [lock, setLock] = useState(false);
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Saat yalnızca tarayıcıda hesaplanır; sunucu çıktısıyla çakışmaz.
  useEffect(() => {
    const t = openTime(when, custom);
    setLabel(Number.isNaN(t) ? "" : fmt(t, lang));
  }, [when, custom, lang]);

  // Dil değişince yazılanlar kaybolmaz. Şifre bilerek taşınmaz; hazır görevler öbür dildeki karşılığına döner.
  const draftOf = useRef<() => object>(() => ({}));
  draftOf.current = () => ({ kind, color, prompts, picked: picked.map((x) => { const i = m.packs[kind].indexOf(x); return i < 0 ? x : i; }), own, peek, name, host, poses, when, custom });
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem("gren:draft") ?? "null"); sessionStorage.removeItem("gren:draft");
      if (d) { const pack = m.packs[d.kind as Kind]; setKind(d.kind); setColor(d.color); setPrompts(d.prompts); setPicked(d.picked.map((x: number | string) => (typeof x === "number" ? pack[x] : x))); setOwn(d.own); setPeek(d.peek); setName(d.name); setHost(d.host); setPoses(d.poses); setWhen(d.when); setCustom(d.custom); }
    } catch { /* bozuk taslak yok sayılır */ }
    const keep = () => sessionStorage.setItem("gren:draft", JSON.stringify(draftOf.current()));
    addEventListener(LEAVE, keep); return () => removeEventListener(LEAVE, keep);
  }, [m]);

  function choose(k: Kind) {
    setKind(k); setColor(THEMES[k].color);
    if (k === "newyear") { setWhen("custom"); setCustom(newYear()); }
    else if (when === "custom" && custom === newYear()) { setWhen("noon"); setCustom(""); }
    // Görevi yalnızca ev sahibi seçer; tür değişince eski türün görevleri düşer, kendi yazdıkları kalır.
    setPicked(picked.filter((x) => own.includes(x) || m.packs[k].includes(x)));
  }
  function addMission() {
    const x = draft.trim();
    if (!x) return;
    if (!own.includes(x) && !m.packs[kind].includes(x)) setOwn([...own, x]);
    if (!picked.includes(x)) setPicked([...picked, x]);
    setDraft("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const openAt = openTime(when, custom);
    if (!name.trim() || !host.trim()) return setError(c.eName);
    if (!(openAt > Date.now())) return setError(c.eDate);
    const word = lock ? pass.trim() : "";
    if (lock && foldPass(word).length < 4) return setError(c.ePass);
    setBusy(true); setError("");
    try {
      const id = randomId(), { text } = await newKey();
      const real = word ? await withPass(text, word) : text, key = await keyFromText(real), link = word ? `${text}-p` : text;
      const meta = await sealJson(key, { name: name.trim(), host: host.trim(), color, kind, peek, missions: prompts ? picked : [] }, `${id}/meta`);
      const right = await putRoll({ id, meta, poses, openAt, peek }, real);
      localStorage.setItem(`gren:host:${id}`, right);
      if (word) { localStorage.setItem(`gren:lock:${id}`, real); localStorage.setItem(`gren:pass:${id}`, word); }
      localStorage.setItem(`gren:name:${id}`, host.trim());
      localStorage.setItem("gren:lang", lang);
      localStorage.setItem(`gren:new:${id}`, "1");
      saveRoll({ id, key: link, name: name.trim(), color, kind, openAt, poses });
      location.href = `/r/${id}#${link}`;
    } catch (e) {
      setBusy(false);
      setError(e instanceof Offline ? c.eNet : e instanceof Refused && e.status === 429 ? c.eMany : c.eFail);
    }
  }

  return (
    <div className="create">
      <div className="pitch">
        <h2>{c.h}</h2>
        <p className="lead">{c.p}</p>
        <div className="preview" aria-hidden="true">
          <Can color={color} kind={kind} title={name.trim() || c.kinds[kind][1]} sub={`${poses} ${c.shots}\n${label || c.none}`} />
          <div className="tongue">{Array.from({ length: 5 }, (_, i) => <i key={i}>{i + 1}</i>)}</div>
        </div>
      </div>
      <form onSubmit={submit}>
        <fieldset>
          <legend>{c.kind}</legend>
          <div className="chips">
            {(Object.keys(THEMES) as Kind[]).map((k) => (
              <button type="button" key={k} aria-pressed={kind === k} onClick={() => choose(k)}>{c.kinds[k][0]}</button>
            ))}
          </div>
        </fieldset>
        <label htmlFor="event">{c.event}</label>
        <input id="event" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={c.kinds[kind][1]} autoComplete="off" />
        <label htmlFor="host">{c.name}</label>
        <input id="host" value={host} onChange={(e) => setHost(e.target.value)} maxLength={24} placeholder={c.namePh} autoComplete="given-name" />
        <fieldset>
          <legend>{c.color}</legend>
          <div className="dots">
            {(Object.keys(COLORS) as Color[]).map((k) => (
              <label key={k} style={{ background: COLORS[k][0] }}><input type="radio" name="color" checked={color === k} onChange={() => setColor(k)} aria-label={c.colors[k]} /></label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{c.poses}</legend>
          <div className="seg">
            {POSES.map((n) => (
              <label key={n}><input type="radio" name="poses" checked={poses === n} onChange={() => setPoses(n)} /><span>{n}</span></label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{c.when}</legend>
          <div className="pick">
            {SHOWN.map((w) => (
              <label key={w}><input type="radio" name="when" checked={when === w} onChange={() => { setWhen(w); if (w === "custom" && !(openTime(w, custom) > Date.now())) setCustom(local(Date.now() + SOON)); }} /><span>{c[w]}</span></label>
            ))}
          </div>
        </fieldset>
        {when === "custom" && (
          <>
            <label htmlFor="custom">{c.customL}</label>
            <input id="custom" type="datetime-local" min={custom ? local(Date.now()) : undefined} value={custom} onChange={(e) => setCustom(e.target.value)} />
          </>
        )}
        <fieldset>
          <legend>{pk.l}</legend>
          <div className="pick three">
            {(["none", "own", "all"] as Peek[]).map((k) => (
              <label key={k}><input type="radio" name="peek" checked={peek === k} onChange={() => setPeek(k)} /><span><b>{pk[k][0]}</b><small>{pk[k][1]}</small></span></label>
            ))}
          </div>
        </fieldset>
        <label className="switch"><span><b>{c.lock}</b>{c.lockP}</span><input type="checkbox" role="switch" checked={lock} onChange={(e) => setLock(e.target.checked)} /></label>
        {lock && (
          <>
            <label htmlFor="pass">{c.pass}</label>
            <input id="pass" value={pass} onChange={(e) => setPass(e.target.value)} maxLength={40} placeholder={c.passPh} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          </>
        )}
        <label className="switch"><span><b>{c.prompts}</b>{c.promptsP}</span><input type="checkbox" role="switch" checked={prompts} onChange={(e) => setPrompts(e.target.checked)} /></label>
        {prompts && (
          <fieldset className="mset">
            <legend className="sr">{m.h}</legend>
            <p className="small">{m.p}</p>
            <div className="chips">
              {[...m.packs[kind], ...own].map((x) => (
                <button type="button" key={x} aria-pressed={picked.includes(x)} onClick={() => setPicked(picked.includes(x) ? picked.filter((y) => y !== x) : [...picked, x])}>{x}</button>
              ))}
            </div>
            <label htmlFor="mission">{m.add}</label>
            <div className="add">
              <input id="mission" value={draft} maxLength={48} placeholder={m.addPh} autoComplete="off" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMission(); } }} />
              <button type="button" className="btn ghost" onClick={addMission} disabled={!draft.trim()}>{m.addB}</button>
            </div>
          </fieldset>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? c.busy : c.go}</button>
        <p className="small">{c.preview} {c.keep}</p>
      </form>
    </div>
  );
}
