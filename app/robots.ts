import type { MetadataRoute } from "next";
// Rulo sayfaları X-Robots-Tag ile zaten dizine girmez; burada engellenirse arama motoru o başlığı göremez.
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: base && `${base}/sitemap.xml` };
}
