"use client";
import { useEffect, useState } from "react";
import Can from "./Can";
import Logo from "./Logo";
import { forgetRoll, pickLang, savedRolls, type Saved } from "@/lib/device";
import { homePath, T, type Lang } from "@/lib/i18n";
import { left } from "@/lib/time";

export default function Rolls() {
  const [lang, setLang] = useState<Lang | null>(null);
  const [list, setList] = useState<Saved[]>([]);
  const [now, setNow] = useState(0);
  const [link, setLink] = useState("");
  const [err, setErr] = useState(false);
  useEffect(() => {
    setLang(pickLang()); setList(savedRolls()); setNow(Date.now());
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  if (!lang) return <main className="room" />;
  const t = T[lang], r = t.rolls, other: Lang = lang === "en" ? "tr" : "en";
  function join(e: React.FormEvent) {
    e.preventDefault();
    const m = link.trim().match(/\/r\/([\w-]{6,})\/?#([\w-]{43}(?:-p)?)$/);
    if (m) location.href = `/r/${m[1]}#${m[2]}`; else setErr(true);
  }
  return (
    <main className="room">
      <nav><a href={homePath(lang)} className="logo"><Logo label="Gren" /></a><button className="link" lang={other} onClick={() => { localStorage.setItem("gren:lang", other); setLang(pickLang()); }}>{t.nav.other}</button></nav>
      <header className="row"><h1>{r.h}</h1><a className="btn" href={`${homePath(lang)}#start`}>{r.make}</a></header>
      {list.length ? (
        <ul className="rolls">
          {list.map((s) => (
            <li key={s.id}>
              <a href={`/r/${s.id}#${s.key}`}><Can color={s.color} kind={s.kind} title={s.name} size="13px" /><b>{s.name}</b><span className={now >= s.openAt ? "ok" : ""}>{now >= s.openAt ? r.open : r.wait(left(s.openAt - now, t.room.u))}</span></a>
              <button className="link" onClick={() => { if (confirm(r.rmAsk)) { forgetRoll(s.id); setList(savedRolls()); } }}>{r.rm}</button>
            </li>
          ))}
        </ul>
      ) : <section className="reveal"><Can color="peach" size="15px" /><h2>{r.empty}</h2><p>{r.emptyP}</p></section>}
      <form className="paste" onSubmit={join}>
        <label htmlFor="link">{r.joinL}</label>
        <div><input id="link" value={link} onChange={(e) => { setLink(e.target.value); setErr(false); }} placeholder={r.joinPh} autoComplete="off" /><button className="btn">{r.join}</button></div>
        {err && <p className="error" role="alert">{r.joinE}</p>}
      </form>
      <p className="small">{r.note}</p>
    </main>
  );
}
