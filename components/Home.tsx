import QRCode from "qrcode";
import Can from "./Can";
import Pic from "./Pic";
import Logo from "./Logo";
import Films from "./Films";
import Foot from "./Foot";
import LangLink from "./LangLink";
import Tale from "./Tale";
import Theme from "./Theme";
import Unroll from "./Unroll";
import CreateRoll from "./CreateRoll";
import { FILMS, LOOKS } from "@/lib/grain";
import { CONTACT } from "@/lib/contact";
import { homePath, T, type Lang } from "@/lib/i18n";

const Tiles = ({ n }: { n: number }) => <div className="tiles">{Array.from({ length: n }, (_, i) => <i key={i} />)}</div>;

function Phones({ lang }: { lang: Lang }) {
  const t = T[lang], p = t.phone;
  return (
    <div className="phones" aria-hidden="true">
      <div className="phone side"><div className="screen wait"><b>{p.events[0]}</b><span>{p.opens}</span><strong>{p.time}</strong><Tiles n={12} /><span>{p.locked}</span></div></div>
      <div className="phone main">
        <div className="screen cam">
          <Pic scene="bogaz" tone="aksam" look="gunes" />
          <b>{p.events[1]}</b>
          <div className="cam-bar">
            <div className="cam-films">{LOOKS.map((l) => <Can key={l} color={FILMS[l].can} className={l === "gunes" ? "on" : ""} />)}</div>
            <div className="cam-row"><span>7 {t.room.left}</span><i /><span /></div>
          </div>
        </div>
      </div>
      <div className="phone side"><div className="screen post"><Pic scene="top" tone="gece" look="vintage" /><Pic scene="pasta" tone="gunes" look="gunes" /><Pic scene="kadeh" tone="aksam" look="siyah" /><b>{p.events[2]}</b><span className="logo"><Logo /></span></div></div>
    </div>
  );
}

export default async function Home({ lang }: { lang: Lang }) {
  const t = T[lang], h = t.how, other: Lang = lang === "en" ? "tr" : "en";
  const qr = await QRCode.toString("gren", { type: "svg", margin: 0, color: { dark: "#1d1d1f", light: "#ffffff" } });
  return (
    <>
      <nav className="top">
        <a href={homePath(lang)} className="logo"><Logo label="Gren" /></a>
        <div>
          <a className="opt" href="#films">{t.nav.films}</a>
          <a className="opt" href="#sample">{t.nav.sample}</a>
          <a className="opt" href="#privacy">{t.nav.privacy}</a>
          <LangLink className="lang" href={homePath(other)} lang={other} label={t.nav.other}><span>{t.nav.other}</span><b>{other.toUpperCase()}</b></LangLink>
          <a href="/rolls">{t.nav.rolls}</a>
          <Theme label={t.nav.dark} />
          <a className="btn mini" href="#start">{t.nav.start}</a>
        </div>
      </nav>
      <main>
        <header className="hero">
          <h1>{t.hero.h}</h1>
          <p className="lead">{t.hero.p}</p>
          <div className="cta"><a className="btn" href="#start">{t.nav.start}</a><a className="btn ghost" href={lang === "tr" ? "/tr/ornek" : "/example"}>{t.sample.go}</a></div>
          <Tale lang={lang} />
        </header>
        <Unroll name={t.unroll.name} can={t.unroll.can} steps={t.unroll.steps} />
        <section className="band how">
          <h2>{h.h}</h2>
          <div className="phonebox"><Phones lang={lang} /></div>
          <div className="bento">
            <article className="sky"><div className="pic"><div className="qr-demo" aria-hidden="true" dangerouslySetInnerHTML={{ __html: qr }} /></div><h3>{h.qr[0]}</h3><p>{h.qr[1]}</p></article>
            <article className="dark wide"><div className="pic film-demo" aria-hidden="true"><Can color="peach" /><div className="tongue">{Array.from({ length: 7 }, (_, i) => <i key={i}>{i + 1}</i>)}</div></div><h3>{h.film[0]}</h3><p>{h.film[1]}</p></article>
            <article className="soft wide"><div className="pic wait-demo" aria-hidden="true"><Tiles n={14} /><span>{t.phone.people}</span></div><h3>{h.wait[0]}</h3><p>{h.wait[1]}</p></article>
            <article className="butter"><div className="pic print-demo"><Pic scene="kadeh" tone="aksam" look="vintage" /><Pic scene="pasta" tone="gunes" look="gunes" /></div><h3>{h.story[0]}</h3><p>{h.story[1]}</p></article>
          </div>
        </section>
        <section id="sample" className="band sample">
          <div><h2>{t.sample.h}</h2><p className="lead">{t.sample.p}</p><a className="btn" href={lang === "tr" ? "/tr/ornek" : "/example"}>{t.sample.go}</a></div>
          <a className="wallpics" href={lang === "tr" ? "/tr/ornek" : "/example"} tabIndex={-1} aria-hidden="true">
            <Pic scene="havai" tone="aksam" look="flas" /><Pic scene="plak" tone="deniz" look="vintage" /><Pic scene="kedi" tone="gece" look="gece" /><Pic scene="ates" tone="gunes" look="vintage" /><Pic scene="kahve" tone="deniz" look="gunes" />
          </a>
        </section>
        <section id="films" className="band black"><h2>{t.films.h}</h2><p className="lead">{t.films.p}</p><Films lang={lang} /><p className="small">{t.films.note}</p></section>
        <section id="start" className="band grey"><CreateRoll lang={lang} /></section>
        <section id="privacy" className="band">
          <h2>{t.priv.h}</h2><p className="lead">{t.priv.p}</p>
          <table>
            <thead><tr><th>{t.priv.who}</th><th>{t.priv.before}</th><th>{t.priv.after}</th></tr></thead>
            <tbody>{t.priv.rows.map(([a, b, c]) => <tr key={a}><th>{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody>
          </table>
        </section>
        <section id="faq" className="band faq grey"><h2>{t.faqH}</h2><div>{t.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
        {CONTACT && (
          <section id="contact" className="band contact">
            <h2>{t.contact.h}</h2><p className="lead">{t.contact.p}</p>
            <a className="mail" href={`mailto:${CONTACT}`}>{CONTACT}</a>
            <ul>{t.contact.topics.map(([h, p]) => <li key={h}><a href={`mailto:${CONTACT}?subject=${encodeURIComponent(`Gren: ${h}`)}`}><b>{h}</b><span>{p}</span></a></li>)}</ul>
            <p className="small">{t.contact.warn}</p>
          </section>
        )}
      </main>
      <Foot lang={lang} other={homePath(other)} />
    </>
  );
}
