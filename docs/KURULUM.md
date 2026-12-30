# Gren'i yayına alma

Sırayla yapılır. Gizli anahtarı kimseyle paylaşma, sohbete yazma, koda koyma.

## 1. Supabase
1. **Yeni** bir proje aç. Bölge: **Central EU (Frankfurt)**.
2. **SQL Editor**'ı aç, `supabase/schema.sql` dosyasının tamamını yapıştırıp çalıştır. Tablolar, kurallar ve kapalı fotoğraf kovası (`gren`) oluşur. Tekrar çalıştırmak zararsızdır.
3. Proje ayarlarındaki API bölümünden iki değeri al: **Project URL** ve **Secret key** (`sb_secret_…`). `publishable` ya da `anon` anahtarı işe yaramaz.

## 2. Vercel
1. Gren için **yeni** proje aç, bu klasörü bağla.
2. **Environment Variables** bölümüne ekle:
   - `SUPABASE_URL`: Project URL
   - `SUPABASE_SECRET_KEY`: Secret key. Başına `NEXT_PUBLIC_` koyma, yoksa herkes görür.
   - `CRON_SECRET`: kendi üreteceğin uzun, rastgele bir metin (en az 32 karakter). Günlük temizliği yalnızca Vercel başlatabilsin diye.
   - `PUSH_PRIVATE_KEY`: açılış bildiriminin gizli anahtarı. `node -e 'console.log(require("web-push").generateVAPIDKeys().privateKey)'` ile üretilir. Sonradan değiştirilirse eski bildirim kayıtları çalışmaz. Yoksa bildirim düğmesi görünmez, takvim düğmesi kalır.
3. Yayınla. İlk iki ayar eksikse site açılır ama rulo oluşturulamaz; bu bilerek böyle.

4. Projenin **Cron Jobs** bölümünde `/api/clean` görünmeli. Her gece bir kez çalışır, açılışının üstünden 90 gün geçen ruloları ve fotoğraflarını siler. `CRON_SECRET` yoksa çalışmaz.

5. Açılış bildirimlerini Supabase başlatır: `schema.sql` içindeki zamanlayıcı dakikada bir bakar, gönderilecek bildirim varsa `/api/notify` adresini çağırır. Supabase'de **Integrations > Cron** altında `gren-bildirim` görünmeli. Alan adı değişirse `schema.sql` içindeki adresi de değiştirip yeniden çalıştır.

## 3. Alan adı
Vercel'de **Domains** bölümüne `grencamera.com` ekle, gösterdiği DNS kayıtlarını Metunic'e gir.

Cloudflare kullanırsan Gren kayıtlarında turuncu bulutu (**Proxy**) kapalı bırak: açıkken bütün misafirler aynı adresten geliyor görünür ve rulo açma sınırı (aynı internetten saatte 10, günde 30) herkese birden uygulanır.

Supabase ve Vercel'de harcama sınırı ve uyarısını aç. Rulo sınırı sahte ruloyu zorlaştırır, tek başına faturayı korumaz.

## Bilgisayarda
- `npm run dev`: ayar istemez, veriler `data/` klasöründe durur. Aynı klasörü aynı anda tek sunucu kullanabilir.
- `npm run build && npm test`: bütün kuralları sınar.
