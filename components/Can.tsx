import Logo from "./Logo";
import { themeOf } from "@/lib/themes";
// Film kutusu: rulo önizlemesi, film seçici, liste ve açılış anında aynı nesne.
export const COLORS = { butter: ["#f0c75e", "#1d1d1f"], peach: ["#ef9a6e", "#1d1d1f"], lilac: ["#b7a6dc", "#1d1d1f"], teal: ["#2c7585", "#ffffff"], sky: ["#9fc4e4", "#1d1d1f"], rose: ["#efb7c3", "#1d1d1f"], mint: ["#a5d3b8", "#1d1d1f"], graphite: ["#333336", "#ffffff"] } as const;
export type Color = keyof typeof COLORS;
const CLEAR = ["#f4f4f2", "#1d1d1f"] as const; // filtresiz çekimin kutusu; rulo rengi olarak seçilmez
export const colorOf = (c?: string) => (c === "clear" ? CLEAR : COLORS[(c ?? "") as Color] ?? COLORS.graphite);

export default function Can({ color, title, sub, size, kind, className = "" }: { color?: string; title?: string; sub?: string; size?: string; kind?: string; className?: string }) {
  const [bg, ink] = colorOf(color), mark: { fill?: string; line?: string } | undefined = themeOf(kind)?.marks[0];
  return (
    <div className={`can ${className}`} aria-hidden="true" style={{ "--can": bg, "--on": ink, fontSize: size } as React.CSSProperties}>
      <i className="knob" /><i className="cap" />
      <div className="lab"><Logo />{title && <strong>{title}</strong>}{sub && <span>{sub}</span>}{mark && <svg className="mark" viewBox="0 0 100 100">{mark.fill && <path d={mark.fill} fill="currentColor" />}{mark.line && <path d={mark.line} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />}</svg>}</div>
      <i className="cap" />
    </div>
  );
}
