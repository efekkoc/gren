import Sample from "@/components/Sample";
import { T } from "@/lib/i18n";
export const metadata = { title: T.tr.sample.h, alternates: { canonical: "/tr/ornek", languages: { en: "/example", tr: "/tr/ornek" } } };
export default function Page() { return <Sample lang="tr" />; }
