import type { Lang } from "./i18n";
/** Rulo açıldıktan kaç gün sonra silinir. Kuralın kendisi supabase/schema.sql içindeki gren_over. */
export const KEEP_DAYS = 90;
export const fmt = (t: number, l: Lang) =>
  new Intl.DateTimeFormat(l, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(t);
export function stamp(t: number) {
  const d = new Date(t), p = (n: number) => String(n).padStart(2, "0");
  return `'${p(d.getFullYear() % 100)} ${p(d.getMonth() + 1)} ${p(d.getDate())}`;
}
export function left(ms: number, [D, H, M, S]: string[]) {
  const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  if (d) return `${d} ${D} ${h} ${H}`;
  if (h) return `${h} ${H} ${m} ${M}`;
  return m ? `${m} ${M} ${s % 60} ${S}` : `${s} ${S}`;
}
