import LangLink from "./LangLink";
import Logo from "./Logo";
import { CONTACT, SOCIAL } from "@/lib/contact";
import { homePath, T, type Lang } from "@/lib/i18n";
import { PATHS } from "@/lib/pages";
/** other: aynı sayfanın öbür dildeki adresi */
export default function Foot({ lang, other }: { lang: Lang; other: string }) {
  const t = T[lang], o: Lang = lang === "en" ? "tr" : "en";
  return (
    <footer>
      <span className="logo"><Logo label="Gren" /></span>
      <a href={PATHS.about[lang]}>{t.nav.about}</a><a href={PATHS.rules[lang]}>{t.nav.rules}</a>
      {CONTACT && <a href={`${homePath(lang)}#contact`}>{t.contact.h}</a>}
      <a href="/rolls">{t.nav.rolls}</a>
      {SOCIAL.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener">{n}</a>)}
      <LangLink href={other} lang={o}>{t.nav.other}</LangLink>
    </footer>
  );
}
