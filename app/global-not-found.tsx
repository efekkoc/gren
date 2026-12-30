import type { Metadata } from "next";
import Can from "@/components/Can";
import Shell, { view } from "@/components/Shell";
export const metadata: Metadata = { title: "Gren", robots: { index: false } };
export const viewport = view;
// Adresin dili bilinmez, iki dilde yazar.
export default function NotFound() {
  return (
    <Shell lang="en">
      <main className="lost">
        <Can color="butter" title="404" size="13px" />
        <h1>This frame came out blank</h1><p className="lead">There is no page at this address.</p><p className="lead" lang="tr">Bu kare boş çıktı. Bu adreste bir sayfa yok.</p>
        <div className="cta"><a className="btn" href="/">Home</a><a className="btn ghost" href="/tr" lang="tr">Ana sayfa</a></div>
      </main>
    </Shell>
  );
}
