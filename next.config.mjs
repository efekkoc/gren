/** Rulo anahtarı linkin # kısmında durur; referrer ve iframe sızıntılarını da kapatıyoruz. */
const headers = [
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];
export default {
  experimental: { globalNotFound: true }, // birden çok kök düzen var, 404 sayfası tek yerden gelir
  serverExternalPackages: ["@electric-sql/pglite"], // yalnızca bilgisayardaki deneme veritabanı
  outputFileTracingExcludes: { "/api/**": ["node_modules/@electric-sql/**", "data/**"] },
  async headers() {
    return [
      { source: "/:path*", headers },
      { source: "/r/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};
