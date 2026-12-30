"use client";
import type { Lang } from "@/lib/i18n";
import { leave } from "@/lib/stay";
export default function LangLink({ href, lang, label, className, children }: { href: string; lang: Lang; label?: string; className?: string; children: React.ReactNode }) {
  return <a className={className} href={href} hrefLang={lang} lang={lang} aria-label={label} onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) try { leave(); } catch { /* yer korunamazsa sayfa baştan açılır */ } }}>{children}</a>;
}
