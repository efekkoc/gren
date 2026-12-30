// Yalnızca bu cihazda duran bilgiler: dil, rulo listesi, isim. Sunucuya gitmez.
import { randomId } from "./crypto";
import type { Lang } from "./i18n";
import { forgetBell } from "./bell";
export type Saved = { id: string; key: string; name: string; color: string; kind?: string; openAt: number; poses: number };
const LIST = "gren:rolls";

export function pickLang(): Lang {
  const l = localStorage.getItem("gren:lang") ?? navigator.language;
  const lang = l.startsWith("tr") ? "tr" : "en";
  document.documentElement.lang = lang;
  return lang;
}
// Her ruloda ayrı bir kimlik: aynı kişinin farklı rulolara katıldığı sunucudan anlaşılmaz.
export const deviceId = (roll: string) => localStorage.getItem(`gren:guest:${roll}`) ?? "";
export function newGuest(roll: string) {
  if (!deviceId(roll)) localStorage.setItem(`gren:guest:${roll}`, randomId());
  if (!localStorage.getItem(`gren:secret:${roll}`)) localStorage.setItem(`gren:secret:${roll}`, randomId(24));
}
export function savedRolls(): Saved[] {
  try { return JSON.parse(localStorage.getItem(LIST) ?? "[]"); } catch { return []; }
}
export const saveRoll = (s: Saved) =>
  localStorage.setItem(LIST, JSON.stringify([s, ...savedRolls().filter((r) => r.id !== s.id)]));
export function forgetRoll(id: string) {
  localStorage.setItem(LIST, JSON.stringify(savedRolls().filter((r) => r.id !== id)));
  for (const k of ["host", "name", "new", "seen", "fav", "lock", "pass", "push"]) localStorage.removeItem(`gren:${k}:${id}`);
  void forgetBell(id);
}
export function download(b: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
export async function shareOrSave(b: Blob, name: string) {
  const file = new File([b], name, { type: b.type });
  if (!navigator.canShare?.({ files: [file] })) return download(b, name);
  try { await navigator.share({ files: [file] }); }
  catch (e) { if ((e as Error).name !== "AbortError") download(b, name); }
}
export function calendar(title: string, text: string, at: number) {
  // Linki bilerek koymuyoruz: içindeki anahtar takvim sağlayıcısına gitmesin.
  const t = (n: number) => new Date(n).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, " ");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gren//EN", "BEGIN:VEVENT", `UID:${randomId()}`, `DTSTAMP:${t(Date.now())}`, `DTSTART:${t(at)}`, `DTEND:${t(at + 9e5)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(text)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  download(new Blob([ics], { type: "text/calendar" }), "gren.ics");
}
