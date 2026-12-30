import Sheet from "./Sheet";
import type { Info } from "./Party";
import type { Words } from "@/lib/i18n";
export default function Missions({ t, infos, missions, mission, finished, onPick, onClose }: { t: Words; infos: Info[]; missions: string[]; mission: string | null; finished: string[]; onPick: (m: string | null) => void; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} closeLabel={t.room.close} label={t.m.h}>
      <h2>{t.m.h}</h2>
      <p className="sub">{t.m.progress(finished.length, missions.length)}</p>
      <div className="mlist">
        {missions.map((m) => {
          const n = infos.filter((i) => i.mission === m).length, ok = finished.includes(m);
          return <button key={m} className={ok ? "ok" : ""} aria-pressed={mission === m} onClick={() => onPick(m)}><i>{ok ? "✓" : ""}</i><b>{m}</b><span>{n ? t.m.count(n) : t.m.first}</span></button>;
        })}
        <button aria-pressed={!mission} onClick={() => onPick(null)}><i /><b>{t.m.free}</b></button>
      </div>
    </Sheet>
  );
}
