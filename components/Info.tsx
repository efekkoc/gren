import type { Metadata } from "next";
import Foot from "./Foot";
import Logo from "./Logo";
import Theme from "./Theme";
import { homePath, T, type Lang } from "@/lib/i18n";
import { PAGES, PATHS, type PageId } from "@/lib/pages";
export const infoMeta = (id: PageId, lang: Lang): Metadata => ({
  title: T[lang].nav[id], description: PAGES[lang][id].p,
  alternates: { canonical: PATHS[id][lang], languages: { ...PATHS[id], "x-default": PATHS[id].en } },
});
/** Yalnızca yazıdan oluşan sayfalar: hakkımızda, kurallar. */
export default function Info({ id, lang }: { id: PageId; lang: Lang }) {
  const t = T[lang], p = PAGES[lang][id], o: Lang = lang === "en" ? "tr" : "en", other = PATHS[id][o];
  return (
    <>
      <nav className="top">
        <a href={homePath(lang)} className="logo"><Logo label="Gren" /></a>
        <div>
          <a className="lang" href={other} hrefLang={o} lang={o} aria-label={t.nav.other}><span>{t.nav.other}</span><b>{o.toUpperCase()}</b></a>
          <a href="/rolls">{t.nav.rolls}</a>
          <Theme label={t.nav.dark} />
          <a className="btn mini" href={`${homePath(lang)}#start`}>{t.nav.start}</a>
        </div>
      </nav>
      <main className="page">
        <h1>{p.h}</h1><p className="lead">{p.p}</p>
        {p.parts.map(([h, ...ps]) => <section key={h}><h2>{h}</h2><div>{ps.map((x) => <p key={x}>{x}</p>)}</div></section>)}
        <div className="cta"><a className="btn" href={`${homePath(lang)}#start`}>{t.nav.start}</a><a className="btn ghost" href={`${homePath(lang)}#contact`}>{t.contact.h}</a></div>
      </main>
      <Foot lang={lang} other={other} />
    </>
  );
}
