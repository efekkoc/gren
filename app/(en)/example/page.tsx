import Sample from "@/components/Sample";
import { T } from "@/lib/i18n";
export const metadata = { title: T.en.sample.h, alternates: { canonical: "/example", languages: { en: "/example", tr: "/tr/ornek" } } };
export default function Page() { return <Sample lang="en" />; }
