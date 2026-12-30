import type { MetadataRoute } from "next";
import { PATHS } from "@/lib/pages";
const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ en: "/", tr: "/tr" }, { en: "/example", tr: "/tr/ornek" }, ...Object.values(PATHS)].flatMap((p) => {
    const languages = { en: base + p.en, tr: base + p.tr };
    return [languages.en, languages.tr].map((url) => ({ url, alternates: { languages } }));
  });
}
