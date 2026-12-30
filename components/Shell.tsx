import type { Metadata, Viewport } from "next";
import { Caveat, Inter } from "next/font/google";
import { homePath, T, type Lang } from "@/lib/i18n";
import { STAY } from "@/lib/stay";
import "@/app/globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--inter" });
// Fotoğraf notlarının el yazısı
const hand = Caveat({ subsets: ["latin", "latin-ext"], weight: "600", variable: "--hand", preload: false });

export const meta = (l: Lang): Metadata => ({
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: { default: T[l].title, template: "%s | Gren" },
  description: T[l].desc,
  alternates: { canonical: homePath(l), languages: { en: "/", tr: "/tr", "x-default": "/" } },
  appleWebApp: { capable: true, title: "Gren", statusBarStyle: "default" },
});
export const view: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// Sayfa çizilmeden çalışır, koyu modda beyaz ekran parlamaz. Seçim yoksa cihazın ayarı geçerli.
// Ana sayfa yenilenince baştan açılır: eski yeri tarayıcı değil biz tutarız (lib/stay.ts), adresteki # de atlatmaz. Rulo linkindeki # anahtardır, ona dokunulmaz.
const boot = `try{var t=localStorage.getItem("gren:theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");try{if(/^\\/(tr\\/?)?$/.test(location.pathname)){history.scrollRestoration="manual";if(location.hash&&performance.getEntriesByType("navigation")[0].type==="reload")history.replaceState(null,"",location.pathname)}}catch(e){}`;

export default function Shell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <html lang={lang} className={`${inter.variable} ${hand.variable}`} suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: boot }} />{children}<script dangerouslySetInnerHTML={{ __html: STAY }} /></body></html>;
}
