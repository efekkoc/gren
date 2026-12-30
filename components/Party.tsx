import Bell from "./Bell";
import type { Lang, Words } from "@/lib/i18n";
export type Info = { id: string; guest: string; by: string; look: string; tint?: string; mission?: string; note?: string };
export const doneBy = (infos: Info[], guest: string, missions: string[]) => missions.filter((m) => infos.some((i) => i.guest === guest && i.mission === m));
export type Joined = { guest: string; by: string };
export function people(infos: Info[], joined: Joined[] = []) {
  const m = new Map<string, { guest: string; by: string; n: number }>();
  for (const i of infos) { const p = m.get(i.guest) ?? { guest: i.guest, by: i.by, n: 0 }; p.n++; p.by = i.by; m.set(i.guest, p); }
  for (const j of joined) if (!m.has(j.guest)) m.set(j.guest, { ...j, n: 0 });
  return [...m.values()].sort((a, b) => b.n - a.n);
}
export default function Party({ t, lang, id, server, me, joined, infos, name, openAt, now, missions, onMissions, onShare, children }: { t: Words; lang: Lang; id: string; server: boolean; me: string; joined: Joined[]; infos: Info[]; name: string; openAt: number; now: number; missions: string[]; onMissions: () => void; onShare: () => void; children?: React.ReactNode }) {
  const r = t.room, s = Math.max(0, Math.ceil((openAt - now) / 1000));
  const parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((n, i) => [n, r.u[i]] as const).slice(s >= 86400 ? 0 : 1);
  return (
    <aside className="party">
      <div className="card clock">
        <span>{r.opens}</span>
        <div>{parts.map(([n, u]) => <strong key={u}>{String(n).padStart(2, "0")}<small>{u}</small></strong>)}</div>
        <Bell {...{ t, lang, id, name, openAt, server }} />
      </div>
      <div className="card">
        <div className="row"><h2>{r.party}</h2><button className="btn mini" onClick={onShare}>{t.share.btn}</button></div>
        {infos.length || joined.length ? (
          <>
            <ul>{people(infos, joined).map((p) => <li key={p.guest}><i>{p.by[0].toLocaleUpperCase()}</i><b>{p.by}</b>{p.guest === me && <em>{r.you}</em>}<span>{r.shots(p.n)}</span></li>)}</ul>
            <div className="wall" aria-hidden="true">{infos.map((i) => <i key={i.id}>{i.tint && <img src={i.tint} alt="" />}</i>)}</div>
            <p>{infos.length ? r.waiting(infos.length) : r.nobody}</p>
          </>
        ) : <p>{r.nobody}</p>}
      </div>
      {children}
      {missions.length > 0 && (
        <div className="card">
          <h2>{t.m.board}</h2>
          <ul className="board">{people(infos).map((p) => ({ ...p, d: doneBy(infos, p.guest, missions).length })).sort((a, b) => b.d - a.d).map((p) => (
            <li key={p.guest}><b>{p.by}</b><span>{p.d}/{missions.length}</span><u><i style={{ width: `${(p.d / missions.length) * 100}%` }} /></u></li>
          ))}</ul>
          <button className="btn ghost" onClick={onMissions}>{t.m.see}</button>
        </div>
      )}
    </aside>
  );
}
