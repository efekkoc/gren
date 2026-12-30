"use client";
import { useEffect, useState } from "react";
import { canPush, forgetBell, subscribe } from "@/lib/bell";
import { calendar } from "@/lib/device";
import type { Lang, Words } from "@/lib/i18n";
import { setPush } from "@/lib/store";
/** Açılışı hatırlatır: tarayıcı destekliyorsa bildirim, her telefonda takvim. */
export default function Bell({ t, lang, id, name, openAt, server }: { t: Words; lang: Lang; id: string; name: string; openAt: number; server: boolean }) {
  const r = t.room, b = t.bell, mark = `gren:push:${id}`;
  const [key, setKey] = useState("");
  const [state, setState] = useState<"off" | "busy" | "on" | "denied" | "fail">("off");
  useEffect(() => {
    if (!server || !canPush()) return;
    if (Notification.permission === "denied") setState("denied");
    else if (Notification.permission === "granted" && localStorage.getItem(mark)) setState("on");
    fetch("/api/notify").then((x) => (x.ok ? x.json() : { key: "" })).then((x) => setKey(x.key)).catch(() => {});
  }, [server, mark]);
  async function on() {
    setState("busy");
    try {
      const sub = await subscribe(key, { id, name, lang, path: `/r/${id}${location.hash}` });
      if (!sub) return setState(Notification.permission === "denied" ? "denied" : "off");
      await setPush(id, sub);
      localStorage.setItem(mark, "1"); setState("on");
    } catch { setState("fail"); }
  }
  async function off() {
    setState("busy");
    try { await setPush(id, null); localStorage.removeItem(mark); await forgetBell(id); setState("off"); } catch { setState("on"); }
  }
  const cal = <button className="btn ghost" onClick={() => calendar(r.remindT(name), r.remindP, openAt)}>{r.remind}</button>;
  if (!key) return <div className="bell">{cal}<p>{b.cal}</p></div>;
  return (
    <div className="bell">
      {state === "on" ? <div className="on" role="status"><span>{b.on}</span><button className="link" onClick={off}>{b.off}</button></div>
        : state !== "denied" && <button className="btn" onClick={on} disabled={state === "busy"}>{state === "busy" ? b.busy : b.go}</button>}
      {state !== "on" && cal}
      {(state === "denied" || state === "fail") && <p role="alert">{b[state]}</p>}
    </div>
  );
}
