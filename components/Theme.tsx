"use client";
import { useEffect, useState } from "react";

export default function Theme({ label }: { label: string }) {
  const [dark, setDark] = useState(false);
  const apply = (d: boolean) => { document.documentElement.dataset.theme = d ? "dark" : "light"; setDark(d); };
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    const q = matchMedia("(prefers-color-scheme:dark)"), f = () => { if (!localStorage.getItem("gren:theme")) apply(q.matches); };
    q.addEventListener("change", f);
    return () => q.removeEventListener("change", f);
  }, []);
  // Yeni renkler düğmeden dışarı doğru açılır.
  function toggle(e: React.MouseEvent) {
    const d = !dark;
    // Cihazla aynı seçime dönünce kayıt silinir, sayfa yine cihazı izler.
    if (d === matchMedia("(prefers-color-scheme:dark)").matches) localStorage.removeItem("gren:theme");
    else localStorage.setItem("gren:theme", d ? "dark" : "light");
    const el = document.documentElement;
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion:reduce)").matches) return apply(d);
    const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    el.style.setProperty("--vx", `${x}px`); el.style.setProperty("--vy", `${y}px`); el.style.setProperty("--vr", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    el.dataset.vt = "theme";
    void document.startViewTransition(() => apply(d)).finished.finally(() => { delete el.dataset.vt; });
  }
  return (
    <button className="theme" aria-label={label} title={label} aria-pressed={dark} onClick={toggle}>
      <svg className="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" /></svg>
      <svg className="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.200" /><path d="M12 2.500v2.200M12 19.300v2.200M2.500 12h2.200M19.300 12h2.200M5.300 5.300l1.500 1.500M17.200 17.200l1.500 1.500M5.300 18.700l1.500-1.500M17.200 6.800l1.500-1.500" /></svg>
    </button>
  );
}
