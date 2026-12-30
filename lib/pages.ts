import type { Lang } from "./i18n";
// Hakkımızda ve kurallar sayfalarının metinleri. Burada yazan her söz üründe gerçekten böyle olmalı.
export type PageId = "about" | "rules";
export const PATHS: Record<PageId, Record<Lang, string>> = { about: { en: "/about", tr: "/tr/hakkimizda" }, rules: { en: "/rules", tr: "/tr/kurallar" } };
type Page = { h: string; p: string; parts: [string, ...string[]][] };
export const PAGES: Record<Lang, Record<PageId, Page>> = {
  en: {
    about: {
      h: "Be at the party. The photos can wait.", p: "Gren is one film camera shared by everyone in the room. You shoot tonight and see it together tomorrow.",
      parts: [
        ["Why we made it", "Everyone takes photos at a party, and then nobody sends them. The best shot of you stays on someone else's phone.", "And when every photo can be checked right away, half the night goes by looking at a screen."],
        ["What we did about it", "We brought back what was good about the disposable camera. A few shots each, a roll that opens at the hour you pick, then the whole night at once, from everyone's eyes. The host decides whether anyone can peek before that.", "There is nothing to install and no account to create. Scan the code on the table and you are in."],
        ["What you won't find here", "No followers, no like counts, no endless feed. Your favorites are visible only to you.", "We don't run ads or tracking tools."],
        ["Your photos are not ours", "Photos are encrypted before they leave your phone. The key travels in the link you share, and it never reaches us, so we could not look even if we wanted to.", "Each roll is deleted 90 days after it opens."],
        ["Who is behind it", "Gren is a small, independent project. Write to us with an idea, a bug or a complaint. We read what you send."],
      ],
    },
    rules: {
      h: "Good photos start with a question", p: "A few simple rules keep Gren fun for the people in the photos too.",
      parts: [
        ["Ask first", "Check with people before you take their photo. If someone says no, don't. If they change their mind later, delete it."],
        ["Children", "Only photograph children when their parent or guardian knows and agrees."],
        ["What is not allowed", "Sexual or intimate images shared without consent, any sexual image of a child, threats, harassment, and anything illegal. Don't use Gren to photograph people secretly."],
        ["Share the link carefully", "Anyone with the link can join, and can see the photos once the roll opens. Send it only to guests. For extra protection, set a password when you start the roll."],
        ["Deleting a photo", "You can delete your own photos. The person who started the roll can delete any photo in it, or the whole roll. Copies people have already downloaded to their phones are out of our reach."],
        ["Reporting a problem", "First ask the person who took the photo, or the host, to delete it. That is the fastest way. If it doesn't work, write to us from the contact section.", "Photos are encrypted, so we can't see them or single one out. We can close the whole roll. Send only the part of the link before the # sign. The rest is the key.", "If someone is in danger or a crime is involved, contact the police first."],
      ],
    },
  },
  tr: {
    about: {
      h: "Sen partide ol. Fotoğraflar bekler.", p: "Gren, ortamdaki herkesin paylaştığı tek bir film kamerası. Bu gece çekersiniz, yarın birlikte görürsünüz.",
      parts: [
        ["Neden yaptık", "Partide herkes fotoğraf çekiyor, sonra kimse kimseye atmıyor. Senin en güzel fotoğrafın başkasının telefonunda kalıyor.", "Bir de her kareye hemen bakılınca gecenin yarısı ekrana bakarak geçiyor."],
        ["Ne yaptık", "Tek kullanımlık fotoğraf makinesinin güzel yanlarını geri getirdik. Kişi başı birkaç poz, seçtiğin saatte açılan bir rulo, sonra bütün gece herkesin gözünden bir anda karşında. Açılmadan önce bakılıp bakılamayacağını ruloyu açan seçer.", "İndirilecek uygulama, açılacak hesap yok. Masadaki kodu okutan içeride."],
        ["Burada olmayanlar", "Takipçi, beğeni sayısı ve bitmeyen bir akış yok. Favorilerini yalnızca sen görürsün.", "Reklam ve izleme aracı kullanmıyoruz."],
        ["Fotoğrafların bizim değil", "Fotoğraflar telefonundan çıkmadan şifrelenir. Anahtar paylaştığın linkin içindedir ve bize ulaşmaz, yani istesek de bakamayız.", "Her rulo, açıldıktan 90 gün sonra silinir."],
        ["Arkasında kim var", "Gren küçük ve bağımsız bir proje. Fikrini, bulduğun hatayı ya da şikâyetini yaz. Gönderdiklerini okuyoruz."],
      ],
    },
    rules: {
      h: "İyi fotoğraf sormakla başlar", p: "Gren, fotoğraftakiler için de keyifli kalsın diye birkaç basit kural.",
      parts: [
        ["Önce sor", "Birini çekmeden önce ona sor. İstemiyorsa çekme. Sonradan fikrini değiştirirse fotoğrafı sil."],
        ["Çocuklar", "Çocukların fotoğrafını yalnızca velisi biliyor ve onaylıyorsa çek."],
        ["Yasak olanlar", "İzinsiz paylaşılan cinsel ya da mahrem görüntüler, çocuklara ait her türlü cinsel görüntü, tehdit, taciz ve yasa dışı her şey. Gren'i insanları gizlice çekmek için kullanma."],
        ["Linki dikkatli paylaş", "Linke sahip olan herkes katılabilir ve rulo açılınca fotoğrafları görebilir. Yalnızca davetlilere gönder. Daha sıkı koruma istersen ruloyu açarken şifre koy."],
        ["Fotoğraf silmek", "Kendi fotoğraflarını silebilirsin. Ruloyu açan kişi istediği fotoğrafı ya da rulonun tamamını silebilir. Başkalarının telefonuna indirdiği kopyalara biz ulaşamayız."],
        ["Sorun bildirmek", "Önce fotoğrafı çekenden ya da ruloyu açandan silmesini iste, en hızlı yol bu. Sonuç alamazsan iletişim bölümünden bize yaz.", "Fotoğraflar şifreli olduğu için biz göremeyiz ve tek bir kareyi ayırt edemeyiz. Rulonun tamamını kapatabiliriz. Linkin yalnızca # işaretinden önceki kısmını gönder, gerisi anahtardır.", "Biri tehlikedeyse ya da ortada bir suç varsa önce polisi ara."],
      ],
    },
  },
};
