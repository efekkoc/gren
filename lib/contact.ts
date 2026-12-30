// Adres ayarlanmadıkça iletişim bölümü sitede görünmez: çalışmayan bir adres yayınlanmasın.
// Yerelde .env.local, yayında Vercel > Environment Variables: NEXT_PUBLIC_CONTACT_EMAIL
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
// Yeni hesap açılınca buraya eklenir; sayfanın altında görünür.
export const SOCIAL: [string, string][] = [["Instagram", "https://www.instagram.com/grencamera/"], ["X", "https://x.com/grencamera"]];
