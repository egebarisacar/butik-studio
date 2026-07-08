# Manavgat Butik Studio

Manavgat Butik vitrininin içerik ve tasarım yönetim arayüzü. Vite + React + TypeScript PWA; Vercel'de host edilir. iPhone'da "Ana Ekrana Ekle" ile standalone çalışır (640px altında üst bar + çekmece navigasyon).

Vitrin deposu: `manavgat-butik` (GitHub Pages, salt-okunur statik). Studio, vitrine dokunmaz — Supabase üzerinden yazar, vitrin rebuild'ını Edge Function ile tetikler.

> **Migration bağımlılığı:** ~~0018+0019 push bekliyor~~ **UYGULANDI (2026-07-06, `migration list --linked` 0001-0019 tam).** "Öne çıkan" + animasyon/hero yüksekliği/kart oranı kontrolleri artık kaydedilebilir. Kalan tek kurulum eksiği: `trigger-rebuild` Edge Function deploy'u ("Yayınla" o yüzden hata verir; aşağıdaki Sırlar bölümü).

## Modüller

| Sayfa                | Yetenekler                                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pano                 | Ürün/kategori istatistikleri, içerik sağlık uyarıları (görselsiz/Shopier'siz/kategorisiz/stoksuz yayında ürün), son yayın zamanı, son işlemler (audit_log)                                                                                                                                              |
| Ürünler + Ürün Formu | 5 dilli ad/açıklama, fiyat/stok/durum/cinsiyet/kategori, **öne çıkan işareti (ana sayfa şeridi)**, **filtre seçeneği atama (renk/beden)**, görsel yükleme (WebP dönüşümü) + **sıralama okları/kapak rozeti**                                                                                            |
| Kategoriler          | CRUD; Türkçe karakter dönüşümlü otomatik slug                                                                                                                                                                                                                                                           |
| Filtreler            | Filtre + seçenek CRUD; rezerve slug koruması (category/sort/q/gender/fiyat)                                                                                                                                                                                                                             |
| Sıralama             | sort_options CRUD                                                                                                                                                                                                                                                                                       |
| İçerik               | site_content 5 dilli editör: yasal metinler + **duyuru çubuğu (announcement — vitrin üst bandı)**                                                                                                                                                                                                       |
| Mağaza               | store_settings (telefon/WhatsApp/adres/Instagram/Shopier URL)                                                                                                                                                                                                                                           |
| Tasarım              | Renkler+kontrast guard'ı, tipografi/yoğunluk, **animasyon aç/kapa + hero yüksekliği + kart görsel oranı**, bölüm düzeni (sıra/görünürlük/varyant/bg-fg + **renk swatch + kontrast uyarısı**), görseller (kaldırma dahil), preset'ler, geri-al (site_images dahil), **kaydedilmemiş değişiklik uyarısı** |
| Yayınla              | trigger-rebuild Edge Function (rate-limit'li)                                                                                                                                                                                                                                                           |
| Site Analizi         | Umami paylaşım-API'sinden beslenen yerel Genel Pano (özet kartlar + tablolar) ve Ürün İlgisi tablosu; `VITE_UMAMI_SHARE_URL` boşsa boş-durum yönergesi gösterir                                                                                                                                         |

## Hızlı Başlangıç

```bash
cp .env.example .env.local
# .env.local içini doldur (aşağıya bak)
npm install
npm run dev          # http://localhost:5173 (port doluysa 5174)
```

> **Yerel ortam notu (Mac):** Bu makinede sistem Node yoktur; node/npm yalnız conda env `manavgat-butik` içindedir. Komutlardan önce `conda activate manavgat-butik` çalıştırın (vitrin reposuyla aynı env). `vite.config.ts` `@` → `src/` alias'ı tanımlıdır (`@types/node` ile); bu olmadan `@/...` import'ları çözülmez.

## Env Değişkenleri

| Değişken                 | Açıklama                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`      | Supabase proje URL (Project Settings > API)                                                  |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key                                                                     |
| `VITE_APP_URL`           | Yerelde `http://localhost:5173`; üretimde Vercel URL                                         |
| `VITE_UMAMI_SHARE_URL`   | Umami "Site Analizi" panosu — herkese açık Share URL, sır değil (opsiyonel; boşsa boş-durum) |

Gerçek değerler `.env.local` dosyasına girer — git'e girmez.

## Site Analizi

"Site Analizi" sayfası, Umami Cloud'un herkese açık paylaşım panosunun (Share URL) verisini **client-side** çeker ve app estetiğinde yerel bir panoda gösterir — DB/RLS/Edge Function/API anahtarı gerektirmez. Bu, Umami'nin iç (belgesiz) paylaşım-API'sini kullanır (`src/lib/umami-share.ts`); Umami değiştirirse pano kırılabilir, o durumda sağ üstteki "Umami'de aç" yeni-sekme linki tam panoya erişimi korur.

1. **Share URL al:** Umami Cloud (cloud.umami.is) → Settings → Websites → "Butik" (Edit) → **Share URL** özelliğini etkinleştir → oluşan `https://cloud.umami.is/share/<id>/…` linkini kopyala.
2. **Vercel env:** Studio Vercel projesi → Settings → Environment Variables → `VITE_UMAMI_SHARE_URL` = kopyalanan link → kaydet → **Redeploy** (Vite env'i build-anı gömer; redeploy şart).
3. **Yerel dev:** `.env.local`'a aynı değişkeni ekleyip `npm run dev` çalıştırınca pano yerelde de render olur.
4. **Cihaz doğrulama:** redeploy sonrası iPhone + Mac'te kurulu Studio app'inde "Genel Pano" sekmesinin özet kartlar + tablolarla dolu render olduğunu doğrula.

İki sekme vardır: **"Ürün İlgisi"** (varsayılan görünüm) hangi ürünün en çok görüntülendiğini + Shopier'e giden/WhatsApp tıklamalarını listeler; **"Genel Pano"** ziyaretçi/görüntülenme/hemen çıkma/ort. süre özet kartları + sayfa/yönlendiren/ülke/şehir/tarayıcı/işletim sistemi/cihaz/olay tablolarını gösterir. Aralık seçici (7 gün — 1 yıl) iki sekme arasında paylaşılır.

## Vercel Deploy

1. Bu repoyu Vercel'e import et (Framework Preset: **Vite** otomatik algılanır; build `npm run build`, çıktı `dist/`).
2. Environment Variables'a üç değişkeni gir (`VITE_APP_URL` = Vercel'in verdiği URL).
3. Deploy. Güvenlik başlıkları (CSP, X-Frame-Options, HSTS vb.) ve **SPA rewrites** (`/urunler` gibi rotalarda sayfa yenileme 404 vermesin diye tüm yollar `index.html`'e düşer — 2026-07-06'da eklendi) `vercel.json`'dan otomatik uygulanır.

## App Olarak Kurulum (iPhone + Mac)

Studio bir PWA'dır: `manifest.webmanifest` (standalone) + service worker (`vite-plugin-pwa`, `registerType:"prompt"`) + 192/512 ikonlar + iOS meta etiketleri hazırdır. Kurulum HTTPS ister — yani önce Vercel deploy, sonra:

- **iPhone:** Safari'de Vercel URL'sini aç → Paylaş → **Ana Ekrana Ekle**. Uygulama Safari çerçevesiz (standalone) açılır; oturum localStorage'da kalıcıdır (`mb-studio-auth`), her açılışta login gerekmez. Yeni deploy'lar geldiğinde app içinde "Yeni sürüm hazır → Yenile" bildirimi çıkar (bkz. aşağıdaki "Güncellemeler / Sürüm").
- **Mac:** Safari'de URL'yi aç → Dosya → **Dock'a Ekle** (veya Chrome'da adres çubuğundaki Yükle simgesi). Aynı standalone davranış.

> `localhost:5173` üzerinden "app olarak kurulum" yapılamaz; tarayıcıdan kullanım yerelde, app kurulumu yalnız canlı HTTPS adresinde çalışır.

## Güncellemeler / Sürüm

Service worker `registerType:"prompt"` ile çalışır: yeni bir deploy geldiğinde app kendiliğinden yenilenmez (kaydedilmemiş içerik düzenlemesini ezmemek için) — bunun yerine ekranın altında **"Yeni sürüm hazır" → Yenile** bildirimi çıkar; "Yenile"ye basınca yeni sürüm devreye girer ve sayfa yenilenir. Nav menüsünün altında küçük **`sürüm <tarih commit-sha>`** damgası vardır — "Yenile" sonrası damganın değiştiğini görerek güncel sürümde olduğunuzu doğrulayabilirsiniz.

> **Bir defalık geçiş notu (Faz 15 öncesi kurulu app'ler için):** Bu bildirim mekanizması Faz 15 ile eklendi; ondan önce kurulmuş bir Studio app'i hâlâ eski `autoUpdate` service worker'ında takılı kalabilir. Bu durumda bir kez elle güncelleme gerekir: iPhone'da app'i force-quit edin (gerekirse ana ekrandan silip Safari'den yeniden "Ana Ekrana Ekle" yapın), Mac'te kurulu app'i kapatıp yeniden açın ya da Safari'de Cmd+Shift+R yapın. Bundan sonraki her deploy yukarıdaki bildirimle görünür olur.

## Supabase Edge Function Sırları

`trigger-rebuild` fonksiyonu için Supabase CLI ile:

```bash
supabase secrets set GITHUB_PAT=<fine-grained-pat>
supabase secrets set GITHUB_REPO=<kullanici/manavgat-butik>
supabase secrets set STUDIO_URL=https://butik-studio.vercel.app
supabase functions deploy trigger-rebuild
```

## Komutlar

| Komut            | Ne yapar            |
| ---------------- | ------------------- |
| `npm run dev`    | Geliştirme sunucusu |
| `npm run build`  | Üretim build        |
| `npm run lint`   | ESLint              |
| `npm run format` | Prettier            |

## CI

Push + PR'da otomatik: TypeScript derleme · ESLint · Prettier · npm audit (high+critical).
